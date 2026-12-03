import { describe, expect, it, vi } from 'vitest';

vi.mock('react', async original => ({
  ...await original<typeof import('react')>(),
  useRef: (current: unknown) => ({ current }),
}));
vi.mock('react-native', () => ({ Pressable: 'Pressable' }));
vi.mock('@/lib/haptics', () => ({ hapticLight: vi.fn() }));
import { HoldPressable } from '@/components/ui/hold-pressable';
type TouchEvent = Parameters<NonNullable<Parameters<typeof HoldPressable>[0]['onPressIn']>>[0];
type Handlers = Pick<Parameters<typeof HoldPressable>[0], 'onPressIn' | 'onTouchStart'> & {
  onPress: (event: TouchEvent) => void;
  onLongPress: (event: TouchEvent) => void;
};

describe('counter touch sequences', () => {
  function button() {
    const short = vi.fn(); const long = vi.fn(); const pressIn = vi.fn();
    const element = HoldPressable({ onShort: short, onLong: long, onTouchStart: pressIn });
    return { short, long, pressIn, props: element.props as Handlers };
  }
  const event = {} as Parameters<NonNullable<ReturnType<typeof button>['props']['onPress']>>[0];

  it('applies one short adjustment per tap', () => {
    const b = button();
    for (let index = 0; index < 3; index += 1) { b.props.onTouchStart?.(event); b.props.onPressIn?.(event); b.props.onPress?.(event); }
    expect(b.short).toHaveBeenCalledTimes(3);
    expect(b.long).not.toHaveBeenCalled();
    expect(b.pressIn).toHaveBeenCalledTimes(3);
  });
  it('does not add a short adjustment when releasing a long press', () => {
    const b = button();
    b.props.onTouchStart?.(event); b.props.onPressIn?.(event); b.props.onLongPress?.(event); b.props.onPress?.(event);
    expect(b.long).toHaveBeenCalledTimes(1); expect(b.short).not.toHaveBeenCalled();
  });
  it('accepts the next tap after a long press is cancelled outside the target', () => {
    const b = button();
    b.props.onTouchStart?.(event); b.props.onPressIn?.(event); b.props.onLongPress?.(event);
    // Native cancellation sends no onPress. A new touch must start a fresh sequence.
    b.props.onTouchStart?.(event); b.props.onPressIn?.(event); b.props.onPress?.(event);
    expect(b.long).toHaveBeenCalledTimes(1); expect(b.short).toHaveBeenCalledTimes(1);
  });
  it('does not count a re-entry during the same long press as a new tap', () => {
    const b = button();
    b.props.onTouchStart?.(event); b.props.onPressIn?.(event); b.props.onLongPress?.(event);
    b.props.onPressIn?.(event); b.props.onPress?.(event);
    expect(b.long).toHaveBeenCalledTimes(1); expect(b.short).not.toHaveBeenCalled();
  });
});
