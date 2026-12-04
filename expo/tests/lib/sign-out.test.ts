import { describe, expect, it, vi } from 'vitest';
import { signOutCurrentDevice } from '@/lib/sign-out';

describe('device sign-out', () => {
  it('revokes push before ending only this session', async () => {
    const order: string[] = [];
    const revoke = vi.fn(async () => { order.push('push'); });
    const auth = { signOut: vi.fn(async () => { order.push('auth'); return { error: null }; }), getSession: vi.fn() };
    await signOutCurrentDevice(revoke, auth);
    expect(order).toEqual(['push', 'auth']);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
  it('retains credentials if push revocation is unconfirmed', async () => {
    const auth = { signOut: vi.fn(), getSession: vi.fn() };
    await expect(signOutCurrentDevice(async () => { throw Error('push'); }, auth)).rejects.toThrow('push');
    expect(auth.signOut).not.toHaveBeenCalled();
  });
  it('does not report a false failure when the SDK already removed the session', async () => {
    const auth = { signOut: vi.fn(async () => ({ error: Error('remote') })), getSession: vi.fn(async () => ({ data: { session: null } })) };
    await expect(signOutCurrentDevice(async () => {}, auth)).resolves.toBeUndefined();
  });
  it('reports an actual failure if the user remains signed in', async () => {
    const auth = { signOut: vi.fn(async () => ({ error: Error('remote') })), getSession: vi.fn(async () => ({ data: { session: { user: 'current' } } })) };
    await expect(signOutCurrentDevice(async () => {}, auth)).rejects.toThrow('remote');
  });
});
