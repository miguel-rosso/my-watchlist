# React Doctor — false positives

Diagnósticos que la herramienta reporta pero que NO son defectos reales en este proyecto.
Cada entrada lista `plugin/rule` + ruta + razón.

## deslop/unused-file

Hooks y utilidades del scaffolding del template MVVM: no tienen consumidor todavía
porque son el baseline que se cablea al construir features sobre la plantilla.

- `src/state/hooks/use-root.ts` — expone `useRootActions()` para que `viewmodels/` y
  `views/` consuman las acciones globales (p. ej. `resetAll`) cuando se construyan features.
- `src/theme/use-theme-colors.ts` — hook documentado en `CLAUDE.md` para leer color fuera
  de `className` (tints de navegación, SVG strokes, gradientes). Reactivo al tema vía CSS vars.
- `src/utils/dev-log.ts` — utility de logging documentada en `CLAUDE.md` ("Para cualquier log,
  usar devLog"). Baseline del template, consumido al añadir features.

## deslop/unused-export

- `src/components/ui/icon-symbol.tsx` (`IconSymbol`) — el bundler resuelve por plataforma:
  `icon-symbol.ios.tsx` se carga en iOS y este `.tsx` en Android/web. El analizador
  estático no resuelve el sufijo `.ios.tsx` y por eso marca este export como huérfano,
  pero `app/(tabs)/_layout.tsx` sí lo importa y lo usa en runtime en Android/web.
