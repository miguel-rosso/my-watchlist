import { fireEvent, render } from '@testing-library/react-native';

import { Segmented } from '@/components/ui/segmented';

// useThemeColors lee CSS vars del global.css vía Uniwind, que no se procesan bajo Jest.
// Los componentes que consumen el tema lo mockean (no testeamos color, sí comportamiento).
// babel-jest hoistea jest.mock por encima de los imports.
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));

// Capa: componente. render + fireEvent, consultando por TEXTO (no por estilos:
// Uniwind no produce estilos bajo Jest).
describe('Segmented', () => {
  it('renderiza las opciones y notifica el cambio al pulsar', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <Segmented
        options={[
          { key: 'a', label: 'Alpha' },
          { key: 'b', label: 'Beta' },
        ]}
        value="a"
        onChange={onChange}
      />,
    );
    expect(getByText('Alpha')).toBeTruthy();
    fireEvent.press(getByText('Beta'));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});
