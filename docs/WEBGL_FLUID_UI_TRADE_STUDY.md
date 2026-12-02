# Trade Study: Interactive WebGL Fluid UI Patterns & AI Design Taste Engineering

**Document Type:** Engineering & Design Trade Study
**Scope:** Real-time browser fluid simulation architectures, production UI reference benchmarks, visual craft guidelines, and Antigravity customization strategies for encoding design philosophy and taste.
**Related Reference:** [WebGL2 Navier-Stokes Fluid Engine Reference](./WEBGL_FLUID_ENGINE.md)

---

## 1. Executive Summary

Interactive GPU-accelerated fluid simulations have become a signature technique for high-craft creative studios and technical portfolios. However, poorly integrated fluid canvases frequently degrade typography legibility, spike mobile GPU/battery usage, or read as generic visual gimmicks.

This trade study evaluates:
1. **Production benchmarks & open-source fluid solvers** across WebGL, WebGL2, and WebGPU.
2. **Architectural trade-offs** across five fluid UI paradigms (from raw dye/smoke canvases to refractive post-processing and 3D particle solvers).
3. **Visual integration principles** that distinguish refined editorial craft from visual noise.
4. **Antigravity customization patterns (Skills, Rules, and Plugins)** to systematically encode design taste and prevent generic AI-generated UI output.

**Primary Finding:** For portfolio and editorial web interfaces, a **2D Eulerian Navier-Stokes velocity field driving a dual-layer reveal mask and subtle UV refraction** (paired with a Canvas2D/reduced-motion fallback, as implemented in `src/engine/FluidRevealEngine.ts`) provides the strongest balance of tactile responsiveness, 60–120 FPS performance, browser compatibility, and typographic legibility.

---

## 2. Reference Landscape & Benchmarks

### 2.1 Production Websites & Creative Studios

These live sites demonstrate how real-time fluid physics can elevate brand identity without overpowering usability:

| Site / Studio | Direct URL | Fluid / Shader Pattern | Key Design Takeaway |
| :--- | :--- | :--- | :--- |
| **BlueYard Capital** | https://blueyard.com | Interactive WebGL fluid orb and reactive mouse fluid physics (built by Unseen Studio). | Pairs tactile WebGL motion with disciplined, minimalist editorial typography and generous whitespace. |
| **Unseen Studio** | https://unseen.co | Liquid distortion shaders and cursor-driven fluid transitions across media reveals. | Uses fluid dynamics as a *lens* for transitions and hover states rather than a distracting full-screen gimmick. |
| **Lusion** | https://lusion.co | Real-time WebGL physics, viscous liquid/blob morphing, and interactive particle environments. | Tight coupling between scroll choreography, lighting, and physical inertia creates cohesive art direction. |
| **Hatom** | https://www.hatom.com/ | Interactive WebGL fluid shader background responding directly to cursor velocity behind product UI. | Demonstrates how a dark, high-contrast fluid canvas can sit beneath modern SaaS/Web3 layout grids. |
| **Active Theory / AT Lab** | https://activetheory.net <br> https://atlab.io | Custom WebGL engine (*Hydra*) combining fluid/particle displacement with spatial scene transitions. | Shows the value of treating the canvas as an integrated spatial layer rather than an isolated hero widget. |
| **Ferris Rafauli** | https://ferrisrafauli.com | Subtle dark smoke/fluid cursor trails over luxury architectural photography. | Restraint matters: desaturating and darkening the dye turns an aggressive effect into atmospheric polish. |

### 2.2 Open-Source Demos & Technical Solvers

These standalone browser implementations expose the underlying GPU algorithms that power most production fluid sites:

| Project / Author | Direct URL | Algorithm / Stack | Relevance to Trade Study |
| :--- | :--- | :--- | :--- |
| **Pavel Dobryakov — WebGL Fluid Simulation** | https://paveldogreat.github.io/WebGL-Fluid-Simulation/ <br> Source: https://github.com/PavelDoGreat/WebGL-Fluid-Simulation | 2D Eulerian Navier-Stokes (Jacobi pressure solve, vorticity confinement, semi-Lagrangian advection) in WebGL/WebGL2. | The gold-standard open-source baseline; directly inspires or underpins most cursor-reactive fluid sites on the web. |
| **OGL — Fluid Distortion Post-Processing** | https://oframe.github.io/ogl/examples/?src=post-fluid-distortion.html | Lightweight WebGL fluid velocity buffer fed into a screen-space UV refraction pass. | Best reference for tasteful UI integration: warps underlying imagery like liquid glass without injecting neon smoke. |
| **Evan Wallace — WebGL Water** | http://madebyevan.com/webgl-water/ | 2D heightfield water surface simulation with raytraced caustics and refraction. | Ideal when a literal water-surface ripple aesthetic is desired over gaseous/viscous flow. |
| **David Li — Fluid Particles (3D PIC/FLIP)** | http://david.li/fluid/ <br> Archive: https://experiments.withgoogle.com/fluid-particles | 3D GPU-accelerated PIC/FLIP particle fluid with spherical ambient occlusion. | Demonstrates tactile 3D liquid volume behavior, though significantly heavier than 2D Eulerian grids. |
| **haxiomic — GPU Fluid Experiments** | https://haxiomic.github.io/GPU-Fluid-Experiments/html5/ | 2D Navier-Stokes flow field with GPU particle advection and pressure visualization. | Useful reference for visualizing streamlines, velocity fields, and flow telemetry overlays. |
| **matsuoka-601 — WebGPU Fluid Simulations** | https://github.com/matsuoka-601 | Large-scale 3D SPH / PBD particle simulations (*WebGPU-Ocean*, *Splash*, *Particles4All*) via WebGPU compute shaders. | Benchmark for next-generation browser physics; currently limited by uneven WebGPU support across older browsers/mobile devices. |

---

## 3. Technical Architecture Trade Study

### 3.1 Candidate Architectures

1. **Option A — 2D Navier-Stokes Dye / Smoke Canvas:** Renders colored dye splats directly to the background (e.g., PavelDoGreat default, Ferris Rafauli, Hatom).
2. **Option B — 2D Navier-Stokes Velocity Refraction & Dual-Layer Reveal:** Feeds velocity and density FBOs into a composite shader that refracts UV coordinates and blends two curated art layers (e.g., OGL distortion, Unseen Studio, and this project's `FluidRevealEngine`).
3. **Option C — 2D Heightfield / Shallow-Water Ripple Solver:** Solves wave propagation on a 2D surface mesh/texture with specular caustics (e.g., Evan Wallace).
4. **Option D — 3D Particle Fluid (PIC/FLIP, SPH, PBD via WebGL2/WebGPU):** Simulates tens or hundreds of thousands of volumetric particles in 3D space (e.g., David Li, matsuoka-601, Lusion).
5. **Option E — Canvas2D / CSS Static Fallback:** Viscous trail mask on a 2D canvas or static accessible layer toggle (`Canvas2DFallbackEngine` / `prefers-reduced-motion`).

### 3.2 Evaluation Matrix

*Scoring scale: 1 (Poor) to 5 (Excellent).*

| Criterion | Weight | Opt A: 2D Dye/Smoke | Opt B: 2D Reveal + Refraction | Opt C: Heightfield Water | Opt D: 3D Particle (WebGPU/GL) | Opt E: Canvas2D / Static |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Aesthetic Distinctiveness & Craft** | 25% | 3 | **5** | 4 | 5 | 2 |
| **UI & Typography Legibility** | 20% | 2 | **5** | 3 | 3 | 5 |
| **Runtime Performance (60–120 FPS)** | 20% | 4 | **5** | 4 | 2 | 5 |
| **Cross-Browser & Mobile Compatibility** | 15% | 5 | **5** | 4 | 2 | 5 |
| **Implementation & Maintenance Cost** | 10% | 4 | **4** | 3 | 1 | 5 |
| **Accessibility & Graceful Degradation** | 10% | 3 | **4** | 3 | 2 | 5 |
| **Weighted Total** | **100%** | **3.45** | **4.80** | **3.60** | **2.85** | **4.15** |

### 3.3 Selection Rationale

* **Winner — Option B (2D Velocity Refraction & Dual-Layer Reveal) paired with Option E (Canvas2D / Reduced-Motion Fallback):**
  * Delivers distinctive, physically grounded aerodynamics/fluid feel at low grid resolutions (`128` base simulation grid, `512` dye mask) with zero external 3D engine weight.
  * Preserves crisp UI contrast because the fluid reveals intentional artwork (matte surface → Schlieren/schematic layer) rather than spraying arbitrary color under text.
  * Easily satisfies accessibility and hardware resilience requirements when paired with automatic WebGL2 extension probing (`EXT_color_buffer_float`), DPR capping (`<= 2`), offscreen `IntersectionObserver` pausing, and `prefers-reduced-motion` static controls.
* **Why Option A loses:** High risk of looking like an unmodified demo template unless heavily restrained in palette and opacity.
* **Why Option D loses for portfolio UI:** Impressive in isolated R&D showcases, but WebGPU coverage gaps, shader complexity, and mobile thermal throttling make it risky as a primary landing-page interaction.

---

## 4. Visual Craft Guidelines for Fluid UI

Analysis of award-winning implementations reveals five recurring rules that separate high-taste fluid interfaces from noisy tech demos:

1. **Tone-Match or Refract — Never Rainbow-Spray:** Restrict fluid visuals to either monochromatic/palette-locked dye or pure velocity-driven UV refraction (`uDistortion`) with subtle chromatic shear.
2. **Treat Motion as Physical Inertia:** Clamp time deltas (`dt`), sub-step fast pointer flicks so trails stay continuous ribbons, and use frame-rate-independent dissipation (`pow(dissipation, dt * 60.0)`) so 60Hz, 120Hz, and 144Hz monitors feel identical.
3. **Provide Gentle Idle Life Without Chaos:** A slow, predictable ambient streamline after pointer inactivity signals interactivity immediately without distracting readers.
4. **Protect the Focal Hierarchy:** Keep typography anchored, high-contrast (WCAG AA+), and free from competing motion clutter. Fluid should support the narrative (e.g., aerodynamics/Schlieren flow) rather than obscure it.
5. **Respect User Hardware & Preferences:** Always cap device pixel ratio, pause the RAF loop when scrolled out of view or backgrounded, and honor `prefers-reduced-motion: reduce` with a clean manual toggle.

---

## 5. Encoding Design Taste in Antigravity (AI Customization Trade-Offs)

Achieving consistent visual taste when collaborating with Antigravity models requires moving beyond vague prompts (*"make it modern and beautiful"*) and encoding explicit design philosophy into Antigravity's customization system.

### 5.1 Customization Mechanisms Compared

| Customization Type | Config File / Folder | Activation Scope | Best Use Case for UI Design |
| :--- | :--- | :--- | :--- |
| **Skill** | `skills/<name>/SKILL.md` | **On-Demand** (Progressive disclosure: only `name` + `description` sit in context until activated). | General **design philosophy, aesthetic taste, anti-patterns, typography/color instincts, and visual critique loops**. |
| **Rule** | `AGENTS.md` or `GEMINI.md` | **Always-On** (Hierarchical from working directory up to repo root). | **Project-specific** brand palette, design tokens, CSS/Tailwind conventions, and hard architectural constraints. |
| **Plugin** | `plugins/<name>/plugin.json` | **Bundle** (Toggleable unit packaging Skills, Rules, Hooks, and MCP configs). | Sharing or reusing a complete design toolkit (taste skill + brand rules + Figma/DevTools integrations) across repos. |

### 5.2 Discovery Locations & Precedence

Antigravity automatically discovers customizations from standard paths (project scope overrides global scope on name collisions):

* **Global (applies across all workspaces on your machine):**
  * Skills: `~/.gemini/config/skills/<skill-name>/SKILL.md`
  * Rules: `~/.gemini/config/AGENTS.md` (or `GEMINI.md`)
* **Project-Specific (checked into version control for a single repository):**
  * Skills: `.agents/skills/<skill-name>/SKILL.md`
  * Rules: `AGENTS.md` or `GEMINI.md` at the repo root (or scoped inside a `frontend/` or `src/` subdirectory)

A skill directory supports progressive disclosure so bulky design references do not consume context unnecessarily:

```text
skills/ui-taste/
├── SKILL.md                  # Required: YAML frontmatter + core philosophy & workflow
├── references/               # Optional: palettes.md, typography.md, motion-curves.md
│   ├── palettes.md
│   └── typography.md
└── examples/                 # Optional: curated reference HTML/CSS/React snippets
    └── hero-editorial.tsx
```

### 5.3 Reference `SKILL.md` Template for UI Taste

The YAML `description` field is the trigger mechanism—it tells the model *when* to load the skill.

```markdown
---
name: ui-taste
description: >-
  Use this skill whenever designing, building, or refactoring websites,
  landing pages, web apps, or UI components to ensure distinctive visual
  taste, strong typography, intentional layout, and polished craft.
---

# UI Design Philosophy & Taste

## 1. Commit to an Aesthetic Direction First
Before writing code, define a brief 4-line design direction:
- **Concept & Mood**: Pick a clear lane (e.g., editorial Swiss, warm tactile,
  aerospace telemetry, brutalist luxury) — never "generic modern SaaS."
- **Typography**: Pair an expressive display font with a clean body font.
  Avoid defaulting to Inter/Roboto/system-ui unless strictly utilitarian.
- **Color**: Commit to 1 dominant surface, 1 high-contrast ink, and 1 sharp
  accent. Avoid timid gray-on-gray and cliché purple/indigo gradients.
- **Spatial Rhythm**: Use deliberate whitespace, asymmetry, and clear focal
  hierarchy instead of uniform centered grids.

## 2. Anti-Patterns to Avoid
- Generic hero section (centered headline + subtitle + 2 buttons + 3 identical feature cards).
- Overused glassmorphism, neon glow blobs, or rainbow text gradients.
- Flat, lifeless spacing where every section looks identical in density.
- Unstyled default browser form inputs or cluttered shadows on every box.

## 3. Craft & Micro-Details
- Vary section cadence (full-bleed moments, asymmetric splits, typographic anchors).
- Include purposeful motion: crisp hover states, staggered entrance reveals,
  and natural easing curves (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Ensure WCAG AA contrast, crisp alignment, and clean mobile breakpoints.

## 4. Reference Material
- For curated palettes and font pairings, read [palettes.md](./references/palettes.md).
- For preferred component patterns, inspect [examples/](./examples/).

## 5. Visual Critique Loop
After implementing, review the rendered page and fix anything that looks
generic, cramped, misaligned, or visually monotonous before finishing.
```

### 5.4 Five Principles That Make a Taste Skill Actually Work

1. **Ban Clichés Explicitly:** Listing anti-patterns eliminates generic "AI template" defaults faster than positive adjectives.
2. **Force an Upfront Design Brief:** Requiring the model to declare mood, font pairing, color roles, and layout cadence *before* writing JSX/CSS prevents safe, bland defaults.
3. **Ground Taste in Concrete Examples:** Put 2–3 real CSS token sets, font pairings, and admired layout snippets in `references/` and `examples/`. Concrete code examples anchor model aesthetics far better than abstract prose.
4. **Separate Universal Taste from Brand Rules:** Keep broad craft principles in a global `~/.gemini/config/skills/ui-taste/SKILL.md`, and keep site-specific tokens (e.g., matte carbon surfaces, Schlieren cyan/Mach orange accents, Bento dossier grid rules) in the repository's `AGENTS.md`.
5. **Close the Loop with Visual Inspection & `/learn`:** Pair the skill with live browser inspection (such as `/browser` against the running dev server) to audit contrast, spacing, and motion in the rendered DOM, and use `/learn` after dialing in a strong visual direction to persist those preferences.

---

## 6. Summary Recommendations

| Area | Recommended Action |
| :--- | :--- |
| **Fluid Architecture** | Retain the zero-dependency 2D WebGL2 Navier-Stokes **dual-layer reveal + UV refraction** architecture (`FluidRevealEngine`) with `Canvas2DFallbackEngine` and `prefers-reduced-motion` support. |
| **Visual Benchmarking** | Use **BlueYard Capital** (editorial restraint), **OGL Fluid Distortion** (refractive glass warp), and **Ferris Rafauli** (dark atmospheric trail) as primary visual guardrails when tuning `FluidConfig` in Fluid Lab (`?debug=true`). |
| **AI Design Workflow** | Install a global `ui-taste` skill in `~/.gemini/config/skills/ui-taste/SKILL.md` for reusable craft standards, and optionally pair it with a project-level `AGENTS.md` capturing this portfolio's aerospace design tokens. |
