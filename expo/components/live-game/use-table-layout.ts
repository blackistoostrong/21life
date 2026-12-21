import {useCallback,useMemo,useState} from 'react';
import {type LayoutChangeEvent, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {LiveGamePlayer} from '@/lib/live-game';
import {
  getCenterToolbarBand,
  getLandscapeSeatRotation,
  getSeatRotation,
  getSquareTableLayouts,
  getViewportTableOrientation,
  mapPlayersToSeats,
  usesCenterToolbar,
  shouldExpandLiveToolbar,
  type TableLayoutVariant,
} from '@/lib/live-game-table-layout';

export const SYSTEM_GESTURE_GUARD = 10;
export function useTableLayout(players:LiveGamePlayer[], layoutVariant:TableLayoutVariant, toolCount:number) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [arenaSize, setArenaSize] = useState({ width: 0, height: 0 });
  const playerCount = players.length;
  const arenaWidth = arenaSize.width || screenWidth;
  const arenaHeight = arenaSize.height || 480;
  const tableOrientation = getViewportTableOrientation(arenaWidth, arenaHeight);
  const hasCenterToolbar = usesCenterToolbar(playerCount);
  const toolbarHeight = hasCenterToolbar
    ? 0
    : 64 + Math.max(insets.bottom, 8);
  const layoutHeight = Math.max(0, arenaHeight - toolbarHeight);
  const seatLayouts = useMemo(
    () => getSquareTableLayouts(
      playerCount,
      arenaWidth,
      layoutHeight,
      layoutVariant,
      tableOrientation,
    ),
    [layoutHeight, arenaWidth, playerCount, layoutVariant, tableOrientation],
  );

  const centerToolbarBand = useMemo(
    () => hasCenterToolbar
      ? getCenterToolbarBand(playerCount, arenaWidth, layoutHeight, layoutVariant, tableOrientation)
      : null,
    [arenaWidth, hasCenterToolbar, layoutHeight, layoutVariant, playerCount, tableOrientation],
  );
  const isVerticalCenterToolbar = centerToolbarBand?.axis === 'vertical';
  const centerToolbarMainSize = isVerticalCenterToolbar
    ? centerToolbarBand?.height ?? 0
    : centerToolbarBand?.width ?? 0;
  const expandedToolbar = Boolean(centerToolbarBand && shouldExpandLiveToolbar(screenWidth, screenHeight, centerToolbarMainSize, toolCount));
  const toolbarButtonSize = centerToolbarBand
    ? Math.max(30, Math.min(56, (centerToolbarMainSize - 94) / 7))
    : 44;
  const toolbarButtonStyle = {
    width: 48,
    height: 48,
    borderRadius: toolbarButtonSize / 2,
  };

  const seatAssignments = useMemo(
    () => mapPlayersToSeats(players, seatLayouts, null),
    [players, seatLayouts],
  );
  const seatRotations = useMemo(
    () => new Map(seatAssignments.map(({ player, layout }) => [
      player.participantKey,
      tableOrientation === 'landscape'
        ? getLandscapeSeatRotation(layout, arenaWidth)
        : getSeatRotation(layout.role, playerCount, layoutVariant),
    ])),
    [arenaWidth, layoutVariant, playerCount, seatAssignments, tableOrientation],
  );

  const playersByKey = useMemo(
    () => new Map(players.map((player) => [player.participantKey, player])),
    [players],
  );

  const handleArenaLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setArenaSize((current) => (
      current.width === width && current.height === height ? current : { width, height }
    ));
  }, []);

  return {insets,arenaSize,playerCount,arenaWidth,tableOrientation,hasCenterToolbar,toolbarHeight,centerToolbarBand,isVerticalCenterToolbar,expandedToolbar,toolbarButtonStyle,seatAssignments,seatRotations,playersByKey,handleArenaLayout};
}
