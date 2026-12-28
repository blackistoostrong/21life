import { Image } from 'expo-image';
import { getRemoteImageHeaders } from '@/lib/remote-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { getApiBaseUrl, isFdroidBuild } from '@/lib/env';
import { Linking, Platform, Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/contexts/language-context';
import type { Card, CardScan } from '../../packages/data/card-vision';
import { useCardPrices } from '../../packages/features/card-vision/use-card-prices';
import { useCardVision } from '../../packages/features/card-vision/use-card-vision';

const recents = {
  async read() {
    const raw = await AsyncStorage.getItem('21life:cardvision:recent');
    const data: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data.filter((item): item is string => typeof item === 'string').slice(0, 6) : [];
  },
  async write(values: string[]) { await AsyncStorage.setItem('21life:cardvision:recent', JSON.stringify(values)); },
};

const matchRecents = new Map<string, string[]>();

export function CardVision({inGame = false, match}: {inGame?: boolean; match?: string}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const source = useMemo(() => match ? {
    async read() { return matchRecents.get(match) ?? []; },
    async write(values: string[]) {
      matchRecents.set(match, values);
      if (matchRecents.size > 12) {
        const oldest = matchRecents.keys().next().value;
        if (oldest) matchRecents.delete(oldest);
      }
    },
  } : recents, [match]);
  const view = useCardVision(it, inGame ? 'rulings' : 'text', source);
  const {width} = useWindowDimensions();
  const card = view.card;
  const gameImages = !inGame || !card ? [] : card.image_uris?.normal ? [card.image_uris.normal]
    : (card.card_faces ?? []).flatMap(face => face.image_uris?.normal ? [face.image_uris.normal] : []);
  const nativeScanner = Platform.OS === 'android' && !isFdroidBuild()
    ? requireOptionalNativeModule<{prepare?: () => Promise<void>; scanLive?: (italian: boolean, inGame: boolean) => Promise<CardScan | null>}>('CardVisorOCR')
    : null;
  useEffect(() => {
    void nativeScanner?.prepare?.().catch(() => undefined);
  }, [nativeScanner]);
  const [scanState, setScanState] = useState<'idle' | 'busy' | 'blocked' | 'denied' | 'cameraError'>('idle');

  async function scan() {
    if (!nativeScanner?.scanLive || scanState === 'busy') return;
    setScanState('busy');
    try {
      const picker = await import('expo-image-picker');
      const current = await picker.getCameraPermissionsAsync();
      const permission = current.granted ? current : await picker.requestCameraPermissionsAsync();
      if (!permission.granted) { setScanState(permission.canAskAgain ? 'denied' : 'blocked'); return; }
      const scan = await nativeScanner.scanLive(it, inGame);
      if (scan) void view.search(scan.name, scan);
      setScanState('idle');
    } catch { setScanState('cameraError'); }
  }
  const label = it ? 'Cerca una carta' : 'Search for a card';
  return <View style={{gap: 16}}>
    <Text accessibilityRole="header" style={{fontWeight: '800', fontSize: 24}}>CardVision</Text>
    {!card && <>
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.muted} returnKeyType="search"
      value={view.query} onChangeText={view.setQuery} onSubmitEditing={() => void view.search()}
      style={{minHeight: 48, borderWidth: 1, borderColor: colors.muted, borderRadius: 12, paddingHorizontal: 12, color: colors.foreground}} />
    <Button label={it ? 'Cerca' : 'Search'} onPress={() => void view.search()} disabled={view.query.trim().length < 2} />
    </>}
    {(card || nativeScanner?.scanLive) && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      {card && <Button variant="outline" icon="arrow-back" label={it ? 'Indietro' : 'Back'}
        style={{flexGrow: 1}} onPress={view.back} />}
      {nativeScanner?.scanLive && <Button variant={card ? 'primary' : 'outline'} icon="camera-outline"
        style={{flexGrow: 1}} disabled={scanState === 'busy'}
        label={scanState === 'busy' ? (it ? 'Lettura in corso…' : 'Reading card…') : (it ? 'Scansiona' : 'Scan')}
        onPress={() => void scan()} />}
    </View>}
    {scanState === 'blocked' && <Button variant="outline" label={it ? 'Abilita fotocamera nelle impostazioni' : 'Enable camera in settings'}
      onPress={() => void Linking.openSettings().catch(() => setScanState('cameraError'))} />}
    {scanState === 'denied' && <Text accessibilityLiveRegion="polite">{it ? 'Permesso fotocamera assente. Puoi usare la ricerca manuale.' : 'Camera permission is unavailable. You can search by name.'}</Text>}
    {scanState === 'cameraError' && <Text style={{color:colors.amber}}>{it ? 'Fotocamera non disponibile. Riprova o cerca per nome.' : 'Camera unavailable. Retry or search by name.'}</Text>}
    {!card && view.searchState !== 'loading' && !view.results.length && !!view.recent.length && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      {view.recent.map(item => <Button key={item} variant="outline" label={item} onPress={() => void view.search(item)} />)}
      <Button variant="ghost" label={it ? 'Cancella recenti' : 'Clear recent searches'} onPress={view.clearRecent} />
    </View>}
    {!card && view.searchState === 'loading' && <Text accessibilityLiveRegion="polite">{view.searchLabel === 'prints' ? (it ? 'Ricerca edizioni…' : 'Finding printings…') : (it ? 'Ricerca in corso…' : 'Searching…')}</Text>}
    {!card && view.searchState === 'error' && <Button variant="outline" label={it ? 'Ricerca non disponibile · Riprova' : 'Search unavailable · Retry'} onPress={() => void view.retrySearch()} />}
    {!card && view.searchState === 'done' && !view.results.length && <Text>{it ? 'Nessuna carta trovata.' : 'No cards found.'}</Text>}
    {!card && view.printSearch && <>
      <PrintChoices items={view.results} it={it} select={view.select} languageChoice={view.languageChoice} />
      {view.languageChoice && <Button variant="outline" label={it ? 'Mostra tutte le edizioni' : 'Show all printings'}
        onPress={() => void view.allPrints()} />}
    </>}
    {!card && !view.printSearch && view.results.map(item => <Button key={item.id} variant="outline" label={it && item.printed_name || item.name} onPress={() => view.select(item)} />)}
    {card && <>
      <Text accessibilityRole="header" style={{fontSize: 20, fontWeight: '800'}}>{view.text?.title || card.name}</Text>
      {!inGame && <Text style={{color:colors.primary}}>{printingLabel(card)}</Text>}
      {!inGame && <Button variant="outline" label={it ? 'Cambia edizione' : 'Change printing'}
        onPress={() => void view.changePrint()} />}
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        {(inGame ? ['text','rulings'] as const : ['text','rulings','prices'] as const).map(tab => <Button key={tab} variant={view.tab === tab ? 'primary' : 'outline'}
          label={tab === 'prices' ? (language === 'it' ? 'Prezzi' : 'Prices') : tab === 'text' ? (it ? 'Testo' : 'Text') : 'Ruling'} onPress={() => view.changeTab(tab)} />)}
      </View>
      {gameImages.length > 0 && <View style={{flexDirection:'row', justifyContent:'center', flexWrap:'wrap', gap:8}}>
        {gameImages.map(uri => <Image key={uri} source={{uri,headers:getRemoteImageHeaders(uri)}}
          cachePolicy="memory-disk" contentFit="contain" alt={card.name}
          style={{width:124,height:174,borderRadius:6}} />)}
      </View>}
      {!inGame && view.tab === 'prices' && <CardPrices key={card.id} card={card} it={language === 'it'} />}
      {view.tab === 'text' && view.text?.faces.map((face, index) => {
        const image = face.image_uris?.normal ?? (index === 0 ? card.image_uris?.normal : undefined);
        return <View key={face.name} style={{gap: 12, flexDirection: width >= 700 && !inGame ? 'row' : 'column'}}>
          {!inGame && image && <Image source={{uri: image, headers: getRemoteImageHeaders(image)}} cachePolicy="memory-disk" contentFit="contain" alt={face.printed_name || face.name}
            style={{width: 176, height: 246, alignSelf: "center", borderRadius: 8}} />}
          <View style={{gap: 6, flexShrink: 1}}>
            <Text style={{fontWeight: '700'}}>{face.printed_name || face.name}</Text>
            <Text style={{color: colors.muted}}>{face.printed_type_line || face.type_line}</Text>
            {face.printed_text && <><Text style={{fontWeight:'700'}}>{it ? 'Testo stampato italiano' : 'Italian printed text'}</Text><Text>{face.printed_text}</Text></>}
            {it && !face.printed_text && !!face.oracle_text && <Text style={{color:colors.muted}}>{view.translating ? 'Cerco il testo italiano…' : 'Testo italiano non disponibile per questa stampa.'}</Text>}
            {!!face.oracle_text && <><Text style={{fontWeight:'700'}}>{it ? 'Oracle inglese' : 'English Oracle text'}</Text><Text>{face.oracle_text}</Text></>}
          </View>
        </View>;
      })}
      {view.tab === 'rulings' && <>
        {view.rulingState === 'loading' && <Text>{it ? 'Caricamento ruling…' : 'Loading rulings…'}</Text>}
        {view.rulingState === 'error' && <Button variant="outline" onPress={() => void view.loadRulings(card)}
          label={it ? 'Ruling non disponibili · Riprova' : 'Rulings unavailable · Retry'} />}
        {view.rulingState === 'done' && !view.rulings.length && <Text>{it ? 'Nessun ruling per questa carta.' : 'No rulings for this card.'}</Text>}
        {view.rulings.map((item, index) => <View key={index} style={{gap: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.surfaceMuted}}>
          <Text style={{color: colors.muted}}>{item.published_at} · {item.source} · EN</Text><Text style={{lineHeight: 22}}>{item.comment}</Text>
        </View>)}
      </>}
    </>}
  </View>;
}

function CardPrices({card, it}: {card: Card; it: boolean}) {
  const prices = useCardPrices(card, getApiBaseUrl(), it);
  return <View style={{gap: 14}}>
    <Text style={{color: colors.muted}}>{prices.printing}</Text>
    <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
      {prices.finishes.map(f => <Button key={f.id} label={f.label} variant={prices.finish === f.id ? 'primary' : 'outline'}
        onPress={() => prices.choose(f.id)} />)}
    </View>
    {prices.markets.map(market => <View key={market.name} style={{gap: 9, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 6}}>
        <Text accessibilityRole="header" style={{fontWeight: '700', fontSize: 18}}>{market.name}</Text>
        <Text style={{fontSize: 13, color: colors.muted}}>{market.date}</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={{color: colors.muted, fontSize: 13}}>{market.note}</Text>
      {market.rows.map(([label, amount], index) => <View key={label} style={{flexDirection: 'row', alignItems: 'baseline', gap: 10}}>
        <Text style={{flex: 1}}>{label}</Text>
        <Text style={{fontVariant: ['tabular-nums'], fontWeight: '700', fontSize: index ? 16 : 20, color: index ? colors.foreground : colors.primary}}>{amount}</Text>
      </View>)}
    </View>)}
    {prices.failed && <Button label={it ? 'Riprova' : 'Retry'} variant="outline" onPress={prices.retry} />}
  </View>;
}

function printingLabel(card: Card) {
  return card.set_name + ' · ' + card.set.toUpperCase() + ' #' + card.collector_number + ' · ' + card.lang.toUpperCase();
}

function PrintChoices({items, it, select, languageChoice}: {languageChoice:boolean; items: Card[]; it: boolean; select: (item:Card) => void}) {
  const [filter, setFilter] = useState('');
  const [limit, setLimit] = useState(8);
  const matches = items.filter(item => printingLabel(item).toLowerCase().includes(filter.trim().toLowerCase()));
  return <View style={{gap:10}}>
    <Text style={{fontWeight:'700'}}>{languageChoice ? (it ? 'Conferma la lingua della carta' : 'Confirm the card language') : (it ? 'Conferma edizione e numero' : 'Confirm set and collector number')}</Text>
    <Text style={{color:colors.muted}}>{(it && items.find(item => item.lang === 'it')?.printed_name) || items[0]?.name}</Text>
    {items.length > 4 && <TextInput value={filter} onChangeText={value => {setFilter(value);setLimit(8);}}
      placeholder={it ? 'Nome, codice set o numero' : 'Set name, code or number'} placeholderTextColor={colors.muted}
      style={{color:colors.foreground, padding:12, borderWidth:1,borderColor:colors.border,borderRadius:12}} />}
    {!matches.length && <Text>{it ? 'Nessuna edizione trovata' : 'No matching printings'}</Text>}
    {matches.slice(0,limit).map(item => {
      const uri = item.image_uris?.normal ?? item.card_faces?.[0]?.image_uris?.normal;
      return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={printingLabel(item)}
        onPress={() => select(item)} style={({pressed}) => ({flexDirection:'row',alignItems:'center',gap:12,
          padding:10,borderRadius:12,backgroundColor:pressed ? colors.selectionTint : colors.cardInset,minHeight:52})}>
        {uri && <Image source={{uri,headers:getRemoteImageHeaders(uri)}} contentFit="contain" style={{width:64,height:90}} />}
        <View style={{flex:1,gap:5}}>
          <Text style={{fontWeight:'700'}}>{languageChoice
            ? (item.lang === 'it' ? (it ? 'Italiano' : 'Italian') : (it ? 'Inglese' : 'English'))
            : item.set_name}</Text>
          <Text style={{color:colors.primary}}>{item.set.toUpperCase()} #{item.collector_number} · {item.lang.toUpperCase()}</Text>
        </View>
      </Pressable>;
    })}
    {matches.length>limit && <Button variant="outline" label={it ? 'Altre edizioni' : 'More printings'} onPress={() => setLimit(limit+8)} />}
  </View>;
}
