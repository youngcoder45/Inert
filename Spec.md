# Technical Specification: Physics Engine & CSS Baker

## 1. Verlet Integrator (`src/engine/verlet.ts`)
Each body stores current and previous positions instead of explicit velocity:

$$x_{t+\Delta t} = x_t + (x_t - x_{t-\Delta t}) \cdot d + a_x \cdot \Delta t^2$$

Where:
- $d$ = `damping` (e.g., `0.85`–`0.98`, mapped inversely from UI friction slider)
- $a_x, a_y$ = accumulated force divided by `mass` (`gravity`, `spring`, `repel`)
- Fixed timestep: $\Delta t = 1/60 \approx 0.01667\text{s}$

### Forces
1. **Anchor Spring:** Pulls card $i$ back toward its resting origin $(x_0, y_0)$:
   $$F_{\text{spring}} = -k \cdot (x_i - x_0)$$
2. **Gravity:** Constant downward acceleration applied as $(0, g \cdot m)$.
3. **Neighbor Repel / Collision:**
   - **Circle mode:** If distance $r < r_i + r_j$, push both apart proportionally to inverse mass.
   - **AABB mode:** Compute overlap on X and Y axes; resolve along minimum penetration axis (MTV).

---

## 2. Trajectory Recording (`sampler.ts`)
- Recording starts automatically when the user releases a dragged card (or clicks **Record / Trigger Impulse**).
- Capture snapshots every frame (`t = frame / totalFrames * 100%`):
  ```ts
  interface SamplePoint {
    t: number;     // milliseconds from release
    x: number;     // deltaX from resting anchor (px)
    y: number;     // deltaY from resting anchor (px)
    r: number;     // optional tilt/rotation (deg)
  }
  ```
- **Auto-Stop Condition:** Stop recording when max velocity across all bodies drops below `0.15px/frame` for 10 consecutive frames, or after `maxDuration = 2500ms`.

---

## 3. Curve Simplification & Fidelity Dial (`baker.ts`)
Given a raw 60fps sample array of length $N$:
1. **Ramer-Douglas-Peucker (RDP):** Recursively discard points whose perpendicular distance to the line segment between endpoints is below tolerance $\epsilon$.
2. **Fidelity Dial Mapping:**
   - User slides **Fidelity** from `4` to `60` keyframes.
   - Binary-search (or directly downsample + RDP) to match the target keyframe count while always preserving `0%`, peak overshoot extrema, and `100%`.
3. **Collinear Segment Merging:** Merge consecutive keyframes where slope change $|\Delta v| < 0.05$.

---

## 4. Code Emitters

### A. Pure CSS `@keyframes`
```css
@keyframes card-b-recoil {
  0% { transform: translate3d(0px, 0px, 0); }
  18% { transform: translate3d(14.2px, -5.8px, 0); }
  46% { transform: translate3d(-4.1px, 1.9px, 0); }
  74% { transform: translate3d(1.2px, -0.4px, 0); }
  100% { transform: translate3d(0px, 0px, 0); }
}

.card-b.is-recoil {
  animation: card-b-recoil 680ms cubic-bezier(0.22, 1.4, 0.36, 1) both;
}
```

### B. `prefers-reduced-motion` Toggle
When checked, append:
```css
@media (prefers-reduced-motion: reduce) {
  .card-b.is-recoil {
    animation: none;
    transform: translate3d(0, 0, 0);
  }
}
```

### C. WAAPI Emitter (~12 lines)
```js
el.animate([
  { transform: 'translate3d(0px, 0px, 0)' },
  { transform: 'translate3d(14.2px, -5.8px, 0)', offset: 0.18 },
  { transform: 'translate3d(0px, 0px, 0)' }
], { duration: 680, easing: 'cubic-bezier(0.22, 1.4, 0.36, 1)', fill: 'both' });
```