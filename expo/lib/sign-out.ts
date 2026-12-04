type SignOutAuth = {
  signOut: (options: { scope: 'local' }) => Promise<{ error: unknown }>;
  getSession: () => Promise<{ data: { session: unknown }; error?: unknown }>;
};

/** Push revocation must acknowledge before we discard the device's credentials. */
export async function signOutCurrentDevice(revokeDevice: () => Promise<void>, auth: SignOutAuth) {
  await revokeDevice();
  const { error } = await auth.signOut({ scope: 'local' });
  if (!error) return;
  // The installed SDK clears local storage even when the remote logout fails.
  // Do not show a failure over the login screen after a successful local exit.
  const current = await auth.getSession();
  if (current.error || current.data.session) throw error;
}
