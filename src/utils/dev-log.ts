// Logging dev-only para seguir el flujo MVVM (init → view → viewmodel → state →
// store → persist). Un método por canal; prefija el mensaje con [<canal>].
//
// Coste cero en producción: en release Babel pliega `__DEV__` a `false`, el ternario
// colapsa y `devLog` queda como `undefined`, así que la fábrica y los `console.log`
// se eliminan del bundle (dead code elimination). En los call sites se usa siempre
// `devLog?.canal(...)`: al ser `undefined`, el optional chaining hace short-circuit y
// no se llama ni se evalúan los argumentos. TS tipa `devLog` como `Logger | undefined`,
// así que obliga a usar `?.` y garantiza el short-circuit.
type Channel = 'init' | 'view' | 'viewmodel' | 'state' | 'store' | 'persist' | 'net';

function createDevLog() {
  const channel =
    (name: Channel) =>
    (msg: string, ...args: unknown[]): void => {
      console.log(`[${name}] ` + msg, ...args);
    };
  return {
    init: channel('init'),
    view: channel('view'),
    viewmodel: channel('viewmodel'),
    state: channel('state'),
    store: channel('store'),
    persist: channel('persist'),
    net: channel('net'),
  };
}

export const devLog = __DEV__ ? createDevLog() : undefined;
