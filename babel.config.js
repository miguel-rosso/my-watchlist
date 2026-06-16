// El flag `enableCustomTypeDefinitionForReanimated` hace que el React Compiler
// reconozca `useSharedValue().value` como mutable. Sin él, el compiler trata ese
// `.value` como estado inmutable y hace bail-out de memoización en TODO componente
// con animaciones imperativas (hoy `button.tsx` vía `press-scale.ts`). El resto de
// la config (worklets de Reanimated, expo-router, React Compiler) la inyecta el
// propio preset según `app.json` (`experiments.reactCompiler`).
//
// `babel-preset-expo` se resuelve con el path del paquete `expo` como contexto por
// robustez (funciona aunque deje de estar hoisted en el root).
const presetExpo = require.resolve('babel-preset-expo', {
  paths: [require.resolve('expo/package.json')],
});

// Plugin local: en producción borra por completo las llamadas a `devLog`
// (`devLog?.x(...)` y `devLog.x(...)`), incluidos sus argumentos, para que NO quede
// rastro del logging interno (mensajes ni nombres de canal) en el bundle del APK.
// Complementa al guard `__DEV__` del util: el guard ya hace short-circuit en runtime
// (coste cero), pero esto además elimina el texto del call site del binario.
// Limitación: solo reconoce el identificador `devLog` directo; un alias
// (`const d = devLog; d?.x()`) no se detecta — usar siempre `devLog?.x(...)`.
function stripDevLogCalls({ types: t }) {
  const isDevLogCall = (node) => {
    const callee = node.callee;
    return (
      callee &&
      (callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') &&
      callee.object &&
      callee.object.type === 'Identifier' &&
      callee.object.name === 'devLog'
    );
  };
  const handle = (path) => {
    if (!isDevLogCall(path.node)) return;
    if (path.parentPath.isExpressionStatement()) {
      path.parentPath.remove(); // statement suelto → fuera con args incluidos
    } else {
      path.replaceWith(t.unaryExpression('void', t.numericLiteral(0))); // expresión → void 0
    }
  };
  return {
    name: 'strip-devlog-calls',
    visitor: { CallExpression: handle, OptionalCallExpression: handle },
  };
}

module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        presetExpo,
        {
          'react-compiler': {
            environment: {
              enableCustomTypeDefinitionForReanimated: true,
            },
          },
        },
      ],
    ],
    // Transforms SOLO en builds de producción. Van en `env.production`
    // (envName = BABEL_ENV/NODE_ENV), así Jest (env "test") y dev no se ven
    // afectados. `api.cache(true)` es seguro: se devuelven todas las variantes y
    // Babel elige la de `production` por archivo.
    //  - transform-remove-console: red de seguridad para `console.*` sueltos que no
    //    pasen por `devLog` (excluye error/warn para no romper crash reporting).
    //  - strip-devlog-calls: borra del bundle las llamadas a `devLog` y sus args.
    env: {
      production: {
        plugins: [
          ['transform-remove-console', { exclude: ['error', 'warn'] }],
          stripDevLogCalls,
        ],
      },
    },
  };
};
