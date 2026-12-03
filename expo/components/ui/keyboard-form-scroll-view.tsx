import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Keyboard, ScrollView, type ScrollViewProps } from 'react-native';
import { spacing } from '@/constants/theme';

export type KeyboardFormScrollViewRef = { assureFocusedInputVisible: () => void };

/** The enclosing modal owns IME space; this scroll only reveals its focused field. */
export const KeyboardFormScrollView = forwardRef<KeyboardFormScrollViewRef, ScrollViewProps & { bottomOffset?: number }>(function KeyboardFormScrollView(
  { onFocus, onBlur, onLayout, bottomOffset = spacing.lg, ...props }, ref,
) {
  const scroll = useRef<ScrollView>(null);
  const focused = useRef<number | null>(null);
  const frame = useRef<number | null>(null);
  const reveal = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      if (focused.current !== null && Keyboard.isVisible()) {
        scroll.current?.scrollResponderScrollNativeHandleToKeyboard(focused.current, bottomOffset, true);
      }
    });
  }, [bottomOffset]);
  useImperativeHandle(ref, () => ({ assureFocusedInputVisible: reveal }), [reveal]);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', reveal);
    return () => { subscription.remove(); if (frame.current !== null) cancelAnimationFrame(frame.current); };
  }, [reveal]);
  return <ScrollView {...props} ref={scroll}
    onFocus={event => { focused.current = event.nativeEvent.target; onFocus?.(event); reveal(); }}
    onBlur={event => { if (focused.current === event.nativeEvent.target) focused.current = null; onBlur?.(event); }}
    onLayout={event => { onLayout?.(event); reveal(); }}
  />;
});
