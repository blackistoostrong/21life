import { HomeRecovery } from '@/components/live-game/home-recovery';
import { Text } from '@/components/ui/text';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { showAppAlert } from '@/lib/app-alert';
import { PlaygroupGuide } from '@/components/playgroup-guide';
import { ArenaCard } from '@/components/dashboard/arena-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DashboardSkeleton } from '@/components/ui/screen-skeletons';
import { Modal } from '@/components/ui/modal';
import { Screen } from '@/components/ui/screen';
import { ManaLogo } from '@/components/ui/mana-logo';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/theme';
import { useGroups } from '@/hooks/use-groups';
import { useScreenInsets } from '@/hooks/use-screen-insets';
import { fetchGroupByInviteCode } from '@/lib/join-arena';
import { getSupabaseErrorMessage } from '@/lib/supabase-errors';
import { supabase } from '@/lib/supabase';
import { responsiveGridColumns } from '@/lib/layout';
import { apiPost } from '@/lib/api';
import { PendingArenaInvitations } from '@/components/dashboard/pending-arena-invitations';
import { NotificationInboxButton } from '@/components/dashboard/notification-inbox-button';

export default function DashboardScreen() {
  const { user } = useAuth();
  const { copy, language } = useLanguage();
  const router = useRouter();
  const { groups, loading: groupsLoading, error: groupsError, refresh: refreshGroups } = useGroups(user?.id);

  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [joiningCode, setJoiningCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const { scrollContentStyle } = useScreenInsets();
  const { width, fontScale } = useWindowDimensions();
  const stackActions = width < 390 || fontScale > 1.12 || language === 'it';
  const useArenaGrid = responsiveGridColumns(width >= 700 ? width - 200 : width, 340, 2, 14) > 1;

  const formatArenaDate = useCallback((date: string) => {
    try {
      return new Intl.DateTimeFormat(language === 'it' ? 'it-IT' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(date));
    } catch {
      return '';
    }
  }, [language]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshGroups();
    setRefreshing(false);
  }, [refreshGroups]);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || !user) return;

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from('groups')
        .insert({
          name: newGroupName.trim(),
          description: newGroupDescription.trim() || null,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setShowCreateModal(false);
      setNewGroupName('');
      setNewGroupDescription('');
      await refreshGroups();
      router.push({ pathname: '/table/[id]', params: { id: data.id, guide: '1' } });
    } catch (error) {
      showAppAlert(
        copy('error'),
        getSupabaseErrorMessage(error, copy('createArenaFailed')),
      );
    } finally {
      setCreating(false);
    }
  };

  const handleJoinWithCode = async () => {
    if (!joiningCode.trim() || !user) return;

    setJoining(true);
    try {
      const group = await fetchGroupByInviteCode(supabase, joiningCode);

      if (!group) {
        showAppAlert(copy('invalidInviteCode'), copy('invalidInviteCodeHint'));
        return;
      }

      const { status, error } = await apiPost('/api/arena-membership', { inviteCode: joiningCode });
      if (status !== 200) throw new Error(error || copy('joinArenaFailed'));
      showAppAlert(copy('joinedArena'), `${copy('welcome')} "${group.name}"`);

      setShowJoinModal(false);
      setJoiningCode('');
      router.push({ pathname: '/table/[id]', params: { id: group.id } });
    } catch (error) {
      showAppAlert(
        copy('error'),
        getSupabaseErrorMessage(error, copy('joinArenaFailed')),
      );
    } finally {
      setJoining(false);
    }
  };

  if (groupsLoading && groups.length === 0) {
    return <DashboardSkeleton contentStyle={scrollContentStyle} />;
  }

  return (
    <Screen scroll={false} padded={false}>
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{gap:16}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><ManaLogo size="lg" showText /><NotificationInboxButton /></View>
          <View style={{gap:8}}><Text accessibilityRole="header" style={styles.title}>{copy('yourArenas')}</Text>{groups.length === 0 && <Text style={styles.subtitle}>{copy('arenasSubtitle')}</Text>}</View>
          <View style={{flexDirection: stackActions ? 'column' : 'row',gap:10}}><Button label={copy('joinArena')} variant="outline" icon="enter-outline" onPress={() => {setJoiningCode('');setShowJoinModal(true);}} style={stackActions ? undefined : styles.actionButton}/><Button label={copy('createArena')} variant="outline" icon="add" onPress={() => setShowCreateModal(true)} style={stackActions ? undefined : styles.actionButton}/></View>
        </View>
        {user && <HomeRecovery key={'recovery-' + user.id} account={user.id} groups={groups} />}
        {user && <PlaygroupGuide key={user.id} accountId={user.id} mode="welcome" initiallyOpen={groups.length === 0 && !groupsError} />}
        <PendingArenaInvitations
          labels={{ title: copy('arenaInvitation'), accept: copy('accept'), decline: copy('decline') }}
          onAccepted={() => void refreshGroups()}
        />

        {groupsError && <View><Text accessibilityRole="alert">{language === 'it' ? 'Elenco Playgroup non aggiornato. Riprova.' : 'Playgroup list is not current. Retry.'}</Text><Button label={language === 'it' ? 'Riprova' : 'Retry'} onPress={() => void refreshGroups()} /></View>}
        {groups.length === 0 && !groupsError ? null : (
          <View style={styles.arenaList}>
            {groups.map((group, index) => (
              <View key={group.id} style={[styles.arenaItem, useArenaGrid && styles.arenaItemTablet]}>
                <ArenaCard
                  group={group}
                  featured={index === 0}
                  accountId={user?.id}
                  arenaLabel={copy('arenaLabel')}
                  playersLabel={group.group_members.length === 1 ? (language === 'it' ? 'giocatore' : 'player') : copy('players')}
                  tableLabel={copy('table')}
                  createdLabel={copy('created')}
                  openHint={copy('openArenaHint')}
                  openLabel={copy('open')}
                  formatDate={formatArenaDate}
                  onOpen={() => router.push({ pathname: '/table/[id]', params: { id: group.id } })}
                />
              </View>
            ))}
          </View>
        )}

      </ScrollView>

      <Modal visible={showJoinModal} onClose={() => setShowJoinModal(false)}>
        <Text style={styles.modalTitle}>{copy('joinArenaTitle')}</Text>
        <Text style={styles.modalBody}>{copy('joinArenaHint')}</Text>
        <Input
          label={copy('inviteCode')}
          value={joiningCode}
          onChangeText={(value) => setJoiningCode(value.toUpperCase())}
          placeholder={copy('inviteCodePlaceholder')}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <View style={styles.modalActions}>
          <Button
            label={copy('cancel')}
            variant="ghost"
            onPress={() => {
              setShowJoinModal(false);
              setJoiningCode('');
            }}
            style={styles.modalButton}
          />
          <Button
            label={joining ? copy('joining') : copy('join')}
            disabled={joining || !joiningCode.trim()}
            onPress={handleJoinWithCode}
            style={styles.modalButton}
          />
        </View>
      </Modal>

      <Modal visible={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <Text style={styles.modalTitle}>{copy('createArenaTitle')}</Text>
        <Text style={styles.modalBody}>{copy('createArenaHint')}</Text>
        <Input
          label={copy('arenaName')}
          value={newGroupName}
          onChangeText={setNewGroupName}
          placeholder={copy('arenaNamePlaceholder')}
        />
        <Input
          label={copy('arenaDescription')}
          value={newGroupDescription}
          onChangeText={setNewGroupDescription}
          placeholder={copy('arenaDescriptionPlaceholder')}
        />
        <View style={styles.modalActions}>
          <Button
            label={copy('cancel')}
            variant="ghost"
            onPress={() => setShowCreateModal(false)}
            style={styles.modalButton}
          />
          <Button
            label={creating ? copy('creating') : copy('create')}
            disabled={creating || !newGroupName.trim()}
            onPress={handleCreateGroup}
            style={styles.modalButton}
          />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.foreground,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  actionButton: {
    flex: 1,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: colors.foreground,
    fontSize: 18,
    fontWeight: '600',
  },
  emptyBody: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  arenaList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  arenaItem: {
    width: '100%',
  },
  arenaItemTablet: {
    width: '48%',
    flexGrow: 1,
  },
  modalTitle: {
    color: colors.foreground,
    fontSize: 20,
    fontWeight: '700',
  },
  modalBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  modalButton: {
    flex: 1,
    minWidth: 132,
  },
});
