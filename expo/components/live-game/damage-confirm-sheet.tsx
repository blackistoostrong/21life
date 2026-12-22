import { ChoiceMenu } from '@/components/ui/choice-menu';
import { Text } from '@/components/ui/text';
import { useEffect, useState } from 'react';
import { Modal as RNModal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DeckImage } from '@/components/deck/deck-image';
import { Button } from '@/components/ui/button';
import { HoldPressable } from '@/components/ui/hold-pressable';
import { colors, radii, spacing } from '@/constants/theme';
import { isIPadViewport } from '@/lib/layout';
import type { DamageMode, GroupDamageScope, LiveGamePlayer } from '@/lib/live-game';

type DamageConfirmSheetProps = {
  visible: boolean;
  source: LiveGamePlayer | null;
  target: LiveGamePlayer | null;
  sourceRotation?: number;
  defaultMode?: DamageMode;
  commanderMode?: boolean;
  labels: {
    title: string;
    amount: string;
    lifeDamage: string;
    commanderDamage: string;
    infectDamage: string;
    apply: string;
    cancel: string;
    thisPlayer: string;
    eachOpponent: string;
    everyone: string;
    drain: string;
    drainHint: string;
    lifelink: string;
    lifelinkHint: string;
  };
  onClose: () => void;
  onConfirm: (input: { amount: number; mode: DamageMode; scope: 'single' | GroupDamageScope; drain: boolean }) => void;
};

export function DamageConfirmSheet({
  visible,
  source,
  target,
  sourceRotation = 0,
  defaultMode = 'life',
  commanderMode = true,
  labels,
  onClose,
  onConfirm,
}: DamageConfirmSheetProps) {
  const { width, height } = useWindowDimensions();
  const isIPad = isIPadViewport(Platform.OS, width, height);
  const quarterTurn = Math.abs(sourceRotation) % 180 === 90;
  const phoneCardWidth = Math.max(
    300,
    Math.min(620, (quarterTurn ? height : width) - 64),
  );
  const phoneCardHeight = Math.max(
    250,
    Math.min(quarterTurn ? 340 : 560, (quarterTurn ? width : height) - 64),
  );
  const widePhone = !isIPad && phoneCardWidth >= 440;
  const compactPhone = !isIPad && phoneCardHeight < 310;
  const ipadCardDim = Math.min(
    Math.max(340, Math.min(width, height) - 80),
    600,
  );
  const [amount, setAmount] = useState(0);
  const [mode, setMode] = useState<DamageMode>(defaultMode);
  const [scope, setScope] = useState<'single' | GroupDamageScope>('single');
  const [drain, setDrain] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setAmount(0);
    setMode(defaultMode);
    setScope('single');
    setDrain(false);
  }, [visible, defaultMode, source?.participantKey, target?.participantKey]);

  if (!source || !target) return null;

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlayRoot}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[
        styles.damageCard,
        isIPad && styles.damageCardIPad,
        isIPad ? { width: ipadCardDim, height: ipadCardDim } : { width: phoneCardWidth, height: phoneCardHeight },
        { transform: [{ rotate: `${sourceRotation}deg` }] },
      ]}>
        {isIPad ? (
          <DeckImage
            uri={target.commanderImage}
            alt={target.commander}
            style={styles.stageImage}
            containerStyle={styles.stageImageWrap}
          />
        ) : null}
        <View style={styles.stageShade} pointerEvents="none" />
        <View style={[styles.damageCardContent, compactPhone && styles.damageCardContentCompact, isIPad && styles.damageCardContentIPad]}>
          <View style={[styles.compactHeader, compactPhone && styles.compactHeaderPhone, isIPad && styles.compactHeaderIPad]}>
            <Ionicons name="flash-outline" size={isIPad ? 26 : 20} color={colors.primaryLight} />
            <View style={styles.headerCopy}>
              <Text style={[styles.headerTitle, isIPad && styles.headerTitleIPad]}>{labels.title}</Text>
              <Text style={[styles.sourceTarget, isIPad && styles.sourceTargetIPad]} numberOfLines={1}>
                {source.displayName} → {target.displayName}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeButton, compactPhone && styles.closeButtonCompact, isIPad && styles.closeButtonIPad]}
              accessibilityRole="button"
              accessibilityLabel={labels.cancel}
            >
              <Ionicons name="close" size={isIPad ? 26 : 20} color={colors.muted} />
            </Pressable>
          </View>

          <View style={[styles.editorBody, widePhone && styles.editorBodyWide]}>
          <View style={[
            styles.amountStage,
            compactPhone && styles.amountStageCompact,
            widePhone && styles.amountStageWide,
            isIPad && styles.amountStageIPad,
          ]}>
          <View style={[styles.stepperRow, widePhone && styles.stepperRowWide, isIPad && styles.stepperRowIPad]}>
            <HoldPressable
              style={[styles.stepButton, compactPhone && styles.stepButtonCompact, isIPad && styles.stepButtonIPad]}
              hitSlop={18}
              onShort={() => setAmount((value) => Math.max(0, value - 1))}
              onLong={() => setAmount((value) => Math.max(0, value - 10))}
              accessibilityRole="button"
              accessibilityLabel={`${labels.amount} -`}
            >
              <Ionicons name="remove" size={isIPad ? 40 : 30} color={colors.foreground} />
            </HoldPressable>
            <View style={styles.amountCopy}>
              <Text style={[styles.amountValue, compactPhone && styles.amountValueCompact, isIPad && styles.amountValueIPad]}>{amount}</Text>
              <Text style={[styles.amountContext, isIPad && styles.amountContextIPad]} numberOfLines={2}>
                {mode === 'life' ? labels.lifeDamage : mode === 'commander' ? labels.commanderDamage : labels.infectDamage}
                {' · '}
                {scope === 'opponents' ? labels.eachOpponent : scope === 'all_players' ? labels.everyone : target.displayName}
              </Text>
            </View>
            <HoldPressable
              style={[styles.stepButton, compactPhone && styles.stepButtonCompact, isIPad && styles.stepButtonIPad]}
              hitSlop={18}
              onShort={() => setAmount((value) => Math.min(99, value + 1))}
              onLong={() => setAmount((value) => Math.min(99, value + 10))}
              accessibilityRole="button"
              accessibilityLabel={`${labels.amount} +`}
            >
              <Ionicons name="add" size={isIPad ? 40 : 30} color={colors.foreground} />
            </HoldPressable>
          </View>
          </View>

          <ScrollView style={{ flexShrink: 1, flexGrow: widePhone ? 1 : 0 }}
            contentContainerStyle={[styles.optionsColumn, widePhone && styles.optionsColumnWide]}>
            <ChoiceMenu label={labels.title} value={mode}
              options={[
                { value: 'life' as const, label: labels.lifeDamage },
                { value: 'commander' as const, label: labels.commanderDamage },
                { value: 'infect' as const, label: labels.infectDamage },
              ].filter(option => commanderMode || option.value !== 'commander')}
              onChange={value => {
                setMode(value);
                if (value === 'commander') setScope('single');
              }} />
            {mode !== 'commander' && <ChoiceMenu label={target.displayName} value={scope}
              options={[
                { value: 'single', label: labels.thisPlayer },
                { value: 'opponents', label: labels.eachOpponent },
                { value: 'all_players', label: labels.everyone },
              ] as const}
              onChange={value => {
                setScope(value);
                if (value === 'all_players') setDrain(false);
              }} />}

          <Pressable
              style={[styles.drainToggle, compactPhone && styles.drainToggleCompact, drain && styles.drainToggleActive]}
              onPress={() => {
                setDrain((current) => {
                  const next = !current;
                  if (next && scope === 'all_players') setScope('opponents');
                  return next;
                });
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: drain }}
              accessibilityLabel={mode === 'commander' ? labels.lifelink : labels.drain}
            >
              <Ionicons name="water-outline" size={17} color={drain ? '#f5d0fe' : colors.muted} />
              <View style={styles.drainCopy}>
                <Text style={[styles.drainLabel, drain && styles.drainLabelActive]}>{mode === 'commander' ? labels.lifelink : labels.drain}</Text>
                {!compactPhone ? <Text style={styles.drainHint} numberOfLines={1}>{mode === 'commander' ? labels.lifelinkHint : labels.drainHint}</Text> : null}
              </View>
              <Ionicons name={drain ? 'flash' : 'flash-outline'} size={19} color={drain ? '#f5d0fe' : colors.muted} />
            </Pressable>
          </ScrollView>
          </View>

          <View style={[styles.footerRow, compactPhone && styles.footerRowCompact, isIPad && styles.footerRowIPad]}>
            <Button label={labels.cancel} variant="outline" size={compactPhone ? 'sm' : 'default'} onPress={onClose} style={styles.footerButton} />
            <Button
              label={labels.apply}
              size={compactPhone ? 'sm' : 'default'}
              onPress={() => onConfirm({ amount, mode, scope, drain })}
              disabled={amount === 0}
              style={styles.footerButton}
            />
          </View>
        </View>
      </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.modalOverlay,
  },
  damageCard: {
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.38)',
    backgroundColor: colors.background,
  },
  damageCardContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    gap: 6,
    padding: spacing.sm,
    zIndex: 2,
    elevation: 2,
  },
  damageCardIPad: {
    maxWidth: 600,
    maxHeight: 600,
  },
  damageCardContentIPad: {
    gap: 10,
    padding: spacing.md,
  },
  damageCardContentCompact: {
    gap: 2,
    padding: 4,
  },
  compactHeader: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  compactHeaderIPad: {
    minHeight: 52,
  },
  compactHeaderPhone: {
    minHeight: 28,
  },
  editorBody: {
    flex: 1,
    gap: 6,
    minHeight: 0,
  },
  editorBodyWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    color: colors.foreground,
    fontSize: 15,
    fontWeight: '900',
  },
  headerTitleIPad: {
    fontSize: 21,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  closeButtonIPad: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  closeButtonCompact: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  amountStage: {
    width: '100%',
    flex: 1,
    minHeight: 92,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.38)',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  amountStageIPad: {
    minHeight: 150,
  },
  amountStageCompact: {
    flex: 0,
    height: 64,
    minHeight: 64,
  },
  amountStageWide: {
    flex: 1,
    width: '46%',
    height: '100%',
    minHeight: 0,
  },
  sourceTarget: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  sourceTargetIPad: {
    fontSize: 13,
  },
  stageImageWrap: { ...StyleSheet.absoluteFill, zIndex: 0 },
  stageImage: { width: '100%', height: '100%' },
  stageShade: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    backgroundColor: 'rgba(24,4,12,0.76)',
  },
  stepperRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  stepperRowIPad: {
    paddingHorizontal: spacing.lg,
  },
  stepperRowWide: {
    paddingHorizontal: spacing.md,
  },
  stepButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  stepButtonIPad: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  stepButtonCompact: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  amountCopy: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  amountValue: {
    textAlign: 'center',
    color: colors.foreground,
    fontSize: 58,
    lineHeight: 62,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  amountValueIPad: {
    fontSize: 88,
    lineHeight: 94,
  },
  amountValueCompact: {
    fontSize: 40,
    lineHeight: 42,
  },
  amountContext: {
    color: colors.foreground,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountContextIPad: {
    fontSize: 13,
    lineHeight: 17,
  },
  optionsColumn: {
    gap: 4,
  },
  optionsColumnWide: { gap: 5 },
  footerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 42,
  },
  footerRowIPad: {
    minHeight: 54,
  },
  footerRowCompact: {
    minHeight: 36,
  },
  drainToggle: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardInset,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  drainToggleCompact: {
    minHeight: 28,
    paddingVertical: 2,
  },
  drainToggleActive: {
    borderColor: '#e879f9',
    backgroundColor: 'rgba(192,38,211,0.22)',
  },
  drainCopy: {
    flex: 1,
    minWidth: 0,
  },
  drainLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  drainLabelActive: {
    color: colors.foreground,
  },
  drainHint: {
    color: colors.muted,
    fontSize: 9,
  },
  footerButton: {
    flex: 1,
  },
});
