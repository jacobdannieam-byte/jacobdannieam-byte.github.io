# Dannie Jacob — Aerospace Engineering Portfolio & Resume Pipeline

Interactive portfolio built with **Vite**, **React 19**, **TypeScript (strict)**, **Tailwind CSS v4**, and a custom zero-dependency **WebGL2 Navier-Stokes Liquid Cursor Reveal Engine**, paired with a **Python + LaTeX** resume PDF pipeline (`data.yaml` → `public/assets/Dannie_Jacob_Resume.pdf`).

---

## Highlights

- **Real-Time WebGL2 Fluid Reveal (`src/engine/FluidRevealEngine.ts`):** 8-pass Navier-Stokes ping-pong FBO solver (`RG16F` velocity, `RGBA16F` dye, `R16F` pressure/curl/divergence, vorticity confinement, 18-step Jacobi pressure solve, semi-Lagrangian advection, and refractive composite) with automatic `Canvas2DFallbackEngine` and `prefers-reduced-motion` static layer toggle.
- **Zero-React-Re-Render Telemetry HUD (`src/components/HeroLiquidReveal.tsx`):** Direct-ref live UV coordinate and Mach velocity readout, `IntersectionObserver` GPU auto-pause offscreen, passive touch scrolling, and lazy code-split `lil-gui` Fluid Lab (`?debug=true` or HUD toggle).
- **Aerospace Editorial Layout:** Filterable engineering dossier Bento grid (`01..06`), keyboard-accessible `ProjectModal` deep dives, two-column Fabrication/Fieldcraft & Honors split, cross-filtering 4-column Tech Stack Matrix, `Ctrl+K` Mission Command Palette, and conditional `Lenis` smooth scrolling.
- **Single-Source Resume PDF (`scripts/build_resume_pdf.py`):** Generates `.build/resume/resume.tex` from `data.yaml` via `src/render/` and compiles `public/assets/Dannie_Jacob_Resume.pdf` with `pdflatex`.

---

## Quickstart

```bash
# 1. Install Node dependencies
npm install

# 2. Rebuild Dannie_Jacob_Resume.pdf from data.yaml (requires uv + pdflatex)
npm run sync:resume

# 3. Start local dev server
npm run dev
```

Open `http://localhost:5173` (or `http://localhost:5173/?debug=true` to launch the Fluid Lab `lil-gui` overlay).

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Sync `Dannie_Jacob_Resume.pdf`, run `tsc -b`, and bundle production `dist/` |
| `npm run preview` | Preview production `dist/` locally |
| `npm run typecheck` | Run strict `tsc --noEmit` check |
| `npm run sync:resume` | Render `data.yaml` → LaTeX → `public/assets/Dannie_Jacob_Resume.pdf` |
| `npm run generate:assets` | Regenerate procedural aerospace hero & schematic `.webp` assets |
| `npm run test:unit` | Run Vitest unit and component tests |
| `npm run test:e2e` | Run headless Chrome WebGL2 E2E verification against `dist/` |
| `npm test` | Run both `test:unit` and `test:e2e` |

---

## Documentation

- [Architecture, Design System & Implementation Plan](docs/ARCHITECTURE_AND_PLAN.md)
- [WebGL2 Navier-Stokes Fluid Engine Reference](docs/WEBGL_FLUID_ENGINE.md)
- [WebGL Fluid UI & AI Design Taste Trade Study](docs/WEBGL_FLUID_UI_TRADE_STUDY.md)
- [Content, Resume PDF & Asset Replacement Guide](docs/CONTENT_AND_ASSETS_GUIDE.md)
- [Testing & Verification Guide](docs/TESTING_AND_VERIFICATION.md)
