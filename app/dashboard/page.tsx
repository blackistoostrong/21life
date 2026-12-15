'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { AppLoader } from '@/components/ui/app-loader';
import { ManaLogo } from '@/components/ui/mana-logo';
import { AppProfileButton } from '@/components/navigation/app-profile-button';
import { MotionItem, MotionList, MotionPanel } from '@/components/ui/motion';
import { useLanguage } from '@/components/language-provider';
import { AdminNavigation } from '@/components/admin/admin-navigation';
import { PlaygroupManagementFilters } from '@/components/admin/playgroup-filters';
import { DEFAULT_PLAYGROUP_FILTERS, filterAdminPlaygroups, getGroupPlayerCount } from '@/lib/admin-playgroups';
import { usePlatformAdmin } from '@/hooks/use-platform-admin';
import { useDashboardAnalytics } from '@/hooks/use-dashboard-analytics';
import { DeckImage } from '@/components/deck-image';
import { getSupabaseErrorMessage } from '@/lib/supabase-errors';
import { isDemoUser } from '@/lib/demo';
import { fetchGroupByInviteCode, normalizeInviteCode } from '@/lib/join-arena';
import { authenticatedFetch } from '@/lib/authenticated-fetch';
import { PendingArenaInvitations } from '@/components/arena/pending-arena-invitations';
import {
  countProvisionalDeckRankings,
  filterDeckRankings,
  isProvisionalDeckRanking,
} from '@/lib/deck-ranking-visibility';

import { MANA_COLOR_LABELS } from '@/lib/mana-colors';
import { ManaColorBadge, ManaColorPills } from '@/components/ui/mana-color-pills';
import { AppModal } from '@/components/ui/modal-shell';
import { PanelWithActions } from '@/components/ui/panel-with-actions';
import {
  Plus,
  Users,
  Hash,
  Copy,
  LogOut,
  Skull,

  ArrowRight,
  CalendarDays,
  Trophy,
  Palette,
  BarChart3,

  ScrollText,
  ServerCog,
} from 'lucide-react';
import Link from 'next/link';
import { PlaygroupGuide } from '@/components/playgroup-guide';
import { DashboardResume } from '@/components/dashboard-resume';
import { formatMatchRecord,formatWinRate } from '@/lib/win-rate';

interface Group {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  created_by: string;
  created_at: string;
  profiles: { username: string; display_name: string | null };
  group_members: Array<{ user_id?: string; count?: number }>;
  matches?: Array<{ count: number }>;
}

export default function DashboardPage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { adminMode, loading: adminLoading } = usePlatformAdmin();
  const router = useRouter();
  const { toast } = useToast();
  const { copy: t } = useLanguage();
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupFilters, setGroupFilters] = useState(DEFAULT_PLAYGROUP_FILTERS);
  const visibleGroups = useMemo(() => adminMode ? filterAdminPlaygroups(groups, groupFilters) : groups, [adminMode, groups, groupFilters]);
  const [loading, setLoading] = useState(true);
  const [groupsError, setGroupsError] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [joiningCode, setJoiningCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const { analytics: personalAnalytics, loading: analyticsLoading, error: analyticsError, refresh: refreshAnalytics }
    = useDashboardAnalytics(user?.id,adminMode,!authLoading && !adminLoading);
  const [showProvisionalDecks, setShowProvisionalDecks] = useState(false);
  const visiblePersonalDecks = useMemo(
    () => filterDeckRankings(personalAnalytics?.topDecks ?? [], showProvisionalDecks),
    [personalAnalytics?.topDecks, showProvisionalDecks],
  );
  const provisionalPersonalDeckCount = countProvisionalDeckRankings(personalAnalytics?.topDecks ?? []);


  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  const fetchGroups = useCallback(async () => {
    if (!user || adminLoading) return;

    setGroupsError(false);
    try {
      if (adminMode) {
        const loadedGroups: Group[] = [];
        const pageSize = 500;
        for (let offset = 0; ; offset += pageSize) {
          const { data, error } = await supabase.from('groups')
            .select('*, profiles:created_by (username, display_name), group_members (count), matches (count)')
            .order('created_at', { ascending: false }).order('id')
            .range(offset, offset + pageSize - 1);
          if (error) throw error;
          loadedGroups.push(...(data as unknown as Group[] || []));
          if (!data || data.length < pageSize) break;
        }
        setGroups(loadedGroups);
        setLoading(false);
        return;
      }

      const { data: memberData, error: memberError } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('user_id', user!.id);

      if (memberError) throw memberError;
      if (!memberData || memberData.length === 0) {
        setLoading(false);
        return;
      }

      const groupIds = (memberData as { group_id: string }[]).map((m) => m.group_id);

      const { data, error } = await supabase
        .from('groups')
        .select(`
          *,
          profiles:created_by (username, display_name),
          group_members (user_id)
        `)
        .in('id', groupIds)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGroups(data as unknown as Group[] || []);
    } catch (error) {
      setGroupsError(true);
      console.error('Error fetching groups:', error);
    } finally {
      setLoading(false);
    }
  }, [adminLoading, adminMode, user]);

  useEffect(() => {
    if (user) void fetchGroups();
  }, [user, fetchGroups]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('groups')
        .insert({
          name: newGroupName,
          description: newGroupDescription || null,
          created_by: user!.id,
        })
        .select()
        .single();

      if (error) throw error;

      setGroups([data as unknown as Group, ...groups]);
      setShowCreateModal(false);
      setNewGroupName('');
      setNewGroupDescription('');

      toast({
        title: t({ it: 'Playgroup creato!', en: 'Playgroup created!' }),
        description: t({ it: 'Condividi il codice invito con il tuo gruppo', en: 'Share the invite code with your playgroup' }),
      });

      router.push(`/table/${data.id}?guide=1`);
    } catch (error: unknown) {
      console.error('Create group error:', error);
      const message =
        error instanceof Error
          ? error.message
          : error && typeof error === 'object' && 'message' in error
          ? (error as { message: string }).message
          : t({ it: 'Creazione playgroup non riuscita', en: 'Failed to create playgroup' });

      toast({
        title: t({ it: 'Errore', en: 'Error' }),
        description: message,
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };



  const handleJoinWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joiningCode.trim() || !user) return;

    if (isDemoUser(user)) {
      toast({
        title: t({ it: 'Account demo', en: 'Demo account' }),
        description: t({
          it: 'L\'account demo non può unirsi a playgroup reali. Crea il tuo playgroup demo dalla dashboard.',
          en: 'The demo account cannot join real playgroups. Create your own demo playgroup from the dashboard.',
        }),
        variant: 'destructive',
      });
      return;
    }

    setJoining(true);
    try {
      const group = await fetchGroupByInviteCode(supabase, joiningCode);

      if (!group) {
        toast({
          title: t({ it: 'Codice non valido', en: 'Invalid code' }),
          description: t({ it: 'Nessun playgroup trovato con questo codice', en: 'No playgroup found with that invite code' }),
          variant: 'destructive',
        });
        return;
      }

      const response = await authenticatedFetch('/api/arena-membership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: joiningCode }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Failed to join Playgroup');
      toast({
        title: t({ it: 'Entrato!', en: 'Joined!' }),
        description: t({ it: `Benvenuto in "${group.name}"`, en: `Welcome to "${group.name}"` }),
      });

      setShowJoinModal(false);
      setJoiningCode('');
      router.push(`/table/${group.id}`);
    } catch (error: unknown) {
      toast({
        title: t({ it: 'Errore', en: 'Error' }),
        description: getSupabaseErrorMessage(
          error,
          t({ it: 'Ingresso nel playgroup non riuscito', en: 'Failed to join playgroup' }),
        ),
        variant: 'destructive',
      });
    } finally {
      setJoining(false);
    }
  };

  const copyInviteCode = (code: string) => {
    const url = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(url);
    toast({
      title: t({ it: 'Copiato!', en: 'Copied!' }),
      description: t({ it: 'Link invito copiato negli appunti', en: 'Invite link copied to clipboard' }),
    });
  };

  const formatArenaDate = (date: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(date));
    } catch {
      return '';
    }
  };

  if (authLoading || loading) {
    return <AppLoader label={t({ it: 'Caricamento...', en: 'Loading...' })} />;
  }

  return (
    <div className="web-page min-h-screen min-w-0 overflow-x-hidden">
      <header className="web-header safe-top border-b border-border/50 bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="web-container max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-3">
          <ManaLogo size="md" showText />
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <span className="max-w-[16rem] truncate text-sm text-muted-foreground hidden sm:block" title={user?.email}>{user?.email}</span>
            {adminMode && (
              <>
              <Link href="/admin/users">
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" aria-label={t({ it: 'Utenti e report', en: 'Users and reports' })}>
                  <Users className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/admin/operations">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={t({ it: 'Operazioni', en: 'Operations' })}
                >
                  <ServerCog className="h-5 w-5" />
                </Button>
              </Link>
              <Link href="/admin/access-logs">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={t({ it: 'Log accessi', en: 'Access logs' })}
                >
                  <ScrollText className="h-5 w-5" />
                </Button>
              </Link>
              </>
            )}
            <AppProfileButton />
            <Button
              variant="ghost"
              onClick={signOut}
              aria-label={t({ it: 'Esci', en: 'Exit' })}
              className="text-muted-foreground hover:text-foreground px-2 sm:px-4"
            >
              <LogOut className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">{t({ it: 'Esci', en: 'Exit' })}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="web-container mx-auto w-full min-w-0 max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
        {adminMode && <AdminNavigation />}
        <PanelWithActions
          variant="strong"
          className="dashboard-heading dashboard-masthead mb-6 sm:mb-8"
          actions={(
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setJoiningCode('');
                  setShowJoinModal(true);
                }}
                className="flex-1 border-border text-foreground hover:bg-accent"
              >
                <Hash className="mr-2 h-4 w-4" />
                {t({ it: 'Entra nel playgroup', en: 'Join Playgroup' })}
              </Button>
              <Button
                onClick={() => setShowCreateModal(true)}
                variant="outline" className="flex-1 border-border"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t({ it: 'Crea playgroup', en: 'Create Playgroup' })}
              </Button>
            </>
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold leading-tight text-foreground sm:text-4xl">{adminMode ? t({ it: 'Gestione playgroup', en: 'Playgroup management' }) : t({ it: 'I tuoi playgroup', en: 'Your Playgroups' })}</h1>
            {adminMode && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                {t({ it: 'Vista amministratore', en: 'Admin view' })}
              </span>
            )}
          </div>
          {groups.length === 0 && <p className="text-muted-foreground">{t({ it: 'Crea o entra in un playgroup per tracciare le partite', en: 'Create or join a playgroup to track your matches' })}</p>}
        </PanelWithActions>

        {user && <PlaygroupGuide key={user.id} accountId={user.id} mode="welcome" initiallyOpen={groups.length === 0 && !groupsError} />}
        <PendingArenaInvitations onAccepted={() => void fetchGroups()} />

        {groupsError && <div role="alert" className="web-flow-help"><p>{t({it:'Elenco Playgroup non aggiornato. Riprova prima di creare un nuovo gruppo.',en:'Playgroup list is not current. Retry before creating a new group.'})}</p><Button variant="outline" onClick={() => void fetchGroups()}>{t({it:'Riprova',en:'Retry'})}</Button></div>}
        <div className="dashboard-overview">
        <section className="min-w-0" aria-label={t({ it: 'Playgroup', en: 'Playgroups' })}>
        {adminMode && <PlaygroupManagementFilters filters={groupFilters} onChange={setGroupFilters} visibleCount={visibleGroups.length} totalCount={groups.length} />}
        {!groupsError && groups.length > 0 && visibleGroups.length === 0 ? <p role="status" className="py-8 text-muted-foreground">{t({ it: 'Nessun playgroup corrisponde ai filtri.', en: 'No playgroups match the filters.' })}</p> : groups.length === 0 && !groupsError ? (
          <Card className="bg-card/50 border-border">
            <CardContent className="py-12 text-center">
              <Skull className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">{t({ it: 'Nessun playgroup', en: 'No playgroups yet' })}</h3>
              <p className="text-muted-foreground mb-4">
                {t({ it: 'Crea un playgroup per iniziare a tracciare le partite del tuo gruppo', en: 'Create a playgroup to begin tracking matches with your group' })}
              </p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800"
              >
                <Plus className="w-4 h-4 mr-2" />
                {t({ it: 'Crea il primo playgroup', en: 'Create Your First Playgroup' })}
              </Button>
            </CardContent>
          </Card>
        ) : adminMode ? (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm" aria-label={t({ it: 'Elenco playgroup', en: 'Playgroup directory' })}>
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3 font-medium">Playgroup</th>
                  <th scope="col" className="p-2 text-right font-medium">{t({ it: 'Giocatori', en: 'Players' })}</th>
                  <th scope="col" className="p-2 text-right font-medium">{t({ it: 'Partite', en: 'Matches' })}</th>
                  <th scope="col" className="hidden p-3 font-medium md:table-cell">{t({ it: 'Creato il', en: 'Created' })}</th>
                  <th scope="col" className="p-2"><span className="sr-only">{t({ it: 'Azioni', en: 'Actions' })}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleGroups.map((group) => <tr key={group.id} className="hover:bg-muted/30">
                  <th scope="row" className="max-w-[14rem] p-3 font-normal">
                    <Link href={`/table/${group.id}`} className="break-words font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring">{group.name}</Link>
                    <p className="mt-1 break-words text-xs text-muted-foreground">{t({ it: 'Creatore', en: 'Creator' })}: {group.profiles?.display_name || group.profiles?.username || '—'}</p>
                    <button type="button" className="mt-1 min-h-8 rounded px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline focus-visible:outline-ring" onClick={() => void copyInviteCode(group.invite_code)} aria-label={t({ it: `Copia invito per ${group.name}`, en: `Copy invite for ${group.name}` })}>{group.invite_code}</button>
                  </th>
                  <td className="p-2 text-right tabular-nums">{getGroupPlayerCount(group)}</td>
                  <td className="p-2 text-right tabular-nums">{group.matches?.[0]?.count || 0}</td>
                  <td className="hidden p-3 text-xs text-muted-foreground md:table-cell">{formatArenaDate(group.created_at)}</td>
                  <td className="p-2"><Button asChild size="sm" variant="outline"><Link href={`/table/${group.id}`}>{t({ it: 'Apri', en: 'Open' })}<span className="sr-only"> {group.name}</span></Link></Button></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        ) : (
          <MotionList className="dashboard-groups grid gap-5 lg:grid-cols-2">
            {visibleGroups.map((group, index) => (
              <MotionItem
                key={group.id}
              >
                <Card
                  className={`dashboard-group ${index === 0 ? 'dashboard-group-lead' : ''} group relative h-full cursor-pointer overflow-hidden border-border/70 bg-card/70 transition-colors`}
                  onClick={() => router.push(`/table/${group.id}`)}
                >
                  <div className="dashboard-group-decoration pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent" />
                  <div className="dashboard-group-decoration pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-emerald-500/10 blur-3xl transition-opacity group-hover:opacity-90" />
                  <CardHeader className="dashboard-group-header space-y-4 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-2">
                        <CardTitle className="dashboard-group-title text-2xl font-bold leading-tight text-foreground transition-colors sm:text-3xl">
                          <Link href={`/table/${group.id}`} className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={(event) => event.stopPropagation()}>{group.name}</Link>
                        </CardTitle>
                        <p className="dashboard-group-members text-sm text-muted-foreground">{getGroupPlayerCount(group)} {t({ it: 'giocatori', en: 'players' })}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t({ it: 'Copia link invito', en: 'Copy invite link' })}
                        className="shrink-0 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-200"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyInviteCode(group.invite_code);
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    {group.description && (
                      <CardDescription className="max-w-2xl break-words text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {group.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="dashboard-group-content space-y-5 px-5 pb-5 sm:px-6 sm:pb-6">
                    {user && <DashboardResume key={`${user.id}:${group.id}`} accountId={user.id} groupId={group.id} adminMode={adminMode} />}
                    <div className="dashboard-group-details grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="min-w-0 rounded-xl border border-border/70 bg-background/35 p-2.5 sm:p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                          <Users className="h-3.5 w-3.5" />
                          {t({ it: 'Tavolo', en: 'Table' })}
                        </div>
                        <div className="text-base font-semibold text-foreground sm:text-lg">
                          {getGroupPlayerCount(group)}
                        </div>
                        <div className="text-xs text-muted-foreground">{t({ it: 'giocatori', en: 'players' })}</div>
                      </div>
                      <div className="min-w-0 rounded-xl border border-border/70 bg-background/35 p-2.5 sm:p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                          <Hash className="h-3.5 w-3.5" />
                          {t({ it: 'Invito', en: 'Invite' })}
                        </div>
                        <div className="truncate font-mono text-xs font-semibold text-emerald-200 sm:text-lg">
                          {group.invite_code}
                        </div>
                      </div>
                      <div className="min-w-0 rounded-xl border border-border/70 bg-background/35 p-2.5 sm:p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {t({ it: 'Creata', en: 'Created' })}
                        </div>
                        <div className="text-sm font-medium text-foreground">
                          {formatArenaDate(group.created_at)}
                        </div>
                      </div>
                    </div>
                    <div className="dashboard-group-footer flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm text-muted-foreground">
                        {t({ it: 'Partite, classifiche e premi', en: 'Matches, rankings and awards' })}
                      </span>
                      <Button
                        type="button"
                        className="w-full shrink-0 bg-gradient-to-r from-emerald-600 to-teal-700 text-white hover:from-emerald-700 hover:to-teal-800 sm:w-auto"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/table/${group.id}`);
                        }}
                      >
                        {t({ it: 'Apri', en: 'Open' })}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </MotionItem>
            ))}
          </MotionList>
        )}
        </section>
        <aside className="dashboard-summary hidden lg:block" aria-label={adminMode ? t({ it: 'Riepilogo globale', en: 'Global overview' }) : t({ it: 'Il tuo riepilogo', en: 'Your overview' })}>
          <h2 className="text-lg text-foreground">{adminMode ? t({ it: 'Riepilogo globale', en: 'Global overview' }) : t({ it: 'Il tuo riepilogo', en: 'Your overview' })}</h2>
          {personalAnalytics ? (
            <dl>
              {[
                { label: t({ it: 'Partite', en: 'Matches' }), value: personalAnalytics.gamesPlayed },
                { label: t({ it: 'Win rate', en: 'Win rate' }), value: formatWinRate(personalAnalytics) },
                { label: t({ it: 'Mazzi', en: 'Decks' }), value: personalAnalytics.uniqueDecks },
                { label: t({ it: 'Vittorie', en: 'Wins' }), value: personalAnalytics.wins },
                { label: t({ it: 'Streak attuale', en: 'Current streak' }), value: `${personalAnalytics.currentWinStreak}W` },
                { label: t({ it: 'Streak migliore', en: 'Best streak' }), value: `${personalAnalytics.longestWinStreak}W` },
              ].map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          ) : <p className="mt-4 text-sm text-muted-foreground">{t({ it: 'Statistiche non disponibili.', en: 'Statistics unavailable.' })}</p>}
          <Link href="/profile" className="mt-6 inline-flex items-center gap-2 rounded-sm text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{t({ it: 'Apri profilo e mazzi', en: 'Open profile and decks' })}<ArrowRight className="h-4 w-4" /></Link>
        </aside>
        </div>

        <section className="mt-8 min-w-0 max-w-full sm:mt-10">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {adminMode
                  ? t({ it: 'Insights globali', en: 'Global Insights' })
                  : t({ it: 'Analytics personali', en: 'Personal Analytics' })}
              </h2>
              <p className="text-sm text-muted-foreground">
                {adminMode
                  ? t({
                    it: 'Mazzi giocati dagli utenti reali (esclusi admin, usertest e demo).',
                    en: 'Decks played by real users (excluding admin, usertest, and demo).',
                  })
                  : t({ it: 'Solo mazzi che hai giocato almeno una volta.', en: 'Only decks you have played at least once.' })}
              </p>
            </div>
          </div>

          {analyticsLoading ? <Card><CardContent className="py-8 text-center" role="status">{t({ it: 'Caricamento statistiche…', en: 'Loading statistics…' })}</CardContent></Card>
            : analyticsError ? <Card><CardContent className="space-y-3 py-8 text-center"><p role="alert">{t({ it: 'Statistiche non disponibili. Nessun risultato parziale viene mostrato.', en: 'Statistics unavailable. Partial results are not displayed.' })}</p><Button variant="outline" onClick={refreshAnalytics}>{t({ it: 'Riprova', en: 'Retry' })}</Button></CardContent></Card>
            : !personalAnalytics || personalAnalytics.gamesPlayed === 0 ? (
            <Card className="border-border/70 bg-card/50">
              <CardContent className="py-8 text-center">
                <BarChart3 className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                <h3 className="mb-1 text-base font-semibold text-foreground">
                  {adminMode
                    ? t({ it: 'Nessun dato globale ancora', en: 'No global data yet' })
                    : t({ it: 'Nessun dato personale ancora', en: 'No personal data yet' })}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {adminMode
                    ? t({ it: 'Quando gli utenti registreranno partite con i loro mazzi, vedrai qui statistiche aggregate.', en: 'When users record matches with their decks, aggregated stats will appear here.' })
                    : t({ it: 'Registra una partita con uno dei tuoi mazzi per vedere statistiche e colori preferiti.', en: 'Record a match with one of your decks to see stats and favorite colors.' })}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="dashboard-analytics-grid grid min-w-0 max-w-full items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
              <Card className="min-w-0 max-w-full overflow-hidden border-border/70 bg-card/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <Trophy className="h-5 w-5 text-emerald-300" />
                    {t({ it: 'Top 10 mazzi', en: 'Top 10 Decks' })}
                  </CardTitle>
                  <CardDescription>
                    {t({ it: 'Ordinati per win rate, poi partite giocate.', en: 'Sorted by win rate, then games played.' })}
                  </CardDescription>
                  {provisionalPersonalDeckCount > 0 ? (
                    <button
                      type="button"
                      aria-pressed={showProvisionalDecks}
                      onClick={() => setShowProvisionalDecks((value) => !value)}
                      className="w-fit rounded-full border border-border bg-background/50 px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:border-emerald-500/50 hover:text-emerald-200"
                    >
                      {showProvisionalDecks
                        ? t({ it: 'Nascondi mazzi con meno di 5 partite', en: 'Hide decks under 5 games' })
                        : t({ it: `Mostra ${provisionalPersonalDeckCount} mazzi con meno di 5 partite`, en: `Show ${provisionalPersonalDeckCount} decks under 5 games` })}
                    </button>
                  ) : null}
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {visiblePersonalDecks.map((deck, index) => (
                      <div key={deck.id} className="flex flex-col gap-2 rounded-md border border-border/60 bg-background/35 p-3 sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-3">
                        <div className="flex w-full min-w-0 items-center gap-3 sm:block sm:w-auto">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-bold text-emerald-200">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1 sm:hidden">
                            <p className="truncate font-semibold text-foreground">{deck.name}</p>
                            {isProvisionalDeckRanking(deck.gamesPlayed) ? <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">{t({ it: 'Campione ridotto', en: 'Low sample' })}</span> : null}
                            {adminMode && deck.ownerUsername ? (
                              <p className="truncate text-xs text-muted-foreground">@{deck.ownerUsername}</p>
                            ) : null}
                            <p className="truncate text-sm text-emerald-300">{deck.commander}</p>
                          </div>
                          <div className="ml-auto shrink-0 text-right text-sm sm:hidden">
                            <p className="font-semibold text-foreground">{formatMatchRecord(deck)}</p>
                            <p className="text-xs text-muted-foreground">{formatWinRate(deck)} {t({ it: 'win', en: 'win' })}</p>
                          </div>
                        </div>
                        <div className="hidden min-w-0 sm:block">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold text-foreground">{deck.name}</p>
                            {isProvisionalDeckRanking(deck.gamesPlayed) ? <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">{t({ it: 'Campione ridotto', en: 'Low sample' })}</span> : null}
                            <ManaColorPills colors={deck.colors} size="xs" gap="tight" />
                          </div>
                          {adminMode && deck.ownerUsername ? (
                            <p className="truncate text-xs text-muted-foreground">@{deck.ownerUsername}</p>
                          ) : null}
                          <p className="truncate text-sm text-emerald-300">{deck.commander}</p>
                        </div>
                        <ManaColorPills colors={deck.colors} size="xs" gap="tight" className="sm:hidden" />
                        <div className="hidden text-right sm:block">
                          <p className="text-sm font-semibold text-foreground">{formatMatchRecord(deck)}</p>
                          <p className="text-xs text-muted-foreground">{formatWinRate(deck)} {t({ it: 'win', en: 'win' })}</p>
                        </div>
                      </div>
                    ))}
                    {visiblePersonalDecks.length === 0 ? (
                      <p className="py-5 text-center text-sm text-muted-foreground">{t({ it: 'Nessun mazzo ha ancora raggiunto 5 partite.', en: 'No deck has reached 5 games yet.' })}</p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>

              <div className="dashboard-analytics-side min-w-0 max-w-full space-y-5">
                <div className="dashboard-mobile-metrics grid grid-cols-2 gap-3">
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Partite', en: 'Matches' })}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{personalAnalytics.gamesPlayed}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Mazzi', en: 'Decks' })}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{personalAnalytics.uniqueDecks}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Vittorie', en: 'Wins' })}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{personalAnalytics.wins}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Win rate', en: 'Win rate' })}</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">
                        {formatWinRate(personalAnalytics)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Streak attuale', en: 'Current streak' })}</p>
                      <p className={`mt-1 text-2xl font-bold ${personalAnalytics.currentWinStreak > 0 ? 'text-emerald-400' : 'text-foreground'}`}>
                        {personalAnalytics.currentWinStreak > 0 ? `${personalAnalytics.currentWinStreak}W` : '0'}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-border/70 bg-card/60">
                    <CardContent className="p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{t({ it: 'Streak migliore', en: 'Best streak' })}</p>
                      <p className={`mt-1 text-2xl font-bold ${personalAnalytics.longestWinStreak > 0 ? 'text-amber-300' : 'text-foreground'}`}>
                        {personalAnalytics.longestWinStreak > 0 ? `${personalAnalytics.longestWinStreak}W` : '0'}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {personalAnalytics.bestDeck ? (
                  <Card className="border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 to-card/60">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-foreground">
                        {t({ it: 'Miglior mazzo', en: 'Best deck' })}
                      </CardTitle>
                      <CardDescription>
                        {t({ it: 'Min. 3 partite · win rate più alto', en: 'Min. 3 games · highest win rate' })}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex min-w-0 items-center gap-3 rounded-md border border-border/60 bg-background/35 p-3">
                        <DeckImage
                          src={personalAnalytics.bestDeck.commanderImage}
                          alt={personalAnalytics.bestDeck.commander}
                          className="h-14 w-14 shrink-0 rounded object-cover object-top"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold text-foreground">{personalAnalytics.bestDeck.name}</p>
                            <ManaColorPills colors={personalAnalytics.bestDeck.colors} size="xs" gap="tight" />
                          </div>
                          <p className="truncate text-sm text-emerald-300">{personalAnalytics.bestDeck.commander}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold text-foreground">
                            {formatMatchRecord(personalAnalytics.bestDeck)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatWinRate(personalAnalytics.bestDeck)} {t({ it: 'win', en: 'win' })}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {personalAnalytics.colorWinStats.length > 0 ? (
                  <Card className="border-border/70 bg-card/60">
                    <CardHeader>
                      <CardTitle className="text-base text-foreground">
                        {t({ it: 'Win rate per colore', en: 'Win rate by color' })}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {personalAnalytics.colorWinStats.map((stat) => {
                          const label = MANA_COLOR_LABELS[stat.color] || MANA_COLOR_LABELS.C;
                          return (
                            <div key={`win-${stat.color}`}>
                              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                                <span className="flex items-center gap-2">
                                  <ManaColorBadge color={stat.color} size="sm" />
                                  <span className="font-medium text-foreground">
                                    {t({ it: label.it, en: label.en })}
                                  </span>
                                </span>
                                <span className="text-muted-foreground">{stat.wins}W · {formatWinRate(stat)}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                                <div className="h-full rounded-full bg-emerald-400/90" style={{ width: `${stat.winRate}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {personalAnalytics.winConditions.length > 0 ? (
                  <Card className="border-border/70 bg-card/60">
                    <CardHeader><CardTitle className="text-base text-foreground">{t({ it: 'Condizioni di vittoria', en: 'Win conditions' })}</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {personalAnalytics.winConditions.map((stat) => {
                        const labels: Record<string, { it: string; en: string }> = {
                          last_standing: { it: 'Ultimo in gioco', en: 'Last standing' }, combo: { it: 'Combo', en: 'Combo' },
                          concession: { it: 'Concessione', en: 'Concession' }, alternate_card: { it: 'Carta alternativa', en: 'Alternate card' }, other: { it: 'Altro', en: 'Other' },
                        };
                        return <div key={stat.condition}><div className="mb-1 flex justify-between text-sm"><span>{t(labels[stat.condition] ?? { it: stat.condition, en: stat.condition })}</span><span className="text-muted-foreground">{stat.wins}W · {stat.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-violet-400/90" style={{ width: `${stat.percentage}%` }} /></div></div>;
                      })}
                    </CardContent>
                  </Card>
                ) : null}

                <Card className="border-border/70 bg-card/60">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-foreground">
                      <Palette className="h-5 w-5 text-emerald-300" />
                      {t({ it: 'Colori più giocati', en: 'Most Played Colors' })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {personalAnalytics.colorStats.map((stat) => {
                        const label = MANA_COLOR_LABELS[stat.color] || MANA_COLOR_LABELS.C;
                        return (
                          <div key={stat.color}>
                            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                              <span className="flex items-center gap-2">
                                <ManaColorBadge color={stat.color} size="sm" />
                                <span className="font-medium text-foreground">
                                  {t({ it: label.it, en: label.en })}
                                </span>
                              </span>
                              <span className="text-muted-foreground">{stat.gamesPlayed} / {stat.percentage}%</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-secondary">
                              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${stat.percentage}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </section>
      </main>

      {showJoinModal && (
        <AppModal
          open={showJoinModal}
          onOpenChange={(open) => {
            setShowJoinModal(open);
            if (!open) setJoiningCode('');
          }}
          title={t({ it: 'Entra in un playgroup', en: 'Join a Playgroup' })}
        >
            <CardHeader>
              <CardTitle className="text-foreground">{t({ it: 'Entra in un playgroup', en: 'Join a Playgroup' })}</CardTitle>
              <CardDescription className="text-muted-foreground">
                {t({ it: 'Inserisci il codice invito condiviso dal creatore del playgroup.', en: 'Enter the invite code shared by the playgroup creator.' })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleJoinWithCode} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t({ it: 'Codice invito', en: 'Invite code' })}</label>
                  <Input
                    autoFocus
                    value={joiningCode}
                    onChange={(e) => setJoiningCode(e.target.value)}
                    onBlur={() => setJoiningCode((code) => code.toUpperCase())}
                    placeholder={t({ it: 'Es. PHY123', en: 'e.g. PHY123' })}
                    className="bg-background/50 border-border text-foreground placeholder:text-muted-foreground uppercase tracking-widest"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowJoinModal(false);
                      setJoiningCode('');
                    }}
                    className="flex-1 border-border text-foreground"
                  >
                    {t({ it: 'Annulla', en: 'Cancel' })}
                  </Button>
                  <Button
                    type="submit"
                    disabled={joining || !joiningCode.trim()}
                    variant="outline" className="flex-1 border-border"
                  >
                    {joining ? t({ it: 'Accesso...', en: 'Joining...' }) : t({ it: 'Entra', en: 'Join' })}
                  </Button>
                </div>
              </form>
            </CardContent>
        </AppModal>
      )}

      {showCreateModal && (
        <AppModal
          open={showCreateModal}
          onOpenChange={setShowCreateModal}
          title={t({ it: 'Crea nuovo playgroup', en: 'Create New Playgroup' })}
        >
            <CardHeader>
              <CardTitle className="text-foreground">{t({ it: 'Crea nuovo playgroup', en: 'Create New Playgroup' })}</CardTitle>
              <CardDescription className="text-muted-foreground">
                {t({ it: 'Crea uno spazio per il tuo gruppo di gioco', en: 'Create a battleground for your playgroup' })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t({ it: 'Nome playgroup', en: 'Playgroup Name' })}</label>
                  <Input
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder={t({ it: 'Partite del venerdi sera', en: 'Friday Night Matches' })}
                    required
                    className="bg-background/50 border-border text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">{t({ it: 'Descrizione (opzionale)', en: 'Description (optional)' })}</label>
                  <Input
                    value={newGroupDescription}
                    onChange={(e) => setNewGroupDescription(e.target.value)}
                    placeholder={t({ it: 'Partite settimanali al negozio locale', en: 'Weekly games at the local shop' })}
                    className="bg-background/50 border-border text-foreground placeholder:text-muted-foreground"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 border-border text-foreground"
                  >
                    {t({ it: 'Annulla', en: 'Cancel' })}
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    variant="outline" className="flex-1 border-border"
                  >
                    {creating ? t({ it: 'Creazione...', en: 'Creating...' }) : t({ it: 'Crea', en: 'Create' })}
                  </Button>
                </div>
              </form>
            </CardContent>
        </AppModal>
      )}
    </div>
  );
}
