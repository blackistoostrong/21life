import {useCallback,useRef,useState} from 'react';
import {useSharedValue} from 'react-native-reanimated';
import {hapticLight,hapticSuccess} from '@/lib/haptics';
import type {ParticipantKey} from '@/lib/participant-keys';
import {findPodAtPoint,type PodBounds} from '@/lib/live-game-table-layout';
import {SYSTEM_GESTURE_GUARD, type useTableLayout} from './use-table-layout';
type PendingTransfer = {
  sourceKey: ParticipantKey;
  targetKey: ParticipantKey;
};

export function useTableDrag({seatAssignments,insets}: ReturnType<typeof useTableLayout>) {
  const [dragSource, setDragSource] = useState<ParticipantKey | null>(null);
  const [dragHoverKey, setDragHoverKey] = useState<ParticipantKey | null>(null);
  const [pendingTransfer, setPendingTransfer] = useState<PendingTransfer | null>(null);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragSourceX = useSharedValue(0);
  const dragSourceY = useSharedValue(0);
  const dragSourceRef = useRef<ParticipantKey | null>(null);
  const dragHoverRef = useRef<ParticipantKey | null>(null);
  const podBoundsRef = useRef<Record<string, PodBounds>>({});
  // Pod bounds are computed from seat layouts + safe area insets instead of
  // measureInWindow because rotated views (±90°) return wrong coordinates on iOS.
  // The gridHost has margins of max(insets, SYSTEM_GESTURE_GUARD), so its
  // screen origin is deterministic from those values.
  const syncPodBoundsFromLayout = useCallback(() => {
    const originX = Math.max(insets.left, SYSTEM_GESTURE_GUARD);
    const originY = Math.max(insets.top, SYSTEM_GESTURE_GUARD);
    podBoundsRef.current = {};
    seatAssignments.forEach(({ player, layout }) => {
      podBoundsRef.current[player.participantKey] = {
        x: originX + layout.left,
        y: originY + layout.top,
        width: layout.width,
        height: layout.height,
      };
    });
  }, [seatAssignments, insets]);

  const resolveDropTarget = useCallback((x: number, y: number, sourceKey: ParticipantKey) => {
    return findPodAtPoint(podBoundsRef.current, x, y, sourceKey);
  }, []);

  const openDamageSheet = useCallback((sourceKey: ParticipantKey, targetKey: ParticipantKey) => {
    if (sourceKey === targetKey) return;
    setPendingTransfer({ sourceKey, targetKey });
    void hapticSuccess();
  }, []);

  const handleDragStart = useCallback((key: ParticipantKey, x: number, y: number) => {
    syncPodBoundsFromLayout();
    dragSourceRef.current = key;
    dragHoverRef.current = null;
    setDragSource(key);
    setDragHoverKey(null);
    dragX.set(x);
    dragY.set(y);
    dragSourceX.set(x);
    dragSourceY.set(y);
    void hapticLight();
  }, [dragSourceX, dragSourceY, dragX, dragY, syncPodBoundsFromLayout]);

  const handleDragMove = useCallback((x: number, y: number) => {
    dragX.set(x);
    dragY.set(y);
    const sourceKey = dragSourceRef.current;
    if (!sourceKey) return;
    const hover = resolveDropTarget(x, y, sourceKey) as ParticipantKey | null;
    if (hover === dragHoverRef.current) return;
    dragHoverRef.current = hover;
    setDragHoverKey(hover);
    if (hover) void hapticLight();
  }, [dragX, dragY, resolveDropTarget]);

  const handleDragEnd = useCallback((x: number, y: number) => {
    const sourceKey = dragSourceRef.current;
    dragSourceRef.current = null;
    dragHoverRef.current = null;
    setDragSource(null);
    setDragHoverKey(null);
    if (!sourceKey) return;
    const targetKey = resolveDropTarget(x, y, sourceKey);
    if (targetKey) {
      openDamageSheet(sourceKey, targetKey as ParticipantKey);
    }
  }, [openDamageSheet, resolveDropTarget]);

  const handleDragCancel = useCallback(() => {
    dragSourceRef.current = null;
    dragHoverRef.current = null;
    setDragSource(null);
    setDragHoverKey(null);
  }, []);

  return {dragSource,dragHoverKey,pendingTransfer,setPendingTransfer,dragX,dragY,dragSourceX,dragSourceY,openDamageSheet,handleDragStart,handleDragMove,handleDragEnd,handleDragCancel};
}
