/** i18n — EN + ES (fully bilingual; copy from the prototype's `T`). {n} placeholders → format with interp(). */

export type Lang = 'en' | 'es';

export interface Strings {
  tagline: string;
  email: string;
  emailPh: string;
  password: string;
  signIn: string;
  faceId: string;
  touchId: string;
  fingerprint: string;
  faceUnlock: string;
  faceIdPrompt: string;
  biometricsUnavailable: string;
  biometricsUnavailableSub: string;
  demo: string;
  morning: string;
  afternoon: string;
  evening: string;
  avgLabel: string;
  live: string;
  recon: string;
  across: string;
  gaining: string;
  declining: string;
  sort: string;
  custom: string;
  done: string;
  dragHint: string;
  sChange: string;
  sPrice: string;
  sName: string;
  marketNews: string;
  topMovers: string;
  wlEmptyT: string;
  wlEmptyS: string;
  browse: string;
  search: string;
  searchPh: string;
  all: string;
  add: string;
  added: string;
  noMatchT: string;
  noMatchS: string;
  favorites: string;
  pinned: string;
  favEmptyT: string;
  favEmptyS: string;
  about: string;
  removeWl: string;
  addWl: string;
  openBtn: string;
  volume: string;
  rank: string;
  marketCap: string;
  high24h: string;
  low24h: string;
  ath: string;
  supply: string;
  catLayer1: string;
  catDefi: string;
  catStablecoin: string;
  catMeme: string;
  catExchange: string;
  catOther: string;
  aboutLayer1: string;
  aboutDefi: string;
  aboutStablecoin: string;
  aboutMeme: string;
  aboutExchange: string;
  aboutOther: string;
  tWatchlist: string;
  tSearch: string;
  tFav: string;
  priceAlert: string;
  current: string;
  notifyAt: string;
  setAlert: string;
  removeAlert: string;
  errT: string;
  errS: string;
  tryAgain: string;
  chartErr: string;
  searchErr: string;
  tAddFailed: string;
  notFoundTitle: string;
  notFoundCta: string;
  profile: string;
  language: string;
  preferences: string;
  appearance: string;
  signOut: string;
  signOutTitle: string;
  signOutMsg: string;
  cancel: string;
  member: string;
  tAddedWl: string;
  tRemovedWl: string;
  tAddedFav: string;
  tRemovedFav: string;
  tAlertSet: string;
  tAlertRemoved: string;
  market24: string;
  langEnName: string;
  langEnSub: string;
  langEsName: string;
  langEsSub: string;
  noData: string;
}

export const T: Record<Lang, Strings> = {
  en: {
    tagline: 'Markets, in sharp focus.',
    email: 'EMAIL',
    emailPh: 'you@email.com',
    password: 'PASSWORD',
    signIn: 'Sign in',
    faceId: 'Use Face ID',
    touchId: 'Use Touch ID',
    fingerprint: 'Use Fingerprint',
    faceUnlock: 'Use Face Unlock',
    faceIdPrompt: 'Sign in to MyWatchlist',
    biometricsUnavailable: 'Biometrics unavailable',
    biometricsUnavailableSub: 'Set up Face ID or fingerprint first',
    demo: 'Demo · any credentials work',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    avgLabel: 'WATCHLIST · 24H AVG',
    live: 'LIVE',
    recon: 'RECONNECTING',
    across: 'across {n} assets',
    gaining: '{n} gaining',
    declining: '{n} declining',
    sort: 'Sort',
    custom: 'Custom',
    done: 'Done',
    dragHint: 'Hold and drag a row to reorder',
    sChange: '% Change',
    sPrice: 'Price',
    sName: 'Name',
    marketNews: 'MARKET NEWS',
    topMovers: 'TOP MOVERS',
    wlEmptyT: 'Your watchlist is empty',
    wlEmptyS: 'Add coins from Search to track them here.',
    browse: 'Browse markets',
    search: 'Search',
    searchPh: 'Search markets, symbols…',
    all: 'All',
    add: 'Add',
    added: 'Added',
    noMatchT: 'No matches found',
    noMatchS: 'Try a different name, symbol or category.',
    favorites: 'Favorites',
    pinned: '{n} pinned',
    favEmptyT: 'No favorites yet',
    favEmptyS: 'Tap the star on any asset to pin it here for quick access.',
    about: 'ABOUT',
    removeWl: 'Remove from watchlist',
    addWl: 'Add to watchlist',
    openBtn: 'Open',
    volume: 'Volume',
    rank: 'Rank',
    marketCap: 'Market Cap',
    high24h: '24h High',
    low24h: '24h Low',
    ath: 'All-Time High',
    supply: 'Circulating Supply',
    catLayer1: 'Layer 1',
    catDefi: 'DeFi',
    catStablecoin: 'Stablecoins',
    catMeme: 'Meme',
    catExchange: 'Exchange',
    catOther: 'Other',
    aboutLayer1: 'A layer-1 blockchain providing the base settlement layer for its own ecosystem of apps and tokens.',
    aboutDefi: 'A decentralized-finance protocol offering on-chain lending, trading or yield without intermediaries.',
    aboutStablecoin: 'A stablecoin designed to track a reference value, typically the US dollar, for low-volatility settlement.',
    aboutMeme: 'A community-driven meme token whose value is largely social, with high volatility and speculative trading.',
    aboutExchange: 'A native exchange token used for trading-fee discounts, staking and access to its centralized exchange ecosystem.',
    aboutOther: 'A digital asset traded on global cryptocurrency markets, available to trade around the clock.',
    tWatchlist: 'Watchlist',
    tSearch: 'Search',
    tFav: 'Favorites',
    priceAlert: 'Price Alert',
    current: 'Current',
    notifyAt: 'NOTIFY ME AT',
    setAlert: 'Set alert',
    removeAlert: 'Remove alert',
    errT: "Couldn't load markets",
    errS: "We couldn't reach the live feed. Check your connection and try again.",
    tryAgain: 'Try again',
    chartErr: "Couldn't load chart",
    searchErr: 'Search failed. Tap to retry.',
    tAddFailed: "Couldn't add — try again",
    notFoundTitle: 'Page not found',
    notFoundCta: 'Go home',
    profile: 'Profile',
    language: 'LANGUAGE',
    preferences: 'PREFERENCES',
    appearance: 'Appearance',
    signOut: 'Sign out',
    signOutTitle: 'Sign out?',
    signOutMsg: "You'll need to sign in again to access your watchlist.",
    cancel: 'Cancel',
    member: 'Premium member',
    tAddedWl: 'Added to Watchlist',
    tRemovedWl: 'Removed from Watchlist',
    tAddedFav: 'Added to Favorites',
    tRemovedFav: 'Removed from Favorites',
    tAlertSet: 'Price alert set',
    tAlertRemoved: 'Alert removed',
    market24: '24/7 market',
    langEnName: 'English',
    langEnSub: 'United States',
    langEsName: 'Español',
    langEsSub: 'España',
    noData: 'No data available',
  },
  es: {
    tagline: 'Mercados, con total claridad.',
    email: 'CORREO',
    emailPh: 'tu@correo.com',
    password: 'CONTRASEÑA',
    signIn: 'Iniciar sesión',
    faceId: 'Usar Face ID',
    touchId: 'Usar Touch ID',
    fingerprint: 'Usar huella',
    faceUnlock: 'Usar desbloqueo facial',
    faceIdPrompt: 'Inicia sesión en MyWatchlist',
    biometricsUnavailable: 'Biometría no disponible',
    biometricsUnavailableSub: 'Configura Face ID o huella primero',
    demo: 'Demo · cualquier credencial vale',
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    avgLabel: 'LISTA · MEDIA 24H',
    live: 'EN VIVO',
    recon: 'RECONECTANDO',
    across: 'en {n} activos',
    gaining: '{n} suben',
    declining: '{n} bajan',
    sort: 'Orden',
    custom: 'Manual',
    done: 'Listo',
    dragHint: 'Mantén pulsada y arrastra una fila para reordenar',
    sChange: '% Cambio',
    sPrice: 'Precio',
    sName: 'Nombre',
    marketNews: 'NOTICIAS',
    topMovers: 'DESTACADOS',
    wlEmptyT: 'Tu lista está vacía',
    wlEmptyS: 'Añade monedas desde Buscar para seguirlas aquí.',
    browse: 'Explorar mercados',
    search: 'Buscar',
    searchPh: 'Busca mercados, símbolos…',
    all: 'Todos',
    add: 'Añadir',
    added: 'Añadido',
    noMatchT: 'Sin resultados',
    noMatchS: 'Prueba otro nombre, símbolo o categoría.',
    favorites: 'Favoritos',
    pinned: '{n} fijados',
    favEmptyT: 'Aún no hay favoritos',
    favEmptyS: 'Toca la estrella en cualquier activo para fijarlo aquí.',
    about: 'ACERCA DE',
    removeWl: 'Quitar de la lista',
    addWl: 'Añadir a la lista',
    openBtn: 'Abrir',
    volume: 'Volumen',
    rank: 'Ranking',
    marketCap: 'Cap. de mercado',
    high24h: 'Máx. 24h',
    low24h: 'Mín. 24h',
    ath: 'Máx. histórico',
    supply: 'Suministro circulante',
    catLayer1: 'Layer 1',
    catDefi: 'DeFi',
    catStablecoin: 'Estables',
    catMeme: 'Meme',
    catExchange: 'Exchange',
    catOther: 'Otro',
    aboutLayer1: 'Una blockchain de capa 1 que aporta la capa base de liquidación para su propio ecosistema de apps y tokens.',
    aboutDefi: 'Un protocolo de finanzas descentralizadas con préstamos, intercambio o rendimiento on-chain sin intermediarios.',
    aboutStablecoin: 'Una stablecoin diseñada para seguir un valor de referencia, normalmente el dólar, con baja volatilidad.',
    aboutMeme: 'Un token meme impulsado por la comunidad cuyo valor es social, con alta volatilidad y operativa especulativa.',
    aboutExchange: 'Un token nativo de un exchange, usado para descuentos en comisiones, staking y acceso a su ecosistema centralizado.',
    aboutOther: 'Un activo digital negociado en los mercados cripto globales, disponible para operar las 24 horas.',
    tWatchlist: 'Lista',
    tSearch: 'Buscar',
    tFav: 'Favoritos',
    priceAlert: 'Alerta de precio',
    current: 'Actual',
    notifyAt: 'AVÍSAME EN',
    setAlert: 'Crear alerta',
    removeAlert: 'Quitar alerta',
    errT: 'No se pudieron cargar los mercados',
    errS: 'No pudimos conectar con los datos en vivo. Revisa tu conexión e inténtalo de nuevo.',
    tryAgain: 'Reintentar',
    chartErr: 'No se pudo cargar el gráfico',
    searchErr: 'Error al buscar. Toca para reintentar.',
    tAddFailed: 'No se pudo añadir — reinténtalo',
    notFoundTitle: 'Página no encontrada',
    notFoundCta: 'Ir al inicio',
    profile: 'Perfil',
    language: 'IDIOMA',
    preferences: 'PREFERENCIAS',
    appearance: 'Apariencia',
    signOut: 'Cerrar sesión',
    signOutTitle: '¿Cerrar sesión?',
    signOutMsg: 'Tendrás que iniciar sesión de nuevo para ver tu lista.',
    cancel: 'Cancelar',
    member: 'Miembro premium',
    tAddedWl: 'Añadido a la lista',
    tRemovedWl: 'Quitado de la lista',
    tAddedFav: 'Añadido a favoritos',
    tRemovedFav: 'Quitado de favoritos',
    tAlertSet: 'Alerta creada',
    tAlertRemoved: 'Alerta eliminada',
    market24: 'Mercado 24/7',
    langEnName: 'English',
    langEnSub: 'United States',
    langEsName: 'Español',
    langEsSub: 'España',
    noData: 'Sin datos disponibles',
  },
};

/** Interpolate a single {n} placeholder. */
export const interp = (s: string, n: number | string) => s.replace('{n}', String(n));

/** Locale used by Intl formatters (price grouping, dates). */
export const localeFor = (lang: Lang) => (lang === 'es' ? 'es-ES' : 'en-US');
