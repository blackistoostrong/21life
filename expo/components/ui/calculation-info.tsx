import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/text';
import { colors } from '@/constants/theme';
import { useLanguage } from '@/contexts/language-context';

export function CalculationInfo({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const { language } = useLanguage();
  return <View style={styles.root}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${language === 'it' ? 'Come si calcola' : 'How this is calculated'}: ${title}`} accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} style={styles.button}>
        <Ionicons name="help-circle-outline" size={20} color={colors.muted} />
      </Pressable>
    </View>
    {expanded ? <View style={styles.explanation}>{paragraphs.map(text => <Text key={text} style={styles.body}>{text}</Text>)}</View> : null}
  </View>;
}
const styles = StyleSheet.create({
  root: { gap: 4 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, color: colors.foreground, fontSize: 16, fontWeight: '700' },
  button: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  explanation: { gap: 8, paddingBottom: 8 },
  body: { color: colors.muted, fontSize: 13, lineHeight: 20 },
});
