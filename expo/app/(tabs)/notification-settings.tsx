import { Text } from '@/components/ui/text';
import { Button } from "@/components/ui/button";
import {
  getNotificationsModule,
  getPushState,
  subscribePushState,
  retryPushRegistration,
} from "@/lib/push-device";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Linking, StyleSheet, Switch, View } from 'react-native';
import { Screen } from "@/components/ui/screen";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { colors, radii, spacing } from "@/constants/theme";
import { useNotificationPreferences } from '@/hooks/use-notification-preferences';

export default function NotificationSettingsScreen() {
  const { user, session } = useAuth();
  const { copy, language } = useLanguage();
  const pushState = useSyncExternalStore(
    subscribePushState,
    getPushState,
    getPushState,
  );
  const [permission, setPermission] = useState<boolean | null>(null);
  useEffect(() => {
    let generation = 0;
    async function refreshPermission() {
      const current = ++generation;
      try {
        const notifications = await getNotificationsModule();
        const value = await notifications?.getPermissionsAsync();
        if (generation === current) setPermission(value?.granted ?? null);
      } catch {
        if (generation === current) setPermission(null);
      }
    }
    void refreshPermission();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshPermission();
    });
    return () => { generation++; sub.remove(); };
  }, [pushState]);
  const it = language === 'it';
  const { preferences, loading, saving, error, reload, toggle } = useNotificationPreferences(user?.id, session?.access_token);
  const labels =
    language === "it"
      ? {
          idle: "Registrazione da verificare",
          registering: "Registrazione in corso…",
          timed_out: "La verifica richiede troppo tempo. Controlla la connessione e riprova.",
          registered: "Notifiche attive su questo dispositivo",
          denied: "Notifiche disattivate nelle impostazioni del dispositivo",
          unavailable: "Notifiche push non disponibili in questa versione",
          error: "Registrazione non riuscita. Riprova.",
          cancelled: "Registrazione da verificare",
        }
      : {
          idle: "Registration not verified",
          registering: "Registering…",
          timed_out: "Verification is taking too long. Check your connection and try again.",
          registered: "Notifications active on this device",
          denied: "Notifications disabled in device settings",
          unavailable: "Push notifications unavailable in this version",
          error: "Registration failed. Try again.",
          cancelled: "Registration not verified",
        };

  return (
    <Screen>
      <Text style={styles.title}>{copy("notificationPreferences")}</Text>
      <View style={styles.card}>
        <Text style={styles.status} accessibilityLiveRegion="polite">
          {pushState === 'unavailable' ? (it ? 'Le notifiche restano disponibili nella casella in app.' : 'Notifications remain available in the app inbox.') : (
            (it ? 'Permesso dispositivo · ' : 'Device permission · ') +
            (permission === null ? (it ? 'da verificare' : 'unknown') : permission ? (it ? 'concesso' : 'granted') : (it ? 'non concesso' : 'not granted'))
          )}
        </Text>
        <Text style={styles.status}>
          {it ? 'Registrazione push · ' : 'Push registration · '}{labels[pushState]}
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
        {pushState === "denied" ? (
          <Button
            variant="outline"
            label={language === "it" ? "Apri impostazioni" : "Open settings"}
            onPress={() => void Linking.openSettings()}
          />
        ) : null}
        {pushState !== "unavailable" ? (
          <Button
            variant="outline"
            disabled={pushState === "registering"}
            label={
              language === "it" ? "Verifica notifiche" : "Check notifications"
            }
            onPress={retryPushRegistration}
          />
        ) : null}
        {preferences ? (
          [
            ["arena_invite", "arenaInviteNotifications"],
            ["arena_member_joined", "memberJoinedNotifications"],
            ["match_completed", "matchCompletedNotifications"],
            ["season_completed", "seasonCompletedNotifications"],
            ["push_enabled", "pushNotifications"],
          ] as const
        ).filter(([key]) => key !== "push_enabled" || pushState !== "unavailable").map(([key, label]) => (
          <View key={key} style={styles.preference}>
            <Text style={styles.label}>{key === 'push_enabled' ? (it ? 'Push per questo account' : 'Push for this account') : copy(label)}</Text>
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
