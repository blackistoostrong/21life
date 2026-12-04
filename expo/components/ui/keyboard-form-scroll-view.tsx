import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { Keyboard, ScrollView, TextInput, type ScrollViewProps } from 'react-native';
import { spacing } from '@/constants/theme';

export type KeyboardFormScrollViewRef = { assureFocusedInputVisible: () => void };

/** The enclosing modal owns IME space; this scroll only reveals its focused field. */
export const KeyboardFormScrollView = forwardRef<KeyboardFormScrollViewRef, ScrollViewProps & { bottomOffset?: number }>(function KeyboardFormScrollView(
  { onFocus, onBlur, onLayout, onScroll, onContentSizeChange, bottomOffset = spacing.lg, ...props }, ref,
) {
  const scroll = useRef<ScrollView>(null);
  const focused = useRef<ReturnType<typeof TextInput.State.currentlyFocusedInput>>(null);
  const offset = useRef(0);
  const frame = useRef<number | null>(null);
  const reveal = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const input = focused.current;
      const viewport = scroll.current;
      if (!input || !viewport || !Keyboard.isVisible()) return;
      // Both measurements use window coordinates. RN's scroll responder mixes
      // content-relative input coordinates with the window's keyboard position,
      // which misses fields in a positioned modal or behind a fixed footer.
      input.measureInWindow((_x, y, _width, height) => {
        viewport.getNativeScrollRef()?.measureInWindow((_sx, top, _sw, viewportHeight) => {
          if (focused.current !== input || scroll.current !== viewport || TextInput.State.currentlyFocusedInput() !== input) return;
          const bottom = Math.min(top + viewportHeight, Keyboard.metrics()?.screenY ?? Infinity) - bottomOffset;
          const delta = y + height > bottom ? y + height - bottom : y < top + spacing.sm ? y - top - spacing.sm : 0;
          if (delta) viewport.scrollTo({ y: Math.max(0, offset.current + delta), animated: false });
        });
      });
    });
  }, [bottomOffset]);
  useImperativeHandle(ref, () => ({ assureFocusedInputVisible: reveal }), [reveal]);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', reveal);
    return () => { subscription.remove(); if (frame.current !== null) cancelAnimationFrame(frame.current); };
  }, [reveal]);
  return <ScrollView {...props} ref={scroll}
    onFocus={event => { focused.current = TextInput.State.currentlyFocusedInput(); onFocus?.(event); reveal(); }}
    onBlur={event => { focused.current = null; onBlur?.(event); }}
    onLayout={event => { onLayout?.(event); reveal(); }}
    onContentSizeChange={(width, height) => { onContentSizeChange?.(width, height); reveal(); }}
    scrollEventThrottle={16}
    onScroll={event => { offset.current = event.nativeEvent.contentOffset.y; onScroll?.(event); }}
  />;
});
