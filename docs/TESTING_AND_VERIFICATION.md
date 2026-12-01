# Testing & Verification Documentation

The portfolio uses a two-tier automated verification pipeline covering pure math/GLSL integrity, React UI behavior, and real headless Google Chrome WebGL2 rendering.

---

## 1. Commands

| Command | Scope |
| :--- | :--- |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`, `noUnusedLocals`, `noUnusedParameters`) |
| `npm run build` | Rebuilds `public/assets/Dannie_Jacob_Resume.pdf` via `pdflatex`, checks `tsc -b`, and bundles Vite to `dist/` |
| `npm run test:unit` | Runs Vitest + Testing Library unit/component suite (`tests/unit/`) |
| `npm run test:e2e` | Serves `dist/` via `vite preview` and runs Playwright-Core against headless Chrome with WebGL2 enabled (`scripts/verify_e2e.mjs`) |
| `npm test` | Runs both `test:unit` and `test:e2e` sequentially |

---

## 2. Unit & Component Suite (`tests/unit/`)

- **`tests/unit/engine-math.test.ts` (`TC-UNIT-01` .. `TC-UNIT-03`):**
  - Verifies `computeCoverUvRatio` and `applyCoverUv` center mapping and vertical/horizontal crop behavior across `16:9` (`1920×1080`), `21:9` (`2520×1080`), and `9:16` (`390×844`).
  - Verifies `computeSplatSubsteps` interpolation across rapid pointer steps, `capDpr` clamping at `2`, and `computeGridResolution` aspect scaling.
  - Parses every `.glsl` file in `src/engine/shaders/` to assert `#version 300 es`, balanced braces, `void main()`, and required composite uniforms.
- **`tests/unit/portfolio-data.test.ts` (`TC-UNIT-04`):**
  - Verifies projects `01..06`, 4 tech stack categories, experience/honors entries, and checks on disk that `hero-base.webp`, `hero-reveal.webp`, `01..06.webp`, and `Dannie_Jacob_Resume.pdf` (with `%PDF-` header) exist and are non-empty.
- **`tests/unit/components.test.tsx` (`TC-UNIT-05` & `TC-UNIT-06`):**
  - Renders `<App />` in `jsdom`, exercises discipline filter counts (`6 -> 3 -> 2 -> 1 -> 6`), opens `ProjectModal` and dismisses via `Escape`, toggles `CommandPalette` via `Ctrl+K`, and verifies `prefers-reduced-motion: reduce` switches to the accessible `"Switch View"` toggle.

---

## 3. Headless Chrome WebGL2 E2E Suite (`scripts/verify_e2e.mjs`)

Launches headless Chrome (`--use-gl=angle --use-angle=swiftshader --enable-webgl`) against the production `vite preview` build:

- **`TC-E2E-01`:** Captures all `console.error`, `pageerror`, and WebGL error/incomplete framebuffer logs across initial load, cursor sweep, viewport resizing, modal interactions, `?debug=true`, and page reload; fails if any occur.
- **`TC-E2E-02`:** Verifies `window.__FLUID_DEBUG__.getDiagnostics()` reports `backend=webgl2`, `simWidth×simHeight = 205×128`, and canvas DPR `2.00 <= 2`.
- **`TC-E2E-03`:** Performs a rapid mouse sweep across the hero canvas and asserts `splatCount` increases (`12 -> 91`) with non-zero velocity (`cursorSpeed=0.622`).
- **`TC-E2E-04`:** Checks `document.documentElement.scrollWidth <= window.innerWidth` at `1920×1080`, `2520×1080`, and `390×844`.
- **`TC-E2E-05`:** Scrolls to `y = 1600`, awaits `IntersectionObserver` pause (`isPaused === true`), scrolls back to `y = 0`, and awaits resume (`isPaused === false`).
- **`TC-E2E-06`:** Visits `/?debug=true`, verifies `.lil-gui` mounts visibly, and scans `dist/assets/*.js` to confirm `lil-gui` is emitted in a separate async chunk (`lil-gui-*.js`).
- **`TC-E2E-07`:** Clicks category filters (`Autonomy & Simulation` -> `2` cards), opens and `Esc`-closes `ProjectModal`, and fetches `/assets/Dannie_Jacob_Resume.pdf` verifying HTTP `200` with `application/pdf`.
