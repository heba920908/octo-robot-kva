# Quickstart: Project Portfolio

## Prerequisites

Node dependencies are installed; no external service is required. Run commands from the repository root.

## Verification

```bash
npx ng test --watch=false
npm run tokens:check
npm run build:pages
npm run verify:static
npx ng serve
npm run preview:pages
```

## Browser scenarios

1. Open development `http://localhost:4200/` and Pages preview `http://localhost:4300/octo-robot-kva/`.
2. At 360, 768 and 1440 CSS px verify nine titles, 1/2/3 columns, a single `h1`, `lang="es-MX"`,
   title and no console/CSP/hydration/network failures.
3. Filter to Instalaciones (seven cards), then Todos (nine); focus stays on the chip and filtering
   makes no network requests.
4. Open a Project via Enter; title has focus. Exercise next/previous, thumbnail at ≥768 px and swipe
   where supported. Close by Cerrar/Esc/Back and verify originating card focus.
5. Open the detail and choose `Cotiza un proyecto similar`; composer email receives focus, Service is
   preselected, and closing returns to the originating card without an extra history entry.
6. Disable JavaScript and verify nine readable cards with no filter/detail controls. Production must
   expose `app-root[ng-server-context="ssg"]` and `#ng-state`.
