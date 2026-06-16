// Valida package-lock.json ANTES de `npm ci`. Atrapa, de forma estructural (sin umbrales
// mágicos), los modos de fallo que hacen romper el CI:
//   1) Lock "platform-specific": npm (bug #4828/#8320) poda del lock los binarios nativos
//      de otras plataformas cuando se regenera con node_modules presente. `npm ci` los
//      exige TODOS → EUSAGE "Missing ... from lock file" en el runner Linux. OJO: esto NO
//      lo detecta `npm ci --dry-run` en macOS (falso verde); por eso se parsea el lock.
//   2) Familia react desalineada: si se quita el override de react-dom o se relaja el pin
//      de react-test-renderer, flotan a una versión != react → ERESOLVE en `npm ci`.
//   3) Lock corrupto por merge/cherry-pick: marcadores de conflicto o JSON inválido.
// Arreglo en todos los casos: `npm run relock` y commitear el lock regenerado.
import { readFileSync } from 'node:fs';

const fail = (m) => {
  // `::error::` lo resalta GitHub Actions; en local se lee igual.
  console.error(`::error::${m}\n   → Corré "npm run relock" y commiteá el package-lock.json regenerado.`);
  process.exit(1);
};

let raw;
try {
  raw = readFileSync('package-lock.json', 'utf8');
} catch {
  fail('No existe package-lock.json en la raíz del repo.');
}

if (/^(<{7}|={7}|>{7})/m.test(raw)) fail('package-lock.json tiene marcadores de conflicto de merge sin resolver.');

let lock;
try {
  lock = JSON.parse(raw);
} catch (e) {
  fail(`package-lock.json no es JSON válido: ${e.message}`);
}

const pkgs = lock.packages || {};

// (1) Completitud cross-platform. Recorre cada paquete del lock y, por cada
// optionalDependency cuyo nombre sea un binario por-plataforma, exige que su nodo exista
// en `packages`. Cubre @tailwindcss/oxide, lightningcss, @oxc-parser, @msgpackr-extract,
// fsevents, etc. sin hardcodear nombres ni cantidades.
const platformRe = /(?:^|[-/])(?:darwin|linux|win32|android|freebsd|openharmony)\b|(?:arm64|x64|ia32|arm|riscv64|ppc64|s390x)\b|(?:musl|gnu|gnueabihf|glibc|msvc|wasm32)\b|(?:^|\/)fsevents$/;
const missing = [];
for (const [name, node] of Object.entries(pkgs)) {
  const opt = node?.optionalDependencies;
  if (!opt) continue;
  for (const dep of Object.keys(opt)) {
    if (!platformRe.test(dep)) continue;
    if (!pkgs[`node_modules/${dep}`]) missing.push(`${dep} (declarado por ${name || 'root'})`);
  }
}
if (missing.length) {
  fail(`package-lock.json está podado (platform-specific): faltan ${missing.length} binario(s) nativo(s):\n   - ` + missing.slice(0, 12).join('\n   - ') + (missing.length > 12 ? `\n   - …(+${missing.length - 12} más)` : ''));
}

// (2) Familia react alineada con el pin. react-dom y react-test-renderer deben igualar
// exactamente la versión de react resuelta en el lock.
const reactV = pkgs['node_modules/react']?.version;
if (reactV) {
  for (const name of ['react-dom', 'react-test-renderer']) {
    const v = pkgs[`node_modules/${name}`]?.version;
    if (v && v !== reactV) fail(`${name}@${v} != react@${reactV} en el lock (revisá overrides.react-dom y el pin exacto de react-test-renderer).`);
  }
}

console.log('✓ lock OK: binarios de plataforma completos, familia react alineada, JSON válido.');
