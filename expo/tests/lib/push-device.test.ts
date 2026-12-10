import { beforeEach, describe, it, expect, vi } from "vitest";
const m = vi.hoisted(() => ({
  os: "android",
  store: new Map<string, string>(),
  post: vi.fn(),
  del: vi.fn(),
  getSession: vi.fn(),
  refreshSession: vi.fn(),
  getPermissions: vi.fn(),
  getToken: vi.fn(),
  read: vi.fn(),
}));
vi.mock("react-native", () => ({
  Platform: {
    get OS() {
      return m.os;
    },
  },
}));
vi.mock("expo-constants", () => ({
  default: { expoConfig: { extra: { eas: { projectId: "p" } } } },
}));
vi.mock("@/lib/env", () => ({ isFdroidBuild: () => false }));
vi.mock("@/lib/api", () => ({ apiPost: m.post, apiDelete: m.del }));
vi.mock("@/lib/supabase", () => ({
  supabase: { auth: { getSession: m.getSession, refreshSession: m.refreshSession } },
}));
vi.mock("expo-secure-store", () => ({
  getItemAsync: m.read,
  setItemAsync: async (k: string, v: string) => {
    m.store.set(k, v);
  },
  deleteItemAsync: async (k: string) => {
    m.store.delete(k);
  },
}));
vi.mock("expo-notifications", () => ({
  setNotificationHandler: vi.fn(),
  AndroidImportance: { DEFAULT: 3 },
  setNotificationChannelAsync: vi.fn(async () => {}),
  getPermissionsAsync: m.getPermissions,
  getExpoPushTokenAsync: m.getToken,
}));
beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  m.os = "android";
  m.store.clear();
  m.read.mockImplementation(async (k: string) => m.store.get(k) ?? null);
  m.getSession.mockResolvedValue({
    data: { session: { user: { id: "u" }, access_token: "session" } },
  });
  m.getPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
  m.getToken.mockResolvedValue({ data: "ExponentPushToken[test]" });
  m.post.mockResolvedValue({ status: 200 });
  m.del.mockResolvedValue({ status: 200 });
});
describe("native registration lifecycle", () => {
  it('times out a stuck OS token request, permits retry and ignores its late token', async () => {
    vi.useFakeTimers();
    let release!: (value: { data: string }) => void;
    m.getToken.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const service = await import('@/lib/push-device');
    const first = service.registerCurrentDevice('u', 'it');
    try {
      await vi.waitFor(() => expect(release).toBeTypeOf('function'));
      await vi.advanceTimersByTimeAsync(20_000);
      expect(service.getPushState()).toBe('timed_out');
      await first;
      await service.registerCurrentDevice('u', 'it');
      expect(service.getPushState()).toBe('registered');
      release({ data: 'ExponentPushToken[late]' });
      await vi.advanceTimersByTimeAsync(0);
      expect(m.post).toHaveBeenCalledTimes(1);
      expect(m.post).toHaveBeenCalledWith('/api/push-tokens', expect.objectContaining({ token: 'ExponentPushToken[test]' }), expect.anything());
      expect(service.getPushState()).toBe('registered');
    } finally {
      release?.({ data: 'ExponentPushToken[late]' });
      await first;
      vi.useRealTimers();
    }
  });
  it('cancellation releases a hung attempt before another account starts', async () => {
    let release!: (value: { data: string }) => void;
    m.getToken.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const service = await import('@/lib/push-device');
    const first = service.registerCurrentDevice('u', 'it');
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    service.cancelPushRegistration();
    m.getSession.mockResolvedValue({ data: { session: { user: { id: 'other' }, access_token: 'other-session' } } });
    const next = service.registerCurrentDevice('other', 'en');
    try {
      await vi.waitFor(() => expect(service.getPushState()).toBe('registered'), { timeout: 500 });
      expect(m.post).toHaveBeenCalledTimes(1);
      expect(m.post).toHaveBeenCalledWith('/api/push-tokens', expect.anything(), expect.objectContaining({ headers: { Authorization: 'Bearer other-session' } }));
    } finally { release({ data: 'ExponentPushToken[old-account]' }); await first; await next; }
    expect(service.getPushState()).toBe('registered');
    expect(m.post).toHaveBeenCalledTimes(1);
  });
  it('coalesces repeated registration events without a queued second token request', async () => {
    let release!: (value: { data: string }) => void;
    m.getToken.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const service = await import('@/lib/push-device');
    const first = service.registerCurrentDevice('u', 'it');
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    const second = service.registerCurrentDevice('u', 'it');
    release({ data: 'ExponentPushToken[test]' });
    await Promise.all([first, second]);
    expect(m.getToken).toHaveBeenCalledTimes(1);
  });
  it('does not consume another registration request for an acknowledged device on focus', async () => {
    const service = await import('@/lib/push-device');
    await service.registerCurrentDevice('u', 'it');
    await service.registerCurrentDevice('u', 'it');
    expect(m.post).toHaveBeenCalledTimes(1);
    await service.registerCurrentDevice('u', 'en');
    expect(m.post).toHaveBeenCalledTimes(2);
    m.getToken.mockResolvedValueOnce({ data: 'ExponentPushToken[rotated]' });
    await service.registerCurrentDevice('u', 'en');
    expect(m.post).toHaveBeenCalledTimes(3);
  });
  it('retries an unacknowledged registration rather than caching its failure', async () => {
    m.post.mockResolvedValueOnce({ status: 429 });
    const service = await import('@/lib/push-device');
    await service.registerCurrentDevice('u', 'it');
    await service.registerCurrentDevice('u', 'it');
    expect(m.post).toHaveBeenCalledTimes(2);
    expect(service.getPushState()).toBe('registered');
  });
  it('refreshes an expired bearer once before confirming device revocation', async () => {
    m.store.set('21life-push-device', JSON.stringify({ userId: 'u', token: 'ExponentPushToken[cold]' }));
    m.del.mockResolvedValueOnce({ status: 401 }).mockResolvedValueOnce({ status: 200 });
    m.refreshSession.mockResolvedValueOnce({ data: { session: { user: { id: 'u' }, access_token: 'fresh' } } });
    const service = await import('@/lib/push-device');
    await service.revokeCurrentDevice();
    expect(m.del).toHaveBeenLastCalledWith('/api/push-tokens', { token: 'ExponentPushToken[cold]' }, expect.objectContaining({ headers: { Authorization: 'Bearer fresh' } }));
    expect(m.store.size).toBe(0);
  });
  it('never retries a previous device revocation as a different account', async () => {
    m.store.set('21life-push-device', JSON.stringify({ userId: 'u', token: 'ExponentPushToken[cold]' }));
    m.del.mockResolvedValueOnce({ status: 401 });
    m.refreshSession.mockResolvedValueOnce({ data: { session: { user: { id: 'other' }, access_token: 'other-session' } } });
    const service = await import('@/lib/push-device');
    await expect(service.revokeCurrentDevice()).rejects.toMatchObject({ status: 401 });
    expect(m.del).toHaveBeenCalledTimes(1);
    expect(m.store.size).toBe(1);
  });
  it("does not wait for a cancelled OS permission request during logout", async () => {
    let release!: (value: { granted: boolean; canAskAgain: boolean }) => void;
    m.getPermissions.mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
    const service = await import("@/lib/push-device");
    const registration = service.registerCurrentDevice("u", "it");
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    let finished = false;
    const logout = service.revokeCurrentDevice().then(() => { finished = true; });
    try {
      await vi.waitFor(() => expect(finished).toBe(true), { timeout: 200 });
    } finally {
      release({ granted: true, canAskAgain: true });
      await registration;
      await logout;
    }
    expect(m.post).not.toHaveBeenCalled();
  });
  it("revokes candidate after lost POST response", async () => {
    m.post.mockResolvedValue({ status: 0 });
    const service = await import("@/lib/push-device");
    await service.registerCurrentDevice("u", "it");
    expect(service.getPushState()).toBe("error");
    await service.revokeCurrentDevice();
    expect(m.del).toHaveBeenCalledWith(
      "/api/push-tokens",
      { token: "ExponentPushToken[test]" },
      expect.anything(),
    );
  });
  it("revokes an already dispatched registration before its response arrives", async () => {
    let finish!: (value: { status: number }) => void;
    m.post.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const service = await import("@/lib/push-device");
    const registration = service.registerCurrentDevice("u", "it");
    await vi.waitFor(() => expect(finish).toBeTypeOf("function"));
    try {
      await service.revokeCurrentDevice();
      expect(m.del).toHaveBeenCalledWith("/api/push-tokens", { token: "ExponentPushToken[test]" },
        expect.objectContaining({ timeoutMs: 5_000 }));
      expect(m.store.size).toBe(0);
    } finally {
      finish({ status: 200 });
      await registration;
    }
    expect(service.getPushState()).toBe("idle");
    await vi.waitFor(() => expect(m.del).toHaveBeenCalledWith("/api/push-tokens",
      { token: "ExponentPushToken[test]", revokeSession: false }, expect.anything()));
  });
  it("revokes persisted token after cold start without registration", async () => {
    m.store.set(
      "21life-push-device",
      JSON.stringify({ userId: "u", token: "ExponentPushToken[cold]" }),
    );
    const service = await import("@/lib/push-device");
    await service.revokeCurrentDevice();
    expect(m.del).toHaveBeenCalledWith(
      "/api/push-tokens",
      { token: "ExponentPushToken[cold]" },
      expect.anything(),
    );
  });
  it("does not access native secure store during web logout", async () => {
    m.os = "web";
    const service = await import("@/lib/push-device");
    await service.revokeCurrentDevice();
    expect(m.read).not.toHaveBeenCalled();
  });
  it("does not register after logout started", async () => {
    const service = await import("@/lib/push-device");
    await service.revokeCurrentDevice();
    await service.registerCurrentDevice("u", "it");
    expect(m.post).not.toHaveBeenCalled();
  });
  it("does not obtain a token without OS permission", async () => {
    m.getPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    const service = await import("@/lib/push-device");
    await service.registerCurrentDevice("u", "it");
    expect(service.getPushState()).toBe("denied");
    expect(m.getToken).not.toHaveBeenCalled();
  });
  it("keeps the session when revocation fails", async () => {
    m.store.set(
      "21life-push-device",
      JSON.stringify({ userId: "u", token: "ExponentPushToken[cold]" }),
    );
    m.del.mockResolvedValue({ status: 0 });
    const service = await import("@/lib/push-device");
    await expect(service.revokeCurrentDevice()).rejects.toThrow(
      "PUSH_UNREGISTER_FAILED",
    );
    expect(m.store.size).toBe(1);
  });
});
