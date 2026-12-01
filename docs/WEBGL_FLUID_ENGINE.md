# WebGL2 Navier-Stokes `FluidRevealEngine` Reference

The signature hero interaction is powered by a zero-dependency WebGL2 solver in `src/engine/FluidRevealEngine.ts`, completely decoupled from React state so the animation loop runs at 60–120 FPS with zero component re-renders.

---

## 1. WebGL2 Context & FBO Allocation

- **Context options:** `{ alpha: false, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false }`.
- **Required extension:** `EXT_color_buffer_float` (optional `OES_texture_float_linear` for bilinear interpolation; falls back to `NEAREST` if unavailable).
- **Format probing (`resolveRenderableFormat`):** Probes `RG16F` (velocity) and `R16F` (pressure, curl, divergence) via `gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE`, falling back automatically to `RGBA16F` if a GPU driver requires 4-channel float FBOs.
- **Graceful Degradation:** If `webgl2` or `EXT_color_buffer_float` is missing (or `?fallback=canvas2d` is set), `FluidRevealEngine.createWithFallback` instantiates `Canvas2DFallbackEngine` using viscous trail nodes and an offscreen `destination-in` alpha mask.

### Framebuffer Topology

| Buffer | Type | Preferred Format | Resolution | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `velocity` | `DoubleFBO` | `RG16F` | `simResolution` aspect-scaled (`205×128` at `16:10`) | 2D Eulerian velocity field $\mathbf{u} = (u_x, u_y)$ |
| `density` | `DoubleFBO` | `RGBA16F` | `dyeResolution` aspect-scaled (`820×512` at `16:10`) | Scalar reveal mask concentration $d \in [0, 1.35]$ |
| `pressure` | `DoubleFBO` | `R16F` | `simResolution` | Scalar pressure field $p$ |
| `curlFbo` | `FBO` | `R16F` | `simResolution` | Scalar vorticity $\omega = \nabla \times \mathbf{u}$ |
| `divergenceFbo` | `FBO` | `R16F` | `simResolution` | Velocity divergence $\nabla \cdot \mathbf{u}$ |

> **Important `UNPACK_FLIP_Y_WEBGL` Hygiene:** WebP hero textures (`hero-base.webp` and `hero-reveal.webp`) are uploaded with `gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)` and immediately reset to `false` so simulation FBOs never flip orientation.

---

## 2. Per-Frame 8-Pass Simulation Pipeline

On each `requestAnimationFrame(now)`, time delta is clamped (`dt = Math.min((now - lastTime) / 1000, 0.0166)`):

1. **Input Splatting (`splat.frag.glsl`):**
   - Pointer deltas are sub-stepped via `computeSplatSubsteps` (`maxStepDist = 0.012`, `maxSteps = 8`) so rapid flicks inject continuous ribbons rather than dotted trails.
   - Velocity is clamped to `[-10000, 10000]` and density dye is clamped to `1.35` so trails always dissipate organically in `~1.5–2.5s`.
   - When `ambientMotion` is enabled and the pointer has been idle for `>2.8s`, a gentle figure-8 streamline sustains subtle flow around the vehicle nosecone.
2. **Curl (`curl.frag.glsl`):** Computes $\omega = \frac{1}{2}\left(\frac{\partial v_y}{\partial x} - \frac{\partial v_x}{\partial y}\right)$.
3. **Vorticity Confinement (`vorticity.frag.glsl`):** Computes normalized $|\nabla |\omega||$ and adds a swirl restoring force scaled by `curl` (`22.0`) and `dt`.
4. **Divergence (`divergence.frag.glsl`):** Computes $\nabla \cdot \mathbf{u}$ with solid-wall reflection boundary conditions at UV edges `[0, 1]`.
5. **Pressure Decay + Jacobi Solve (`clear.frag.glsl` + `pressure.frag.glsl`):**
   - Multiplies `pressure` by `pressureDecay` (`0.8`) **once** before the Jacobi loop.
   - Runs `pressureIterations` (`18`) Jacobi ping-pong passes solving $\nabla^2 p = \nabla \cdot \mathbf{u}$.
6. **Gradient Subtraction (`gradSubtract.frag.glsl`):** Projects $\mathbf{u} \leftarrow \mathbf{u} - \frac{1}{2}\nabla p$ to enforce incompressibility ($\nabla \cdot \mathbf{u} = 0$).
7. **Semi-Lagrangian Advection (`advection.frag.glsl`):**
   - Backtraces `coord = clamp(vUv - dt * vel * uTexelSize, 0.0, 1.0)` for `velocity`, then `density`.
   - Applies frame-rate-independent dissipation `pow(uDissipation, uDt * 60.0)` so 60Hz, 120Hz, and 144Hz displays decay at the exact same physical rate.
8. **Dual-Layer Composite (`composite.frag.glsl`):**
   - Computes aspect-preserving `getCoverUv` coordinates for both `uBaseImage` and `uRevealImage`.
   - **Dimensional Normalization:** Multiplies raw velocity by `uSimTexelSize` and clamps to `[-1.2, 1.2]` before scaling by `uDistortion` (`0.018`), converting sim-texels/sec into normalized UV displacement.
   - Applies `mask = smoothstep(uMaskThresholdLow, uMaskThresholdHigh, d)` with subtle RGB chromatic shear (`0.85 / 1.00 / 1.15`) and a Schlieren-cyan + Mach-orange specular boundary sheen (`uEdgeGlow`).

---

## 3. Tunable Parameter Reference (`FluidConfig`)

Activate the live `lil-gui` **Fluid Lab** via `?debug=true` in the URL or by clicking the `Fluid Lab` button in the HUD / Navbar (loaded asynchronously via dynamic `import('lil-gui')`).

| Parameter | Default | Role |
| :--- | :--- | :--- |
| `simResolution` | `128` | Base velocity/pressure grid resolution (aspect-scaled) |
| `dyeResolution` | `512` | Base reveal mask grid resolution |
| `velocityDissipation` | `0.97` | Per-60Hz-frame momentum retention |
| `densityDissipation` | `0.965` | Per-60Hz-frame reveal trail retention |
| `curl` | `22.0` | Vorticity confinement eddy strength |
| `splatRadius` | `0.0032` | Normalized Gaussian splat radius |
| `splatForce` | `4800` | Cursor delta multiplier for injected velocity |
| `pressureIterations` | `18` | Jacobi solver iteration count |
| `pressureDecay` | `0.8` | Pre-solve pressure damping factor |
| `distortion` | `0.018` | UV refraction strength on reveal layer |
| `maskThresholdLow` | `0.08` | `smoothstep` lower density cutoff |
| `maskThresholdHigh` | `0.45` | `smoothstep` upper density cutoff |
| `edgeGlow` | `0.06` | Specular sheen intensity along fluid boundary |
| `debugMode` | `0` | `0` Composite, `1` Density Mask, `2` Velocity Field, `3` Curl |
| `ambientMotion` | `true` | Gentle idle streamline when pointer is inactive |

---

## 4. Lifecycle, Performance & Accessibility

- **DPR Capping:** `capDpr(window.devicePixelRatio, 2)` prevents runaway fragment counts on high-DPI displays.
- **Viewport Auto-Pause:** `useIntersectionObserver` pauses the `requestAnimationFrame` loop immediately when the hero scrolls out of view or `document.hidden` is true.
- **Direct-Ref HUD Updates:** Live cursor coordinates `[x, y]` and Mach speed update DOM `textContent` via refs, avoiding React state churn.
- **React StrictMode Cleanup:** `FluidRevealEngine.destroy()` cancels RAF, removes `pointermove`/`touchmove`/`resize` listeners, and deletes every allocated WebGL texture, framebuffer, program, shader, buffer, and VAO.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Disables the simulation loop and exposes an accessible `"Switch View"` button to crossfade cleanly between matte carbon and Schlieren X-ray layers.
