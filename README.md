# Cursus

Interactive prerequisite graph and schedule planner for the Systems Engineering and Computer Science curriculum at Universidad de los Andes (plan 2026-20).

**Live demo:** https://deozelot.github.io/cursus/

---

## Features

- **Prerequisite graph** — visualise every course as a node; arrows show which courses unlock which.
- **Ancestor / descendant highlighting** — click any course to highlight all of its prerequisites (blue) and all courses that require it (red).
- **Area filtering** — toggle visibility by academic area (e.g. hide all Fundamentals courses to focus on your major).
- **Taken-course tracking** — mark completed courses; the graph dims them and updates available paths.
- **Schedule generator** — given your completed courses, produces an optimised semester-by-semester plan using a greedy critical-path algorithm (configurable credit cap, default 20 cr/semester).
- **Detail panel** — click any course for a sidebar with direct prerequisites, all ancestors, direct dependents, and all descendants with one-click navigation.

---

## Tech stack

| Layer | Library / Tool |
|---|---|
| UI framework | React 18 |
| Language | TypeScript 5 (strict) |
| Build tool | Vite 5 |
| Graph rendering | @xyflow/react 12 |
| Deployment | GitHub Actions → GitHub Pages |

---

## Running locally

```bash
npm install
npm run dev        # dev server at http://localhost:5173
```

```bash
npm run build      # type-check + production build → dist/
npm run preview    # serve the dist/ build locally
```

---

## Project structure

```
cursus/
├── index.html                  # HTML entry point
├── vite.config.ts              # Vite config (base: '/cursus/')
├── tsconfig.json               # TypeScript config (strict, ES2020)
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions: build → GitHub Pages
└── src/
    ├── main.tsx                # React root mount
    ├── index.css               # Global resets + React Flow overrides
    ├── App.tsx                 # Root component: state, layout, sidebar, detail panel
    ├── types/
    │   └── index.ts            # Course, AreaType, CourseNodeData, AREA_META, AREA_ORDER
    ├── data/
    │   └── courses.ts          # 76-course catalogue (Uniandes ISIS 2026-20)
    ├── components/
    │   ├── StudyPlanGraph.tsx  # ReactFlow canvas, semester headers, fit-view logic
    │   └── CourseNode.tsx      # Custom React Flow node (highlight, taken, plan badge)
    └── utils/
        ├── graph.ts            # Traversal (ancestors/descendants), layout, graph builder
        └── scheduler.ts        # Greedy critical-path scheduler
```

---

## Data model

### `Course`

```ts
interface Course {
  id: string;           // same as code, e.g. "ISIS-1221"
  code: string;         // display code
  name: string;         // full course name (Spanish)
  credits: number;
  area: AreaType;
  semester: number;     // suggested semester in the official plan (1–8)
  prerequisites: string[];  // ids of required prior courses
  isElective?: boolean;
}
```

### `AreaType`

Ten academic areas, each with a distinct colour in the UI:

| Value | Label |
|---|---|
| `proyectos` | Proyectos |
| `ciencias` | Ciencias de la Computación |
| `software` | Programación y Software |
| `infraestructura` | Infraestructura |
| `negocios` | Negocios Digitales |
| `datos` | Datos |
| `ia` | Inteligencia Artificial |
| `complemento` | Complemento de Ingeniería |
| `fundamentos` | Fundamentos de Ing. y Ciencias |
| `educacion` | Educación General |

### `ScheduledSemester`

```ts
interface ScheduledSemester {
  semester: number;     // 1-indexed within the generated plan
  courses: Course[];
  totalCredits: number;
}
```

---

## Key modules

### `src/data/courses.ts`

Static array of all 76 courses in the 2026-20 plan. Prerequisites use the primary option when the official plan lists alternatives ("A o B"). Electives are flagged with `isElective: true`.

### `src/utils/graph.ts`

| Export | Description |
|---|---|
| `getAncestors(id, courses)` | DFS upward: returns all transitive prerequisite IDs |
| `getDescendants(id, courses)` | DFS downward via reverse adjacency: returns all transitively dependent IDs |
| `computePositions(courses, opts)` | Maps each course to an `(x, y)` position. Normal mode: x = (semester − 1) × 270px. Plan mode: taken courses go to a dedicated "Tomadas" column at x = −270px; others use their scheduled semester. |
| `buildGraph(...)` | Assembles React Flow `nodes` and `edges` arrays with highlight state, dimming, and edge styling. |

Layout constants: `NODE_WIDTH = 210`, `NODE_HEIGHT = 95`, `COL_WIDTH = 270`, `ROW_HEIGHT = 115`.

### `src/utils/scheduler.ts`

`generatePlan(allCourses, takenIds, maxCredits?)` implements list-scheduling on the prerequisite DAG:

1. Precompute **criticality** for every course = number of transitive descendants (courses on the longest chains score highest).
2. Each round, collect all courses whose prerequisites are satisfied.
3. Sort by criticality (descending), break ties by credits (descending).
4. Greedy knapsack: fill the semester up to `maxCredits` (default 20). If no course fits individually, force the smallest one in.
5. Repeat until all courses are scheduled or an unresolvable cycle is detected.

`buildPlannedSemesterMap(plan)` flattens the result into `Map<courseId, semesterNumber>` for efficient node lookup.

### `src/components/CourseNode.tsx`

Memoised React Flow custom node. Renders three rows: course code + badge (credits / planned semester `Sn` / taken checkmark), course name, and a footer with semester or elective status and prerequisite count. Visual state (border, glow, opacity) is derived purely from the `data` prop — no internal state.

### `src/components/StudyPlanGraph.tsx`

Wraps the ReactFlow canvas inside a `ReactFlowProvider`. Builds semester-header nodes (8 fixed headers in normal mode, or one per planned semester in plan mode). Syncs nodes/edges via `useEffect` when derived state changes, and calls `fitView` on mount and whenever plan mode is toggled.

### `src/App.tsx`

Holds all application state. Derives `ancestors` and `descendants` from `selectedId` via `useMemo`. Passes everything down to `StudyPlanGraph` and the right-side `DetailPanel`. Small UI helpers (`HeaderBtn`, `SectionTitle`, `InfoRow`, `CourseChip`, etc.) are colocated at the bottom of the file.

---

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which:

1. Checks out the repo and installs dependencies with `npm ci`.
2. Runs `npm run build` (`tsc && vite build`) — output goes to `dist/`.
3. Uploads `dist/` as a GitHub Pages artifact.
4. Deploys via `actions/deploy-pages`.

**Required one-time setup:** In the GitHub repo go to **Settings → Pages** and set the source to **GitHub Actions** (not "Deploy from a branch").

The `base: '/cursus/'` in `vite.config.ts` ensures all asset paths are relative to the Pages subdirectory.
