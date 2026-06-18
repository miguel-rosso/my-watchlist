<div align="center">

# MyWatchlist

**Markets, in sharp focus.**

Una app móvil para **explorar, buscar y marcar como favoritos instrumentos financieros** (cripto, con precios reales) simulando una watchlist de trading con actualizaciones en tiempo real.

React Native · TypeScript · Zustand · arquitectura MVVM

</div>

---

> Prueba técnica de React Native. El enunciado completo (objetivo, requisitos y criterios de evaluación) está en **[`docs/assignment.md`](docs/assignment.md)**.

## 📸 Capturas

| Login | Tema claro | Watchlist |
|:---:|:---:|:---:|
| <img src="docs/screenshots/login.png" width="240"> | <img src="docs/screenshots/white-theme.png" width="240"> | <img src="docs/screenshots/watchlist-screen.png" width="240"> |
| **Búsqueda** | **Favoritos** | **Perfil** |
| <img src="docs/screenshots/search-screen.PNG" width="240"> | <img src="docs/screenshots/favorites.PNG" width="240"> | <img src="docs/screenshots/profile-screen.PNG" width="240"> |
| **Detalle · línea** | **Detalle · velas** | **Detalle · velas** |
| <img src="docs/screenshots/detail-chart.PNG" width="240"> | <img src="docs/screenshots/detail-market-chart.png" width="240"> | <img src="docs/screenshots/detail-market-chart-2.PNG" width="240"> |

---

## ✨ Funcionalidades

### Lo que pide el enunciado

- **Watchlist** — lista de instrumentos con precio, símbolo y **% de cambio coloreado** (verde sube / rojo baja), con sparkline de 7 días por fila.
- **Precios en tiempo real** — actualización automática por *polling* (ver [Cómo funcionan los datos](#-cómo-funcionan-los-datos)).
- **Ordenar** — por **% de cambio**, **precio** o **nombre**; tocar el mismo criterio alterna ascendente/descendente. Más un modo **Custom** (orden manual).
- **Búsqueda** — por nombre o símbolo, con chips de categoría (Layer 1, DeFi, Stablecoins, Meme, Exchange…) y botón **Add** para añadir a la watchlist.
- **Favoritos** — pantalla con solo los marcados; se desmarcan desde ahí con la estrella.
- **Detalle** — nombre, símbolo, precio, % de cambio, **gráfica de líneas/velas** del histórico, estrella de favorito y quitar de la watchlist.
- **Persistencia** — watchlist, favoritos, alertas y preferencias sobreviven a cerrar la app (AsyncStorage).
- **Estados de carga, error y vacíos** — *skeletons*, reintentos, "sin resultados" y avisos de reconexión.

### Extras (bonus y detalle de UX)

- 🔐 **Login biométrico** — Face ID / Touch ID (iOS) y huella / Face Unlock (Android) vía `expo-local-authentication`, con *fallback* al código del dispositivo. El login con email/contraseña es simulado (**cualquier credencial vale**).
- 🌗 **Tema claro / oscuro** — interruptor manual (por defecto oscuro), persistido y aplicado al instante a colores, navegación e iconos.
- 🌍 **Cambio de idioma** — **Español / English**, i18n propia (sin librerías), persistido.
- 👆 **Gestos**:
  - **Swipe** en la watchlist: izquierda → quitar · derecha → favorito.
  - **Arrastrar para reordenar**: en la watchlist con el pill **Custom**; en favoritos con *long-press* directo.
  - **Crosshair** en la gráfica de detalle: arrastra el dedo para leer el valor (OHLC en velas) y la fecha real de cada punto.
- 💳 **Modal al tocar el icono de la moneda** — un *tap* sobre el **icono redondo** de cualquier fila abre un **preview rápido** (precio, mini-gráfica, % de cambio y acciones: favorito, alerta, añadir/quitar y abrir detalle). Tocar el resto de la fila abre el detalle completo.
- 🔔 **Alertas de precio** — desde la campana (en el preview o en el detalle) se abre una hoja inferior; se cierra tocando fuera, con la X o deslizándola hacia abajo.
- ✨ **Detalle pulido** — alternar **línea ↔ velas**, rangos **1D / 1W / 1M / 1Y**, barras de volumen y rejilla de estadísticas (rank, market cap, volumen, máximos, ATH, supply).
- 📳 Haptics, fondos desenfocados (*blur*) y animaciones con Reanimated.

---

## 🔌 Cómo funcionan los datos

La fuente de datos es la **API pública de CoinGecko** (plan demo). La app **requiere una API key**: se lee de `EXPO_PUBLIC_COINGECKO_API_KEY` (variable de entorno, normalmente en un `.env`). **No hay datos mock de respaldo**: si falta la clave, la app falla con un error claro en vez de arrancar con datos falsos.

**Cómo conseguir la clave (gratis):** entra en **https://www.coingecko.com/en/api/pricing**, crea una cuenta y obtén una **Demo API key** (plan gratuito). Crea un fichero `.env` en la raíz del proyecto con `EXPO_PUBLIC_COINGECKO_API_KEY=tu_clave`. Sin esta clave la app **no arranca el feed** (no funciona ni en iOS ni en Android).

| Requisito | Comportamiento |
|---|---|
| `EXPO_PUBLIC_COINGECKO_API_KEY` presente | Datos reales de CoinGecko |
| Clave ausente o vacía | Error explícito al iniciar el feed |

**Listas (watchlist / búsqueda / favoritos):**

- **Polling automático**: cada **30 s** (CoinGecko).
- La actualización es **silenciosa** (sin spinner) y "parpadea" en verde/rojo (~750 ms) cuando un precio cambia.
- **Pull-to-refresh**: tirar hacia abajo fuerza un refresco inmediato (pide solo precios, sin la sparkline pesada).
- **Resiliencia**: si fallan llamadas, pasa a modo *reconnecting* con **backoff exponencial** (hasta 15 min) y respeta el `Retry-After` de CoinGecko (error 429).
- La **sparkline** de cada fila usa precios **reales de 7 días** muestreados a 24 puntos.

---

## 🧱 Stack y arquitectura

- **Expo SDK 56 + Expo Router** (rutas por ficheros, *typed routes*), **React Native 0.85**, **React 19** (New Architecture + React Compiler).
- **Estado: Zustand 5** — store con *slices* (market, watchlist, favorites, alerts, session, settings, ui) + middleware `persist`.
- **Estilos: Uniwind (Tailwind v4 para RN)** con `className` y tokens de color semánticos (Material Design 3) para los dos temas.
- **Gráficas**: `react-native-svg` (sparklines + líneas/velas, hechas a medida).
- **Gestos / animación**: `react-native-gesture-handler`, `react-native-reanimated`, `react-native-reorderable-list`.
- **Otros**: `expo-local-authentication`, `expo-haptics`, `expo-blur`, `expo-linear-gradient`, iconos `lucide-react-native`, `AsyncStorage`.

**Patrón MVVM** sobre Expo Router:

```
app/<ruta>  →  src/views/<feature>-view  →  src/viewmodels/use-<feature>-view-model
            →  src/state/hooks/  →  src/state/store (Zustand)
```

Las rutas son "pantallas finas" que solo renderizan su *view*; la lógica vive en el *viewmodel*. La documentación de la app está en **[`docs/`](docs)**:

- Cómo funciona cada parte: **[routing](docs/routing.md)** · **[estado y persistencia](docs/state-and-persistence.md)** · **[API/tiempo real](docs/api.md)** · **[tema e i18n](docs/theming-and-i18n.md)**.
- **[`docs/decisions/`](docs/decisions)** — registros de decisiones de diseño (ADRs).
- **[`CLAUDE.md`](CLAUDE.md)** — arquitectura y convenciones en detalle.

---

## 🚀 Cómo usarla

> **Antes de nada — API key (obligatoria):** consigue una clave gratuita en **https://www.coingecko.com/en/api/pricing** y crea un `.env` en la raíz con `EXPO_PUBLIC_COINGECKO_API_KEY=tu_clave`. Sin ella la app no arranca el feed en ningún dispositivo.

### Android — instalar el APK

1. Descarga el **APK** desde la pestaña [**Releases**](https://github.com/miguel-rosso/silicon-dali-my-watchlist/releases) del repositorio.
2. Cópialo al dispositivo e instálalo (activa *"permitir apps de orígenes desconocidos"* si te lo pide). El APK de Releases ya lleva la clave incrustada, así que funciona sin configurar nada.

<details>
<summary>¿Prefieres compilarlo tú mismo?</summary>

```bash
npm install
# crea un .env con EXPO_PUBLIC_COINGECKO_API_KEY=tu_clave (obligatorio — ver enlace arriba)
npx expo prebuild      # genera el proyecto nativo ios/
npm run build:preview:android   # EAS local, perfil "preview" → APK
```
</details>

### iOS — compilar y ejecutar en un iPhone

La app usa **build nativo** (no funciona en Expo Go): hay que compilarla con Xcode e instalarla en el dispositivo. Necesitas **macOS + Xcode**, un **iPhone físico conectado por cable** (con la firma de Apple configurada en Xcode) y la **API key** en el `.env`. Sin el iPhone conectado el comando `expo run:ios --device` no tiene dónde instalar la app, y sin la clave la app arranca pero **el feed falla con un error claro**.

```bash
npm install
# crea un .env con EXPO_PUBLIC_COINGECKO_API_KEY=tu_clave — consíguela en
# https://www.coingecko.com/en/api/pricing (plan Demo gratuito) ANTES de compilar
npx expo prebuild      # genera el proyecto nativo ios/
npm run ios-release    # expo run:ios --device --configuration Release (requiere el iPhone conectado)
```

> **Recuerda:** conecta el iPhone por cable antes de lanzar `npm run ios-release` y acepta el aviso de "Confiar en este ordenador" en el teléfono. La primera compilación nativa tarda unos minutos.

---

## 🧪 Tests

**Jest + jest-expo + Testing Library (RNTL)**: **28 archivos de test** (153 casos) que cubren utils, *slices* de Zustand, *hooks* atómicos, los 6 *viewmodels*, componentes y los servicios de mercado (incluido el resolutor de API que exige la clave).

```bash
npm run test            # suite completa
npm run test:coverage   # con cobertura
```

---

## 🧭 Decisiones de diseño

- **MVVM estricto** para mantener las vistas tontas y testear la lógica sin UI.
- **Polling silencioso + flash** en lugar de *spinners*, para que las listas no parpadeen en cada *tick*; el *pull-to-refresh* queda para el refresco manual explícito.
- **Backoff y estado de conexión** para tratar con cariño el límite de la API gratuita.
- **Zustand con hooks atómicos** (en vez de `useStore` directo) para evitar *re-renders* innecesarios — apoyado además en el React Compiler.

El razonamiento por área está documentado como ADRs en [`docs/decisions/`](docs/decisions) (`0001`…`0010`).

## ⚠️ Limitaciones conocidas

- Requiere una **API key de CoinGecko** (gratuita, en https://www.coingecko.com/en/api/pricing); sin ella la app no arranca el feed.
- Solo **cripto** (lo que expone CoinGecko); no hay acciones ni forex reales.
- API **demo gratuita**: con muchas peticiones puede aparecer *rate-limit* (la app lo gestiona con backoff, pero los datos pueden tardar en refrescar).
- Login **simulado**: no hay backend ni validación de credenciales.
- Las **alertas de precio** se guardan, pero no hay notificaciones *push* en segundo plano.
- Las **noticias de mercado** son contenido de ejemplo (placeholder bilingüe), no un feed real de un proveedor.
- La **watchlist se guarda solo en el dispositivo** (AsyncStorage); no se sincroniza entre dispositivos ni en la nube.

## 💡 Qué mejoraría con más tiempo

Conectaría un **WebSocket** para precios verdaderamente en *streaming* (en lugar de *polling* cada 30 s) y soportaría más clases de activo (acciones y forex) tras una capa de *adapters* por proveedor, de modo que la fuente de datos fuese intercambiable sin tocar las vistas. También cerraría el ciclo de las **alertas de precio** con notificaciones *push* reales (vía `expo-notifications`) evaluadas en segundo plano.

Añadiría **autenticación real** (OAuth/biometría ligada a una sesión de servidor), **sincronización** de la watchlist entre dispositivos y más profundidad en el detalle (noticias, comparativas, conversión de divisas).
