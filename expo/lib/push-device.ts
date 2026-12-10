import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import Constants from "expo-constants";
import type * as ExpoNotifications from "expo-notifications";
import { apiDelete, apiPost } from "@/lib/api";
import { isFdroidBuild } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { registerPushDevice, type PushState } from "@/lib/push-registration";
import { withRequestDeadline } from '../../packages/data/request-deadline';
export const PUSH_REGISTRATION_TIMEOUT_MS = 20_000;
let modulePromise: Promise<typeof ExpoNotifications | null> | null = null;
const PUSH_TOKEN_KEY = "21life-push-device";
let generation = 0;
let suspended = false;
type Attempt = { userId: string; locale: string; requestPermission: boolean; controller: AbortController; promise: Promise<void> };
let running: Attempt | null = null;
let registered: { userId: string; token: string; accessToken: string } | null =
  null;
let acknowledged: { userId: string; token: string; accessToken: string; locale: string } | null = null;
let state: PushState = "idle";
let retry: (() => void) | null = null;
const subscribers = new Set<() => void>();
export const getPushState = () => state;
export const subscribePushState = (listener: () => void) => {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
};
function publish(next: PushState) {
  state = next;
  subscribers.forEach((fn) => fn());
}
export function retryPushRegistration() {
  retry?.();
}
export function setPushRetry(callback: (() => void) | null) {
  retry = callback;
  if (callback) suspended = false;
}
export function getNotificationsModule() {
  if (
    isFdroidBuild() ||
    Platform.OS === "web" ||
    Constants.appOwnership === "expo"
  )
    return Promise.resolve(null);
  return (modulePromise ??= import("expo-notifications")
    .then((notifications) => {
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      return notifications;
    })
    .catch(() => null));
}
export function cancelPushRegistration() {
  generation++;
  const previous = running;
  running = null;
  previous?.controller.abort();
  publish("idle");
}
export function registerCurrentDevice(
  userId: string,
  locale: string,
  requestPermission = false,
) : Promise<void> {
  if (suspended) return Promise.resolve();
  if (running?.userId === userId && running.locale === locale) {
    running.requestPermission ||= requestPermission;
    return running.promise;
  }
  if (running) cancelPushRegistration();
  const currentGeneration = generation;
  let settle!: () => void;
  const attempt: Attempt = { userId, locale, requestPermission, controller: new AbortController(),
    promise: new Promise<void>(resolve => { settle = resolve; }) };
  running = attempt;
  void withRequestDeadline({ abortSignal: async signal => {
    publish("registering");
    const isCurrent = () => generation === currentGeneration && !suspended && !signal.aborted;
      const notifications = await getNotificationsModule();
      if (!isCurrent()) return;
      if (!notifications) {
        publish("unavailable");
        return;
      }
      if (Platform.OS === "android")
        await notifications.setNotificationChannelAsync("default", {
          name: "21Life",
          importance: notifications.AndroidImportance.DEFAULT,
        });
      if (!isCurrent()) return;
      let permission = await notifications.getPermissionsAsync();
      if (!isCurrent()) return;
      if (!permission.granted && permission.canAskAgain && attempt.requestPermission)
        permission = await notifications.requestPermissionsAsync();
      if (!isCurrent()) return;
      if (!permission.granted) { publish('denied'); return; }
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!isCurrent()) return;
      if (session?.user.id !== userId || !session.access_token) { publish('cancelled'); return; }
      const accessToken = session.access_token;
      const options = {
        authenticated: false,
        headers: { Authorization: `Bearer ${accessToken}` },
        signal,
      };
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        Constants.easConfig?.projectId ??
        "";
      let dispatched = false;
      const result = await registerPushDevice({
        allowed: permission.granted,
        projectId,
        platform: Platform.OS === "ios" ? "ios" : "android",
        locale,
        isCurrent,
        getToken: async () =>
          (await notifications.getExpoPushTokenAsync({ projectId })).data,
        save: async (token) => {
          if (!isCurrent()) return { status: 0 };
          if (acknowledged?.userId === userId && acknowledged.token === token
            && acknowledged.accessToken === accessToken && acknowledged.locale === locale) return { status: 200 };
          registered = { userId, token, accessToken };
          await SecureStore.setItemAsync(
            PUSH_TOKEN_KEY,
            JSON.stringify({ userId, token }),
          );
          if (!isCurrent()) return { status: 0 };
          dispatched = true;
          const saved = await apiPost(
            "/api/push-tokens",
            { token, platform: Platform.OS, locale },
            options,
          );
          if (saved.status === 200 && !saved.error && isCurrent()) {
            acknowledged = { userId, token, accessToken, locale };
          }
          return saved;
        },
        remove: (token) => {
          // A cancelled attempt must not delete a newer registration for the
          // same account/device. Logout separately revokes its captured session.
          if (!dispatched || (running && running !== attempt && running.userId === userId)
            || (acknowledged?.userId === userId && acknowledged.token === token
              && acknowledged.accessToken === accessToken)) return Promise.resolve({ status: 200 });
          return apiDelete(
            "/api/push-tokens",
            { token, revokeSession: false },
            { authenticated: false, headers: options.headers, timeoutMs: 5_000 },
          );
        },
      });
      if (isCurrent()) {
        if (result.token)
          registered = { userId, token: result.token, accessToken };
        publish(result.state);
      }
  } }, PUSH_REGISTRATION_TIMEOUT_MS, attempt.controller.signal, 'PUSH_REGISTRATION_TIMEOUT')
    .catch(error => {
      if (generation === currentGeneration && !suspended) {
        publish(error instanceof Error && error.message === 'PUSH_REGISTRATION_TIMEOUT' ? 'timed_out' : 'error');
      }
    }).finally(() => {
    if (running === attempt) {
      running = null;
      if (state === 'registering') publish('idle');
    }
    settle();
  });
  return attempt.promise;
}
export async function revokeCurrentDevice() {
  if (
    Platform.OS === "web" ||
    isFdroidBuild() ||
    Constants.appOwnership === "expo"
  )
    return;
  suspended = true;
  acknowledged = null;
  cancelPushRegistration();
  // Permission dialogs and OS token acquisition cannot be aborted and may never
  // settle. Generation cancellation prevents a later save; a POST already sent
  // is covered by the server session revocation below.
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  const stored = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
  const previous =
    registered ??
    (stored ? (JSON.parse(stored) as { userId: string; token: string }) : null);
  if (!previous || !session || previous.userId !== session.user.id) return;
  const token = previous.token,
    accessToken = session.access_token;
  const remove = (bearer: string) => apiDelete(
    "/api/push-tokens",
    { token },
    {
      authenticated: false,
      headers: { Authorization: `Bearer ${bearer}` },
      timeoutMs: 5_000,
    },
  );
  let result = await remove(accessToken);
  if (result.status === 401) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.data.session?.user.id === session.user.id) {
      result = await remove(refreshed.data.session.access_token);
    }
  }
  if (result.status !== 200) {
    suspended = false;
    throw new PushRevocationError(result.status);
  }
  registered = null;
  await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
}

export class PushRevocationError extends Error {
  constructor(readonly status: number) {
    super('PUSH_UNREGISTER_FAILED');
    this.name = 'PushRevocationError';
  }
}
