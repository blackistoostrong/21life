import { Image, TextInput, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/contexts/language-context';
import { useCardVision } from '../../packages/features/card-vision/use-card-vision';

export function CardVision({inGame = false}: {inGame?: boolean}) {
  const {language} = useLanguage();
  const it = language === 'it';
  const view = useCardVision(it, inGame ? 'rulings' : 'text');
  const {width} = useWindowDimensions();
  const card = view.card;
  const label = it ? 'Cerca una carta' : 'Search for a card';
  return <View style={{gap: 16}}>
    <Text accessibilityRole="header" style={{fontWeight: '800', fontSize: 24}}>CardVision</Text>
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.muted} returnKeyType="search"
      value={view.query} onChangeText={view.setQuery} onSubmitEditing={() => void view.search()}
      style={{minHeight: 48, borderWidth: 1, borderColor: colors.muted, borderRadius: 12, paddingHorizontal: 12, color: colors.foreground}} />
    <Button label={it ? 'Cerca' : 'Search'} onPress={() => void view.search()} disabled={view.query.trim().length < 2} />
    {!card && !!view.recent.length && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      {view.recent.map(item => <Button key={item} variant="outline" label={item} onPress={() => void view.search(item)} />)}
      <Button variant="ghost" label={it ? 'Cancella recenti' : 'Clear recent searches'} onPress={view.clearRecent} />
    </View>}
    {!card && view.searchState === 'loading' && <Text accessibilityLiveRegion="polite">{it ? 'Ricerca in corso…' : 'Searching…'}</Text>}
    {!card && view.searchState === 'error' && <Button variant="outline" label={it ? 'Ricerca non disponibile · Riprova' : 'Search unavailable · Retry'} onPress={() => void view.search()} />}
    {!card && view.searchState === 'done' && !view.results.length && <Text>{it ? 'Nessuna carta trovata.' : 'No cards found.'}</Text>}
    {!card && view.results.map(item => <Button key={item.id} variant="outline" label={item.printed_name || item.name} onPress={() => view.select(item)} />)}
    {card && <>
      <Button variant="ghost" label={it ? 'Torna ai risultati' : 'Back to results'} onPress={() => void view.search()} />
      <Text accessibilityRole="header" style={{fontSize: 20, fontWeight: '800'}}>{card.printed_name || card.name}</Text>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        {(['text','rulings'] as const).map(tab => <Button key={tab} variant={view.tab === tab ? 'primary' : 'outline'}
          label={tab === 'text' ? (it ? 'Testo' : 'Text') : 'Ruling'} onPress={() => view.changeTab(tab)} />)}
      </View>
      {view.tab === 'text' && (card.card_faces ?? [card]).map(face => {
        const image = face.image_uris?.normal;
        return <View key={face.name} style={{gap: 12, flexDirection: width >= 700 && !inGame ? 'row' : 'column'}}>
          {image && <Image source={{uri: image}} accessibilityLabel={face.printed_name || face.name}
            style={{width: 110, height: 154, borderRadius: 8}} />}
          <View style={{gap: 6, flexShrink: 1}}>
            <Text style={{fontWeight: '700'}}>{face.printed_name || face.name}</Text>
            <Text style={{color: colors.muted}}>{face.printed_type_line || face.type_line}</Text>
            {card.lang === 'it' && face.printed_text && <><Text style={{fontWeight:'700'}}>{it ? 'Testo stampato italiano' : 'Italian printed text'}</Text><Text>{face.printed_text}</Text></>}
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
          <Text style={{color: colors.muted}}>{item.published_at} · {item.source}</Text><Text>{item.comment}</Text>
        </View>)}
      </>}
    </>}
  </View>;
}
