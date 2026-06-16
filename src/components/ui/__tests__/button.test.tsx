import { Button } from '@/components/ui/button';
import { softHaptic } from '@/utils/haptics';
import { fireEvent, render, screen } from '@testing-library/react-native';

// Capa: componente. Se consulta por TEXTO/ROL, nunca por estilo: en Jest el
// `className` de Uniwind no se transforma a estilos (lo hace Metro, no Babel).
//
// Mockeamos los haptics: aquí solo importa CUÁNDO los dispara el botón, no el
// efecto nativo. Además evita depender del módulo nativo de expo-haptics.
jest.mock('@/utils/haptics', () => ({
  softHaptic: jest.fn(),
  selectHaptic: jest.fn(),
  stepHaptic: jest.fn(),
  successHaptic: jest.fn(),
  warnHaptic: jest.fn(),
}));

describe('Button', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renderiza el texto de los children', () => {
    render(<Button variant="primary">Guardar</Button>);
    expect(screen.getByText('Guardar')).toBeOnTheScreen();
  });

  it('llama onPress al pulsar', () => {
    const onPress = jest.fn();
    render(
      <Button variant="primary" onPress={onPress}>
        Guardar
      </Button>,
    );
    fireEvent.press(screen.getByText('Guardar'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('dispara haptic en variant primary', () => {
    render(<Button variant="primary">Guardar</Button>);
    fireEvent.press(screen.getByText('Guardar'));
    expect(softHaptic).toHaveBeenCalledTimes(1);
  });

  it('NO dispara haptic en variant secondary', () => {
    render(<Button variant="secondary">Cancelar</Button>);
    fireEvent.press(screen.getByText('Cancelar'));
    expect(softHaptic).not.toHaveBeenCalled();
  });

  it('noHaptic suprime el haptic aunque sea primary', () => {
    render(
      <Button variant="primary" noHaptic>
        Ir
      </Button>,
    );
    fireEvent.press(screen.getByText('Ir'));
    expect(softHaptic).not.toHaveBeenCalled();
  });

  it('disabled no ejecuta la acción del botón', () => {
    render(<Button variant="primary" disabled>Guardar</Button>);
    fireEvent.press(screen.getByText('Guardar'));
    // OJO (gotcha RNTL): NO se puede afirmar aquí sobre el `onPress` prop.
    // `fireEvent.press` sube por el árbol y, al estar disabled el Pressable
    // (onPress=undefined), encuentra el `onPress` en el COMPONENTE COMPUESTO
    // Button y lo llama igual, bypasseando la lógica interna de disabled.
    // El discriminador real del estado disabled es el efecto interno: el haptic
    // NO se dispara porque `handle` (quien decide onPress + haptic) no se cablea
    // al Pressable cuando disabled.
    expect(softHaptic).not.toHaveBeenCalled();
  });
});
