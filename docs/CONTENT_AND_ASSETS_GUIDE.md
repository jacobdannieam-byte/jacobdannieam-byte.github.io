# Content, Resume PDF & Asset Replacement Guide

All portfolio copy, media paths, and resume data are structured cleanly so swapping in real photography, renders, CAD screenshots, or updated resume bullets requires zero layout code changes.

---

## 1. Replacing Hero Images (`hero-base.webp` & `hero-reveal.webp`)

Both hero textures live in `public/assets/`:

- `public/assets/hero-base.webp` (`1920×1080`+): Top matte surface layer visible at rest.
- `public/assets/hero-reveal.webp` (`1920×1080`+): Revealed layer exposed inside the fluid wake.

### Composition Tips
- Keep the **aspect ratio and subject framing identical** between `hero-base.webp` and `hero-reveal.webp` so the vehicle/portrait aligns pixel-for-pixel as the liquid edge sweeps across.
- Keep the **bottom-left quadrant relatively dark/quiet** so the editorial `DANNIE JACOB` display typography remains high-contrast.
- WebGL's `getCoverUv` automatically crops and centers both images across `16:9`, `21:9` ultrawide, and `9:16` mobile viewports.

To regenerate the procedural aerospace waverider + Schlieren shockwave placeholders at any time:
```bash
npm run generate:assets
```

---

## 2. Replacing Project Schematics (`public/assets/projects/`)

Each of the 6 engineering dossiers in `src/data/portfolio.ts` points to a local WebP asset:

| Project Code | Current Asset | Suggested Final Media |
| :--- | :--- | :--- |
| `01` | `public/assets/projects/01-hypersonic.webp` | Post-shock $T_{tr}/T_{vib}$ relaxation & species plot |
| `02` | `public/assets/projects/02-rocketry.webp` | IREC recovery bay CAD render or ejection ground-test photo |
| `03` | `public/assets/projects/03-rescuehawk.webp` | Isaac Sim RTX LiDAR SLAM capture or hardware quadcopter photo |
| `04` | `public/assets/projects/04-dronehacks.webp` | Scaniverse course point-cloud / Pegasus gate traversal frame |
| `05` | `public/assets/projects/05-scudem.webp` | SCUDEM XI coupled ODE phase plot / socket CAD concept |
| `06` | `public/assets/projects/06-bootloader.webp` | QEMU ARM64 serial UART / boot memory layout capture |

Search `TODO_ASSET` in `src/data/portfolio.ts` to locate every pending external repository link, LinkedIn URL, or media placeholder slot.

---

## 3. Updating Portfolio Content (`src/data/portfolio.ts`)

`src/data/portfolio.ts` exports strongly typed arrays and objects:
- `PROJECTS`: Controls Section 02 Bento cards, category filter counts, and `ProjectModal` case-study fields (`problemStatement`, `engineeringApproach`, `keyMetrics`, `equationsOrArchitecture`, `stack`, `links`).
- `HARDWARE_AND_FIELDCRAFT` & `ACADEMIC_AND_HONORS`: Controls Section 03 columns.
- `TECH_STACK_MATRIX`: Controls Section 04's 4-column capability matrix (clicking tools cross-filters Section 02 via `stackItemMatchesProject`).
- `CONTACT_PROFILE`: Controls Navbar/Footer links (`email`, `githubUrl`, `linkedinUrl`, `resumePdfUrl`).

---

## 4. Updating & Rebuilding `Dannie_Jacob_Resume.pdf`

Your single-source-of-truth resume lives in `data.yaml` (with section filtering in `resume.view.yaml`) and compiles through `src/render/latex_renderer.py`:

```bash
npm run sync:resume
```

This runs:
1. `uv run` -> `src/render/__init__.py` -> `.build/resume/resume.tex`
2. `pdflatex -interaction=nonstopmode -halt-on-error` -> `.build/resume/resume.pdf`
3. Copies `.build/resume/resume.pdf` -> `public/assets/Dannie_Jacob_Resume.pdf`

Running `npm run build` automatically executes `npm run sync:resume` before bundling Vite into `dist/`.
