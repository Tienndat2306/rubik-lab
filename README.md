# Cube Lab

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6e9f18?logo=vitest&logoColor=white)](https://vitest.dev/)

An interactive, **100% client-side 3×3 Rubik's Cube solver, 3D visualizer, beginner learning hub, and speedcubing practice timer** built with React, TypeScript, and Three.js.

Cube Lab runs entirely in the browser with no backend required—offloading Kociemba two-phase solving and 7-stage Layer-by-Layer solving to a dedicated Web Worker to keep the UI and 3D animations responsive.

![Cube Lab — 3D Beginner Solver (Dark Mode)](docs/screenshots/solve-3d-dark.png)

---

## Screenshots

| 3D Solver — Dark Mode | 3D Solver — Light Mode |
|---|---|
| ![3D Solver Dark](docs/screenshots/solve-3d-dark.png) | ![3D Solver Light](docs/screenshots/solve-3d-light.png) |

| 2D Color Input & Validation | Speedcubing Practice Timer |
|---|---|
| ![Color Input](docs/screenshots/input-dark.png) | ![Practice Timer](docs/screenshots/practice-dark.png) |

| Beginner Formulas & Live 3D Sandbox |
|---|
| ![Formulas Guide](docs/screenshots/guide-dark.png) |

---

## Key Features

### 1. Interactive 2D Color Input & Physical Validation
- Paint all 54 facelets on an interactive 2D cross net with click-and-drag support and locked center tiles.
- Real-time color counters (`9/9` per face), keyboard brush selection (`1`–`6`), random scramble generator, and **Undo / Redo** history (`Ctrl+Z` / `Ctrl+Y`).
- Full Rubik's Cube physical invariant validation before solving:
  - Exact color counts (9 per color)
  - Valid, non-duplicate corners (8) and edges (12)
  - Corner twist invariant (`sum % 3 === 0`), edge flip invariant (`sum % 2 === 0`), and permutation parity check

### 2. Dual Solving Modes (Web Worker)
- **Beginner Mode (Layer-by-Layer — 7 Stages):** Solves the cube step-by-step through *White Cross → White Corners → Middle Layer → Yellow Cross → Align Yellow Edges → Position Yellow Corners → Orient Yellow Corners*, complete with stage progress in the sidebar, active formula chips, and beginner-friendly explanations.
- **Kociemba Mode (Fast Optimal — ~20 Moves):** Uses the Two-Phase Kociemba algorithm (`cubejs`) to compute near-optimal short solutions in milliseconds after table initialization.
- Switch between Beginner and Kociemba directly from either the input screen or the solution viewer.

### 3. Smooth 3D & 2D Step-by-Step Playback
- Interactive 3D cube powered by `@react-three/fiber` and `@react-three/drei` with orbit controls and smooth eased layer rotations (lazy-loaded via `React.lazy` for fast initial page loads).
- Toggle seamlessly between **3D** and **2D** views, adjust animation speed (**Slow / Normal / Fast**), autoplay, or jump to any move via the auto-scrolling **Move List** and **Stepper** bar.

### 4. Practice Timer (Speedcubing Mode)
- Generates standard 20-move scrambles (avoiding redundant same-face and same-axis repeats) with a live 2D scramble preview.
- High-precision `Spacebar` / button timer (`0.01s` accuracy) with persistent `localStorage` history and automatic **PB (Personal Best)**, **Ao5**, and **Ao12** statistics.

### 5. Beginner Formulas & Rules Guide
- Built-in learning tab covering cube anatomy, standard orientation, WCA move notation, the 7-stage roadmap, and the 7 core beginner formulas—each with a **Live 3D Simulation** button.

### 6. Dark / Light Themes & Bilingual UI (VI / EN)
- Dual-theme design system (`dark` and `light` modes) and instant **Vietnamese / English (`VI` / `EN`)** language switching directly from the top bar, both persisted automatically in `localStorage`.

---

## Architecture

```text
┌──────────────────────────── Browser (100% Client-Side) ────────────────────────────┐
│                                                                                    │
│  React UI (Dark / Light Theme)                                                     │
│  ├── Input Mode     : CubeNet2D (editable) + Palette + Undo/Redo + validate.ts     │
│  ├── Solve Mode     : Lazy Cube3D (Three.js) / CubeNet2D + StepCard + Stepper      │
│  ├── Practice Mode  : WCA Scramble + Spacebar Timer + PB / Ao5 / Ao12              │
│  └── Guide Mode     : Rules, WCA Notation, 7 Formulas + Live 3D Sandbox            │
│            │ 54-char facelet string + solverMode      ▲ SolutionResult             │
│            ▼                                          │ (moves, steps, stages)     │
│  useSolver ── postMessage ──▶ solver.worker.ts ───────┤                            │
│                                 ├── beginner.ts (7-stage Layer-by-Layer)           │
│                                 └── cubejs (Kociemba Two-Phase)                    │
│                                                                                    │
└────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| 3D Rendering | Three.js, `@react-three/fiber`, `@react-three/drei` |
| Solver Engine | `cubejs` (Kociemba Two-Phase) + Custom 7-stage Beginner solver in Web Worker |
| Testing & Linting | Vitest, Oxlint |
| Deployment | Static SPA (Vercel / Netlify / Cloudflare Pages) |

---

## Getting Started

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Installation & Development

```bash
git clone https://github.com/Tienndat2306/rubik-lab.git
cd rubik-lab
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local Vite development server |
| `npm test` | Run Vitest unit tests (validation, move inversion, Kociemba & 30-scramble Beginner suite) |
| `npm run build` | Type-check with `tsc -b` and build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across the codebase |

---

## Project Structure

```text
src/
├── main.tsx                    # Entry point
├── App.tsx                     # Root state, theme, solver orchestration, shortcuts
├── index.css                   # Design tokens (dark/light) & responsive layout
├── types/
│   └── cubejs.d.ts             # TypeScript declarations for cubejs
├── cube/
│   ├── facelets.ts             # Face types, standard color palette, cell helpers
│   ├── geometry.ts             # 54-facelet to 3D cubelet mapping & move parser
│   ├── moves.ts                # applyMove, invert, buildStates, WCA scramble generator
│   ├── notation.ts             # WCA move notation descriptions
│   ├── validate.ts             # Physical cube validation & parity checks
│   ├── solution.ts             # Shared SolutionResult / Stage / Step types
│   ├── beginner.ts             # 7-stage Layer-by-Layer beginner solver
│   ├── solver.worker.ts        # Background Web Worker for Kociemba & Beginner modes
│   └── cube.test.ts            # Unit test suite
├── hooks/
│   └── useSolver.ts            # Promise-based React hook wrapping solver.worker.ts
└── components/
    ├── TopBar.tsx              # Navigation tabs, solver status badge, theme toggle
    ├── Sidebar.tsx             # Process/stage tree, notation legend, progress bar
    ├── Palette.tsx             # 6-color brush selector with live counts
    ├── CubeNet2D.tsx           # Interactive & read-only 2D SVG cube net
    ├── Cube3D.tsx              # Animated Three.js 3D cube (lazy-loaded)
    ├── ValidationPanel.tsx     # Solver mode picker, undo/redo, validation alerts
    ├── StepCard.tsx            # Active move card with formula chip & explanation
    ├── MoveList.tsx            # Stage-grouped, auto-scrolling move list
    ├── Stepper.tsx             # Interactive bottom step progress bar
    ├── PracticeView.tsx        # Scramble generator, Spacebar timer, stats & history
    └── GuideView.tsx           # Beginner rules, notation & interactive 3D formulas
```

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
|---|---|---|
| Input Mode | `1` – `6` | Select brush color (`U`, `R`, `F`, `D`, `L`, `B`) |
| Input Mode | `Ctrl+Z` / `Ctrl+Y` | Undo / Redo facelet color edits |
| Solve Mode | `←` / `→` | Previous / Next move |
| Practice Mode | `Space` | Start / Stop speedcubing timer |

---

## Cube Conventions

- **Face order (54-char Kociemba string):** `U` (0–8), `R` (9–17), `F` (18–26), `D` (27–35), `L` (36–44), `B` (45–53).
- **Standard orientation:** White center on **Up (`U`)**, Green center on **Front (`F`)**, Red on **Right (`R`)**, Yellow on **Down (`D`)**, Orange on **Left (`L`)**, Blue on **Back (`B`)**.
- **WCA Notation:** `R` = 90° clockwise looking directly at the face; `R'` = 90° counter-clockwise; `R2` = 180°.

---

## Deployment

Cube Lab compiles to a static site in `dist/` and requires no server or environment variables.

- **Vercel / Netlify / Cloudflare Pages:**
  - Connect your GitHub repository
  - **Framework Preset:** `Vite`
  - **Build Command:** `npm run build`
  - **Output Directory:** `dist`

---

## License

This project is open source and available under the [MIT License](https://opensource.org/licenses/MIT).
