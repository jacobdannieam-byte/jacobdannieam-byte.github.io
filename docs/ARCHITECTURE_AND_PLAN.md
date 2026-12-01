# Aerospace Telemetry & WebGL2 Liquid Cursor Reveal Portfolio — Architecture & Implementation Plan

> **Owner:** Dannie Jacob (`jacobdannieam-byte.github.io`)  
> **Branch:** `webgl-portfolio-v2` (branched from `updated-withweb-v1`; `main` and `updated-withweb-v1` remain untouched)  
> **Stack:** Vite + React 19 + TypeScript (Strict) + Tailwind CSS v4 + Custom WebGL2 Navier-Stokes Engine + Python/LaTeX Resume Pipeline

---

## 1. Transition Architecture Decision

### In-Repo Monorepo Transition vs. Separate Repository

| Dimension | In-Repo Transition (Root Vite App on `webgl-portfolio-v2`) — **CHOSEN** | Separate Repository |
| :--- | :--- | :--- |
| **Root Domain Hosting** | Repo `jacobdannieam-byte/jacobdannieam-byte.github.io` is already the GitHub Pages root domain (`https://jacobdannieam-byte.github.io`). | Requires CNAME/repo juggling or `/subpath/` `base` config. |
| **Resume PDF Single Source of Truth** | `data.yaml` + `src/render/latex_renderer.py` compile directly into `public/assets/Dannie_Jacob_Resume.pdf` via `npm run sync:resume`. | Cross-repo drift between portfolio PDF and LaTeX source. |
| **CI/CD Automation** | One GitHub Actions workflow builds `Dannie_Jacob_Resume.pdf`, runs Vitest + Vite build, attaches PDF to GitHub Release, and deploys `dist/` to Pages. | Two separate workflows and manual artifact syncing. |
| **Branch Safety** | `updated-withweb-v1` preserves the Jekyll v1 site; `main` stays untouched until explicit merge; `webgl-portfolio-v2` holds the Vite/React/WebGL2 site cleanly at `/`. | Easy separation, but duplicates tooling and loses git history continuity. |

### Directory Ownership & Build Boundary

- **Vite + React 19 App (`/`, `src/`, `public/`):** Uses root paths (`public/assets/...`, `src/engine/...`, `src/components/...`, `src/data/portfolio.ts`, `src/hooks/...`, `vite.config.ts`) matching the design specification verbatim.
- **Python LaTeX Resume Generator (`src/render/`, `data.yaml`, `resume.view.yaml`, `scripts/build_resume_pdf.py`):** Outputs intermediate TeX/PDF files into `.build/resume/` (gitignored) and copies the compiled `resume.pdf` to `public/assets/Dannie_Jacob_Resume.pdf`, avoiding any collision with Vite's `dist/` production bundle.

---

## 2. Inspiration & Visual Language Synthesis

The visual direction merges **Aerospace Telemetry** with **Editorial Minimalism**:

1. **Anduril Lattice (Operational Restraint & Hairline Precision):**
   - Deep matte carbon canvases (`#0A0B0D` primary, `#121418` elevated panels) bounded by crisp `1px` `rgba(255,255,255,0.08)` hairlines and corner vector reticles (`[ ]`, `+` crosshairs) that lock onto interactive project cards.
2. **SpaceX Crew Dragon / Mission Control (Functional Monospace Telemetry):**
   - Tabular `JetBrains Mono` readouts for live cursor UV coordinates, normalized Mach flow speed, UTC mission clock, solver status chips (`FLOW // ACTIVE` vs. `FLOW // STANDBY`), and structured metric grids (zero decorative percentage bars).
3. **Lusion (Refractive Liquid Optics & Specular Edge Sheen):**
   - Real-time Navier-Stokes velocity & density fields drive UV liquid refraction and micro-chromatic dispersion (`R/G/B` offset sampling) plus a glossy Mach-cyan/white boundary sheen along the reveal mask gradient.
4. **Monopo (Editorial Typography over Living Physics):**
   - Tight-tracked `Space Grotesk` display headings (`-0.03em`) anchored over a full-bleed `100dvh` interactive fluid viewport with `pointer-events: none` passthrough so HUD controls and scroll remain instant and crisp.

### Design Token Specification

| Token | Role | Value |
| :--- | :--- | :--- |
| `--bg-primary` | Primary Canvas | `#0A0B0D` |
| `--bg-surface` | Cards / Elevated Panels | `#121418` |
| `--border-subtle` | 1px Technical Grid Lines | `rgba(255, 255, 255, 0.08)` |
| `--text-primary` | Headings & High Contrast | `#F3F4F6` |
| `--text-secondary` | Body Copy | `#9CA3AF` |
| `--accent-primary` | Telemetry / Active States / Mach Orange | `#E85D04` |
| `--accent-secondary` | Schlieren Cyan / Technical Highlights | `#38BDF8` |

---

## 3. Modular System Architecture

### 3.1 WebGL2 Navier-Stokes Ping-Pong FBO Pipeline

```mermaid
flowchart LR
    Input["Pointer / Touch / ShockPulse"] --> Splat["1. splat.frag.glsl<br/>(Velocity RG16F + Dye RGBA16F<br/>w/ Sub-Stepping)"]
    Splat --> Curl["2. curl.frag.glsl<br/>(Scalar Vorticity omega)"]
    Curl --> Vort["3. vorticity.frag.glsl<br/>(Confinement Force -> Velocity)"]
    Vort --> Div["4. divergence.frag.glsl<br/>(div u -> R16F)"]
    Div --> Clear["5a. clear.frag.glsl<br/>(Pressure * 0.8)"]
    Clear --> Press["5b. pressure.frag.glsl<br/>(18x Jacobi Ping-Pong)"]
    Press --> Grad["6. gradSubtract.frag.glsl<br/>(Enforce div u = 0)"]
    Grad --> AdvVel["7a. advection.frag.glsl<br/>(Velocity * 0.97^(60*dt))"]
    AdvVel --> AdvDye["7b. advection.frag.glsl<br/>(Density * 0.965^(60*dt))"]
    AdvDye --> Comp["8. composite.frag.glsl<br/>(Cover-Fit UV + Refraction + Sheen)"]
    Comp --> Screen["Screen Backbuffer (100dvh)"]
```

### 3.2 React 19 UI & Decoupled Engine Boundary

```mermaid
flowchart LR
    App["App.tsx<br/>(Lenis + Modal/Palette State)"] --> Nav["Navbar.tsx<br/>(UTC Clock + Solver Chip + Fluid Lab Toggle)"]
    App --> Hero["HeroLiquidReveal.tsx<br/>(100dvh Host + Direct-Ref Telemetry)"]
    Hero --> Obs["useIntersectionObserver<br/>& useReducedMotion"]
    Obs -->|Active & Intersecting| Engine["FluidRevealEngine.ts<br/>(Zero React Re-Renders, 60-120 FPS)"]
    Obs -->|No WebGL2/Float FBO| Fallback2D["Canvas2DFallbackEngine.ts<br/>(Viscous Trail + Radial Mask)"]
    Obs -->|prefers-reduced-motion| Static["Static Layer Crossfade<br/>(Switch Layer Toggle)"]
    Hero -.->|"Dynamic import(?debug=true / Lab)"| LilGui["lil-gui Chunk<br/>(Code-Split Debug Controls)"]
    App --> Grid["ProjectGrid.tsx + ProjectModal.tsx"]
    App --> Exp["ExperienceTimeline.tsx"]
    App --> Stack["TechStackMatrix.tsx"]
    App --> Cmd["CommandPalette.tsx (Ctrl+K)"]
    App --> Foot["FooterContact.tsx"]
```

### 3.3 Data, Asset & Verification Pipeline

```mermaid
flowchart LR
    DataYaml["data.yaml"] --> PyRender["uv run render<br/>(.build/resume/resume.tex)"]
    PyRender --> PdfTex["pdflatex<br/>(public/assets/Dannie_Jacob_Resume.pdf)"]
    AssetGen["scripts/generate_assets.py<br/>(hero-base, hero-reveal, 01..06.webp)"] --> PublicAssets["public/assets/"]
    PdfTex --> PublicAssets
    PortfolioTs["src/data/portfolio.ts"] --> ViteBuild["tsc -b && vite build -> dist/"]
    PublicAssets --> ViteBuild
    ViteBuild --> Unit["Vitest + Testing Library<br/>(npm run test:unit)"]
    ViteBuild --> E2E["Playwright-Core + Chrome<br/>(npm run test:e2e)"]
```

---

## 4. Work Breakdown Structure, Test Cases & Progress Tracker

### Milestones

- [x] **M1 — Master Plan, Scaffold, Design Tokens, Resume PDF & Procedural Physics Assets**
  - Create branch `webgl-portfolio-v2`, remove Jekyll files on branch, update `src/render/__init__.py` to `.build/resume/`.
  - Author `docs/ARCHITECTURE_AND_PLAN.md` first.
  - Initialize Vite + React 19 + TypeScript strict + Tailwind v4 (`package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `src/index.css`).
  - Build `scripts/build_resume_pdf.py` -> `public/assets/Dannie_Jacob_Resume.pdf` (`117,089` bytes).
  - Build `scripts/generate_assets.py` -> pixel-aligned `hero-base.webp` + `hero-reveal.webp` (`1920x1080`) and 6 engineering schematics (`01..06.webp`, `1200x750`).
- [x] **M2 — Decoupled WebGL2 `FluidRevealEngine`, Shaders & Fallbacks**
  - Implement `src/engine/types.ts`, `src/engine/math.ts`, 10 GLSL `#version 300 es` shaders in `src/engine/shaders/`, `FluidRevealEngine.ts`, and `Canvas2DFallbackEngine.ts`.
  - Support `EXT_color_buffer_float` probing, `DoubleFBO` ping-ponging, sub-stepped splats, frame-rate-independent dissipation, UV velocity dimensional normalization, `triggerShockPulse()`, `debugMode` views, and StrictMode-safe resource disposal.
- [x] **M3 — Hero Integration, Telemetry HUD, Accessibility & Lazy `lil-gui` Fluid Lab**
  - Implement `useReducedMotion.ts`, `useIntersectionObserver.ts`, `HeroLiquidReveal.tsx`, and `Navbar.tsx`.
  - Direct-ref HUD coordinate updates (zero React re-renders at 120Hz), passive touch scrolling, reduced-motion static toggle, and dynamic `lil-gui` import (`?debug=true` or `[FLUID LAB]`, split into `dist/assets/lil-gui-*.js`).
- [x] **M4 — Portfolio Data, Filterable Bento Grid, Mission Modal, Fabrication/Honors, Stack Matrix, Command Palette & Lenis**
  - Implement `src/data/portfolio.ts` with all 6 core projects, hardware/machining/fieldcraft, academic honors, and 4-column tech stack matrix (`// TODO_ASSET:` markers on missing external links).
  - Implement `ProjectGrid.tsx`, `ProjectModal.tsx` (focus-trapped, `Esc`-dismissible, hash-synced), `ExperienceTimeline.tsx`, `TechStackMatrix.tsx` (cross-filtering projects), `FooterContact.tsx`, `CommandPalette.tsx` (`Ctrl+K`), and `App.tsx` with conditional `Lenis`.
- [x] **M5 — Automated Unit + Headless Chrome WebGL2 E2E Testing & Debug Loop**
  - Implement and pass all `TC-UNIT-01..06` and `TC-E2E-01..07` checks.
- [x] **M6 — Documentation Suite, CI Workflow, Commit & Live Dev Server**
  - Complete `docs/WEBGL_FLUID_ENGINE.md`, `docs/CONTENT_AND_ASSETS_GUIDE.md`, `docs/TESTING_AND_VERIFICATION.md`, `README.md`, and update `.github/workflows/render.yaml` on `webgl-portfolio-v2`.
  - Commit and push `webgl-portfolio-v2` (without merging into `main`), and verify live Vite dev server.

### Test Case Matrix

| ID | Suite | What It Verifies | Status |
| :--- | :--- | :--- | :---: |
| `TC-UNIT-01` | Vitest (`engine-math.test.ts`) | `computeCoverUvRatio` & `applyCoverUv` preserve aspect ratio (`cover`) at `16:9`, `21:9`, and `9:16`. | [x] |
| `TC-UNIT-02` | Vitest (`engine-math.test.ts`) | `computeSplatSubsteps` interpolates dense continuous splats on fast cursor flicks; `capDpr` clamps at `2`. | [x] |
| `TC-UNIT-03` | Vitest (`engine-math.test.ts`) | Every `.glsl` shader in `src/engine/shaders/` starts with `#version 300 es`, has balanced braces, and declares required uniforms. | [x] |
| `TC-UNIT-04` | Vitest (`portfolio-data.test.ts`) | `src/data/portfolio.ts` contains projects `01..06`, 4 stack categories, and every referenced `public/assets/...` file exists and is non-empty. | [x] |
| `TC-UNIT-05` | Vitest (`components.test.tsx`) | Category filtering updates visible card counts (`6 -> 3 -> 2 -> 1`); `ProjectModal` opens on click and closes on `Escape`; `CommandPalette` toggles on `Ctrl+K`. | [x] |
| `TC-UNIT-06` | Vitest (`components.test.tsx`) | `prefers-reduced-motion: reduce` disables fluid loop and renders working `"Switch View"` static toggle. | [x] |
| `TC-E2E-01` | Chrome E2E (`verify_e2e.mjs`) | Zero `console.error`, zero `pageerror`, and zero WebGL warnings across load, pointer drag, resize, and reload. | [x] |
| `TC-E2E-02` | Chrome E2E (`verify_e2e.mjs`) | Engine initializes cleanly (`webgl2`, `205x128` grid), canvas DPR `<= 2` (`2.00`), zero WebGL errors. | [x] |
| `TC-E2E-03` | Chrome E2E (`verify_e2e.mjs`) | Rapid cursor sweep increments `splatCount` (`12 -> 91`) with sub-stepped interpolation and non-zero fluid velocity/density. | [x] |
| `TC-E2E-04` | Chrome E2E (`verify_e2e.mjs`) | Zero horizontal overflow (`scrollWidth <= innerWidth`) across `1920x1080`, `2520x1080` (`21:9`), and `390x844` (`9:16`). | [x] |
| `TC-E2E-05` | Chrome E2E (`verify_e2e.mjs`) | Scrolling past hero pauses `FluidRevealEngine` (`isPaused === true`), scrolling back resumes (`isPaused === false`). | [x] |
| `TC-E2E-06` | Chrome E2E (`verify_e2e.mjs`) | `/?debug=true` mounts `lil-gui`, and `dist/assets/*.js` confirms `lil-gui` is code-split out of the entry bundle. | [x] |
| `TC-E2E-07` | Chrome E2E (`verify_e2e.mjs`) | Filter pills, `ProjectModal` open/close, and `GET /assets/Dannie_Jacob_Resume.pdf` returns HTTP `200` (`application/pdf`). | [x] |
