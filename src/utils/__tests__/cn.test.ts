import { cn } from '@/utils/cn';

// Capa: util puro. Test más barato posible — solo Jest, sin entorno RN.
describe('cn', () => {
  it('une clases simples', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('resuelve conflictos de Tailwind (gana la última)', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-on-surface', 'text-primary')).toBe('text-primary');
  });

  it('ignora valores falsy', () => {
    expect(cn('text-sm', false, null, undefined, '', 'font-bold')).toBe('text-sm font-bold');
  });

  it('aplica clases condicionales', () => {
    const active = true;
    const disabled = false;
    expect(cn('rounded-2xl', active && 'bg-primary', disabled && 'opacity-50')).toBe(
      'rounded-2xl bg-primary',
    );
  });
});
