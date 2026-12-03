import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const effects = vi.hoisted(() => ({ cleanup: undefined as (() => void) | undefined }));
vi.mock('react', async original => ({
  ...await original<typeof import('react')>(),
  useRef: (current: unknown) => ({ current }),
  useEffect: (effect: () => (() => void)) => { effects.cleanup = effect(); },
}));
vi.mock('@/components/ui/button', () => ({ Button: 'button' }));
import { HoldActionButton } from '@/components/ui/hold-action-button';

describe('counter pointer lifetime', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', globalThis); });
  afterEach(() => { effects.cleanup?.(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  function button() {
    const short = vi.fn(); const long = vi.fn();
    const element = HoldActionButton({ children: '−', onShort: short, onLong: long });
    return { short, long, props: element.props as ComponentProps<'button'> };
  }
  const event = { button: 0, isPrimary: true, stopPropagation: vi.fn() } as unknown as Parameters<NonNullable<ComponentProps<'button'>['onPointerDown']>>[0];

  it('cancels a pending long adjustment on unmount', () => {
    const b = button(); b.props.onPointerDown?.(event); effects.cleanup?.();
    vi.advanceTimersByTime(600);
    expect(b.long).not.toHaveBeenCalled(); expect(b.short).not.toHaveBeenCalled();
  });
  it('ignores a secondary pointer or a nonprimary mouse button', () => {
    const b = button();
    b.props.onPointerDown?.({ ...event, button: 2 });
    b.props.onPointerDown?.({ ...event, isPrimary: false });
    vi.advanceTimersByTime(600); expect(b.long).not.toHaveBeenCalled();
  });
  it('cancels the timer on pointer cancellation', () => {
    const b = button(); b.props.onPointerDown?.(event); b.props.onPointerCancel?.(event);
    vi.advanceTimersByTime(600); expect(b.long).not.toHaveBeenCalled();
  });
});
