import { Text } from '@/components/ui/text';
import { Button } from "@/components/ui/button";
import { StyleSheet, Switch, View } from 'react-native';
import { Screen } from "@/components/ui/screen";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { colors, radii, spacing } from "@/constants/theme";
import { useNotificationPreferences } from '@/hooks/use-notification-preferences';

export default function NotificationSettingsScreen() {
  const { user, session } = useAuth();
  const { copy, language } = useLanguage();
  const it = language === 'it';
  const { preferences, loading, saving, error, reload, toggle } = useNotificationPreferences(user?.id, session?.access_token);
  return (
    <Screen>
      <Text style={styles.title}>{copy("notificationPreferences")}</Text>
      <View style={styles.card}>
        <Text style={styles.status} accessibilityLiveRegion="polite">
          {it ? 'Le notifiche sono disponibili nella casella in app. Questa edizione non invia notifiche push.' : 'Notifications appear in your in-app inbox. This edition does not send push notifications.'}
        </Text>
        {loading ? <Text style={styles.status} accessibilityLiveRegion="polite">
          {language === 'it' ? 'Caricamento preferenze…' : 'Loading preferences…'}
        </Text> : null}
        {error ? <>
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {error === 'load'
              ? language === 'it' ? 'Impossibile caricare le preferenze.' : 'Could not load preferences.'
              : language === 'it' ? 'Salvataggio non confermato. Ricarica le preferenze e riprova.' : 'Save not confirmed. Reload preferences and try again.'}
          </Text>
          <Button variant="outline" label={language === 'it' ? 'Riprova preferenze' : 'Retry preferences'} onPress={() => void reload()} />
        </> : null}
        {preferences ? (
          [
            ["arena_invite", "arenaInviteNotifications"],
            ["arena_member_joined", "memberJoinedNotifications"],
            ["match_completed", "matchCompletedNotifications"],
            ["season_completed", "seasonCompletedNotifications"],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.preference}>
            <Text style={styles.label}>{copy(label)}</Text>
            <Switch
              disabled={loading || saving || Boolean(error)}
              accessibilityLabel={copy(label)}
              value={preferences[key]}
              onValueChange={() => void toggle(key)}
              trackColor={{ true: colors.primary, false: colors.surfaceMuted }}
            />
          </View>
        )) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.foreground,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: spacing.lg,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  preference: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  label: { flex: 1, color: colors.foreground },
  status: { color: colors.foreground },
});
