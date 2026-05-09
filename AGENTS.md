# AGENTS.md — MapToPoster JS

## Project type
Single-page vanilla-JS app bundled with **Vite**. Not React/Vue.

## Entry point
`index.html` loads `main.js` (ES module). All app logic wires through `main.js`.

## Developer commands
- `npm install` — install deps.
- `npm run dev` — dev server on `http://localhost:5173`.
- `npm run build` — production build to `dist/`.
- `npm run preview` — preview the production build.

There is **no test suite, linter, or typechecker** in this repo.

## Tailwind / CSS config
Tailwind CSS and PostCSS are configured **inside `vite.config.js`** as a PostCSS plugin. There is **no separate `tailwind.config.js`**. Do not create one; add theme extensions in `vite.config.js` if needed.

`style.css` contains `@tailwind` directives and custom component classes (`@layer components`). Prefer adding global components there rather than inline classes.

## Architecture notes
- **State store:** `src/core/state.js` — reactive store using `subscribe()` callbacks. Use this for new feature state; do not add external state libraries.
- **Map engines:** `src/map/map-init.js` initializes both Leaflet (tile mode) and MapLibre (artistic mode). Viewports are bidirectionally synced.
- **Themes:**
  - Standard themes (Leaflet tile URLs): `src/core/themes.js`
  - Artistic themes (MapLibre vector palettes): `src/core/artistic-themes.js`
  - Custom user themes: `src/core/custom-themes.js`
- **Export:** `src/core/export.js` handles high-res PNG capture via `html2canvas`.

## Adding an artistic theme
Edit `src/core/artistic-themes.js` and add a new key to the `artisticThemes` export object. The app auto-detects it. See the README for the required object shape.

## Programmatic APIs

### Embedded JS SDK (`src/sdk/index.js`)
The `MapToPoster` class wraps all core logic into a fluent API:

```js
const poster = new MapToPoster();
await poster.searchLocation("Tokyo");
poster.setTheme("cyber_noir").setZoom(13).setOutputSize(1920, 1080);
poster.addMarker(35.6762, 139.6503);
const pngBlob = await poster.exportPNGBlob();
```

Key methods: `setLocation`, `searchLocation`, `setCity`, `setCountry`, `setZoom`, `setTheme`, `setArtisticTheme`, `setRenderMode`, `addMarker`, `removeMarker`, `clearMarkers`, `setMarkerIcon`, `setMarkerSize`, `addRoute`, `clearRoute`, `setOverlay`, `setCityFont`, `setCountryFont`, `setCoordsFont`, `setMat`, `setOutputSize`, `usePreset`, `showCountry`, `showCoords`, `showLabels`, `exportPNG`, `exportPNGBlob`, `getState`, `toConfig`, `fromConfig`.

The SDK is exposed globally as `window.MapToPoster` for console access.

### URL Parameter API (`src/sdk/url-params.js`)
All app state can be pre-configured via URL search params. Supported params mirror `SAVED_KEYS` from `state.js` plus aliases:

```
?lat=12.9767&lon=77.5899&zoom=12&theme=minimal&width=1080&height=1080
&showMarker=true&markerIcon=pin&markerSize=1
&showRoute=true&routeStart=12.97,77.58&routeEnd=12.92,77.60
&markers=12.97,77.58;12.92,77.60
&export=true&autoClose=true
```

Special handling:
- `routeStart`/`routeEnd` → parsed as `lat,lon` pairs, auto-enables route
- `markers` → parsed as `lat1,lon1;lat2,lon2;...`
- `export=true` → auto-triggers PNG export once map is ready
- `autoClose=true` → closes tab after export (for headless mode)

### REST API (`api/`)
A Cloudflare Worker provides HTTP endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/generate` | POST | Config JSON → PNG image (via Browser Rendering) |
| `/api/themes` | GET | `{ standard: [...], artistic: [...] }` |
| `/api/presets` | GET | All output size presets |
| `/api/geocode` | POST | `{ query }` → `[{ name, lat, lon, country }]` |
| `/api/route` | POST | `{ points: [[lat,lon],...] }` → `{ geometry: [[lon,lat],...] }` |

Configure the Worker in `api/wrangler.jsonc`. The `APP_URL` var must point to the deployed Pages app (required for Browser Rendering). Set `compatibility_flags: ["nodejs_compat_v2"]` and a `browser` binding.

### MCP Server (`mcp/`)
A Cloudflare Worker exposing MCP tools for AI agent integration. The server accepts JSON-RPC-style calls at `/mcp/call` and lists tools at `/mcp/tools`. It calls the REST API internally for `generate_poster`, `list_themes`, and `list_presets`. Config-setting tools accumulate state client-side (pass `sessionConfig` with each request, receive updated `config`).

Configure in `mcp/wrangler.jsonc` with `REST_API_URL` pointing to the deployed REST API Worker.

## Gotchas
- `localStorage` persists user settings and last location. If state behaves oddly, clear site storage.
- The `poster-container` element is scaled dynamically for preview and capture. Export logic clones the DOM and re-applies styles; changes to overlay positioning must also be handled in `export.js` (`onclone`).
- Map tile attribution is required by providers (OpenStreetMap / Carto / Esri). Do not remove the attribution element.
- When using `export=true` in URL params, the app auto-exports and posts `window.postMessage({ type: 'export-done', dataUrl })` for headless browser capture.
- The REST API Worker requires Browser Rendering (Browser Run) binding and a deployed app URL to function.
