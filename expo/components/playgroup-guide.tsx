import { Text } from '@/components/ui/text';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet, View } from 'react-native';
import { useLanguage } from '@/contexts/language-context';
import { Button } from '@/components/ui/button';
import { colors, spacing } from '@/constants/theme';
import { getPlaygroupGuideCopy, type GuideMode } from '../../packages/features/playgroup-guide/copy';

export function PlaygroupGuide({ accountId, groupId = '', mode, initiallyOpen = false, onCreate, onJoin, onInvite, onPlay, onRecord }: {
  accountId: string; groupId?: string; mode: GuideMode; initiallyOpen?: boolean;
  onCreate?: () => void; onJoin?: () => void; onInvite?: () => void; onPlay?: () => void; onRecord?: () => void;
}) {
  const { language } = useLanguage();
  const text = getPlaygroupGuideCopy(language, mode);
  const [open, setOpen] = useState(false);
  const key = `21life:guide:v1:${accountId}:${groupId}:${mode}`;
  useEffect(() => {
    let active = true;
    setOpen(false);
    void AsyncStorage.getItem(key).then(value => { if (active) setOpen(initiallyOpen && value !== 'dismissed'); }).catch(() => { if (active) setOpen(initiallyOpen); });
    return () => { active = false; };
  }, [key, initiallyOpen]);
  const dismiss = () => { setOpen(false); void AsyncStorage.setItem(key, 'dismissed').catch(() => undefined); };
  if (!open) return <Button variant="ghost" label={text.help} style={{alignSelf:'flex-start'}} onPress={() => setOpen(true)} />;
  return <View style={styles.guide}>
    <Text accessibilityRole="header" style={styles.title}>{text.title}</Text>
    {text.steps.map(step => <Text key={step} style={styles.body}>{step}</Text>)}
    {onCreate && <Button label={text.create} onPress={onCreate} />}
    {onJoin && <Button label={text.join} variant="outline" onPress={onJoin} />}
    {onInvite && <Button label={text.invite} variant="outline" onPress={onInvite} />}
    {onPlay && <Button label={text.play} onPress={onPlay} />}
    {onRecord && <Button label={text.record} variant="outline" onPress={onRecord} />}
    <Button label={text.skip} variant="ghost" onPress={dismiss} />
  </View>;
}
const styles = StyleSheet.create({
  guide: { padding: spacing.lg, gap: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: colors.borderAccent, backgroundColor: colors.cardElevated },
  title: { color: colors.foreground, fontSize: 20, fontWeight: '600' },
  body: { color: colors.muted, fontSize: 15, lineHeight: 23 },
});
