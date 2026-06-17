import { fireEvent, render } from '@testing-library/react-native';

import { Segmented } from '@/components/ui/segmented';

// useThemeColors reads CSS vars from global.css via Uniwind, which aren't processed under Jest.
// Components that consume the theme mock it (we don't test color, only behavior).
// babel-jest hoists jest.mock above the imports.
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));

// Layer: component. render + fireEvent, querying by TEXT (not by styles:
// Uniwind produces no styles under Jest).
describe('Segmented', () => {
  it('renders the options and notifies the change on press', () => {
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
