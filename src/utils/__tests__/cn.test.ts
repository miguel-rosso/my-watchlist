import { cn } from '@/utils/cn';

// Layer: pure util. Cheapest possible test — Jest only, no RN environment.
describe('cn', () => {
  it('joins simple classes', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('resolves Tailwind conflicts (last one wins)', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-on-surface', 'text-primary')).toBe('text-primary');
  });

  it('ignores falsy values', () => {
    expect(cn('text-sm', false, null, undefined, '', 'font-bold')).toBe('text-sm font-bold');
  });

  it('applies conditional classes', () => {
    const active = true;
    const disabled = false;
    expect(cn('rounded-2xl', active && 'bg-primary', disabled && 'opacity-50')).toBe(
      'rounded-2xl bg-primary',
    );
  });
});
