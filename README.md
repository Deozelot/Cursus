# Cursus

Interactive prerequisite graph and schedule planner for the Ingeniería de Sistemas y Computación curriculum at Universidad de los Andes (plan 2026-20).

**Live demo:** https://deozelot.github.io/cursus/

---

## Features

- **Prerequisite graph** — 53 courses rendered as nodes; arrows show which courses unlock which.
- **Ancestor / descendant highlighting** — click any course to highlight all of its prerequisites (blue) and all courses that require it (red), dimming everything else.
- **Area filtering** — toggle visibility per academic area (10 areas total).
- **Search** — filter courses by name or code; unmatched nodes dim instantly.
- **Taken / in-progress tracking** — mark completed or currently enrolled courses; the graph updates available paths and shows state in every node badge.
- **Schedule generator** — given your completed courses, produces an optimised semester-by-semester plan using a greedy critical-path algorithm (configurable credit cap, default 20 cr/sem).
- **Drag-and-drop plan editing** — reorder courses between semesters after generation; prerequisite violations are highlighted in real time.
- **Detail panel** — click any course for a side panel with all prerequisites and dependents, marking direct relations with a "directo" badge and supporting one-click navigation.
- **PDF export** — export the generated plan as a formatted A4 PDF.
- **Keyboard shortcuts** — `F` fit view · `+`/`-` zoom · `0` reset · `?` show shortcut overlay.
- **Light / dark mode** — persisted per user.
- **Persistent state** — selections, taken courses, area filters, credit cap, and plan are stored in `localStorage`.

---

## Tech stack

| Layer | Library / Tool |
|---|---|
| UI framework | React 18 |
| Language | TypeScript 5 (strict) |
| Build tool | Vite 5 |
| Graph rendering | @xyflow/react 12 |
| Icons | lucide-react |
| PDF generation | jsPDF |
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
├── index.html
├── public/
│   └── cursus-icon.svg             # SVG favicon
├── .github/workflows/deploy.yml    # CI: build → GitHub Pages
└── src/
    ├── main.tsx
    ├── index.css                   # CSS tokens, global styles, light-mode overrides
    ├── App.tsx                     # Root: all state, layout orchestration
    │
    ├── types/
    │   └── index.ts                # Course, AreaType, CourseNodeData, AREA_META, AREA_ORDER
    │
    ├── data/
    │   └── courses.ts              # 53-course catalogue (Uniandes ISIS 2026-20)
    │
    ├── hooks/
    │   ├── usePersistedState.ts    # Generic useState + localStorage sync
    │   └── useWindowWidth.ts       # Responsive breakpoint helper
    │
    ├── utils/
    │   ├── graphTraversal.ts       # getAncestors / getDescendants (DFS on prereq DAG)
    │   ├── graphLayout.ts          # Layout constants, computePositions, buildGraph
    │   ├── courseNodeStyle.ts      # resolveNodeStyle — pure visual-state resolver
    │   ├── planColors.ts           # PLAN_SEM_COLORS palette + planSemColor helper
    │   ├── scheduler.ts            # Greedy critical-path schedule generator
    │   └── pdfExport.ts            # jsPDF plan export
    │
    └── components/
        ├── graph/
        │   ├── Graph.tsx           # ReactFlowProvider wrapper (public entry point)
        │   ├── GraphCanvas.tsx     # Full canvas: nodes, edges, keyboard shortcuts, minimap
        │   ├── GraphDecorations.tsx # Lane nodes, header nodes, ghost/placeholder nodes
        │   └── CourseNode.tsx      # Memoised custom React Flow node
        │
        ├── layout/
        │   ├── Header.tsx          # Top bar: brand, contextual status, action buttons
        │   ├── Sidebar.tsx         # Left panel: search, plan view, filters, stats
        │   ├── DetailPanel.tsx     # Right panel: course details, prereqs, dependents
        │   └── SettingsPopover.tsx # Settings icon + popover (credit cap, hide taken, theme)
        │
        └── ui/
            ├── HeaderBtn.tsx       # Button with variant prop (primary/secondary/ghost/danger)
            ├── SectionTitle.tsx    # Collapsible section header (primary/secondary level)
            ├── InfoRow.tsx         # Label + value row (accent and mono props)
            ├── PlanSemesterRow.tsx # One semester block in the sidebar plan view
            └── Icon.tsx            # Thin lucide-react wrapper (strokeWidth 2.25 default)
```

---

## Data model

### `Course`

```ts
interface Course {
  id: string;               // same as code, e.g. "ISIS-1221"
  code: string;             // display code
  name: string;             // full course name (Spanish)
  credits: number;
  area: AreaType;
  semester: number;         // suggested semester in the official plan (1–8)
  prerequisites: string[];  // ids of required prior courses
  isElective?: boolean;
}
```

### `AreaType` — the ten academic areas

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

Each area has a `bg` color, `border` color, `text` color, and `label` defined in `AREA_META` (`src/types/index.ts`). **These colors are set by the department and must not be changed.**

### `CourseNodeData`

The React Flow data payload for every course node. Key fields:

| Field | Type | Purpose |
|---|---|---|
| `course` | `Course` | Full course data |
| `highlight` | `'prereq' \| 'dependent' \| 'selected' \| null` | Glow and edge color |
| `dimmed` | `boolean` | Desaturates node when another is selected |
| `taken` | `boolean` | Student has completed this course |
| `current` | `boolean` | Student is enrolled this semester |
| `plannedSemester` | `number \| null` | Semester assigned by the scheduler |
| `violation` | `boolean` | Prerequisite appears in same or later semester in the plan |
| `dragDropMode` | `boolean` | Enables drag cursor and drag events |

---

## Key modules

### `src/utils/graphTraversal.ts`

| Export | Description |
|---|---|
| `getAncestors(id, courses)` | DFS upward through the prereq graph; returns all transitive prerequisite IDs |
| `getDescendants(id, courses)` | Builds a reverse adjacency map, then DFS downward; returns all transitive dependent IDs |

### `src/utils/graphLayout.ts`

| Export | Description |
|---|---|
| `NODE_WIDTH`, `NODE_HEIGHT` | 220 × 135 px — size of every course card |
| `COL_WIDTH` | 270 px — horizontal distance between semester columns |
| `ROW_HEIGHT` | 160 px — vertical distance between nodes in the same column |
| `HEADER_Y` | 70 px — top margin reserved for semester header labels |
| `NODE_X_OFFSET` | Centers a node within its lane |
| `computePositions(courses, opts)` | Maps each course to an (x, y). Normal mode: `x = (semester − 1) × COL_WIDTH`. Plan mode: taken courses go to a "Tomadas" column at `x = −2 × COL_WIDTH`, current courses to "En curso" at `x = −COL_WIDTH`, others use their scheduled semester. |
| `buildGraph(...)` | Assembles the full React Flow `nodes` + `edges` arrays. Applies highlight, dim, violation, and drag state to each node's data. Edges are animated and gold-colored when connected to the selected course; muted green when both endpoints are taken. |

### `src/utils/scheduler.ts`

`generatePlan(allCourses, takenIds, currentIds, maxCredits?)` implements list-scheduling on the prerequisite DAG:

1. **Criticality** — precompute for every remaining course the number of transitive descendants. Courses on the longest chains score highest and are taken as early as possible.
2. **Availability** — a course is available when every listed prerequisite is either completed (taken or already scheduled) or absent from the catalogue (treated as an external satisfied requirement).
3. **Greedy fill** — each round, sort available courses by criticality (desc), break ties by credits (desc), then add greedily up to `maxCredits`. If every available course individually exceeds the cap, force the smallest one in to make progress.
4. **Loop until empty** — or until no course becomes available (unresolvable cycle), in which case the remaining courses are returned in `PlanResult.unscheduled`.

`buildPlannedSemesterMap(plan)` flattens the result into `Map<courseId, semesterNumber>` for O(1) lookup during graph rendering.

### `src/utils/courseNodeStyle.ts`

`resolveNodeStyle(input)` is a pure function that takes node state flags (`taken`, `current`, `dimmed`, `highlight`, `violation`, `isElective`, `hovered`) and returns derived CSS values (`bgGradient`, `borderStyle`, `boxShadow`, `opacity`, `filterStyle`, `isNeutral`). Extracted from `CourseNode` to keep the component readable and to allow isolated testing.

### `src/components/graph/GraphCanvas.tsx`

The main React Flow canvas. Responsibilities:

- Calls `buildGraph` and `buildHeaderNodes` / `buildLaneNodes` via `useMemo` whenever inputs change, then syncs to React Flow state via `useEffect`.
- Handles drag-and-drop: on drag start, injects a ghost node at the original position; on drag, computes the hovered semester and renders a placeholder; on drag stop, calls `onCourseDrop` or snaps back.
- Handles `fitView` on first mount and whenever plan mode is toggled.
- Registers global `keydown` handlers for graph shortcuts (`F`, `+`, `-`, `0`, `?`) — these are skipped when focus is inside an `<input>` or `<textarea>`.

### `src/components/layout/Sidebar.tsx`

Renders different section orders depending on state:

- **With a plan**: Plan generado → Tu progreso → Áreas → Leyenda → Estadísticas.
- **Without a plan**: Búsqueda → Áreas → En curso (if any) → Tomadas (if any) → Leyenda → Estadísticas.

Empty states: zero search results show a "Limpiar búsqueda" action; all areas hidden show a "Mostrar todas" banner.

### `src/App.tsx`

Holds all application state. Uses `usePersistedState` (a thin `useState` + `localStorage` sync hook) for `takenIds`, `currentIds`, `hiddenAreas`, `maxCredits`, `collapsedSections`, and `theme`. Derives `ancestors`, `descendants`, `displayPlan`, `violatingIds`, `planStats`, `searchMatchIds`, and more via `useMemo`. Passes everything down through `Header`, `Sidebar`, `Graph`, and `DetailPanel`.

---

## Interaction modes

The app has four mutually exclusive modes controlled by `markMode` in `App.tsx`.

| Mode | How to enter | Node click behaviour |
|---|---|---|
| **View** (default) | Press Esc or exit any other mode | Selects the course; highlights ancestors (blue) and descendants (red); opens DetailPanel |
| **Mark taken** | "Tomadas" toggle in Header | Toggles the course between taken / not-taken; clears any in-progress mark on the same course |
| **Mark current** | "En curso" toggle in Header | Toggles the course between in-progress / not; silently ignored if the course is already taken |
| **Drag-drop** | "Editar" button (plan must exist) | Enables draggable nodes; dropping a node on a semester column moves it; prerequisite violations are shown in real time |

A **semester header click** in mark-taken or mark-current mode toggles all courses in that column at once (bulk mark).

### Violation detection

`computeViolations` (in `App.tsx`) scans the drag-edited plan and flags any course whose prerequisite appears in the same or a later semester. It only runs while drag-drop mode is active and the user has edited the auto-generated plan.

### State flow

```
takenIds / currentIds
  └─► generatePlan()          ← scheduler.ts
        └─► displayPlan
              └─► buildGraph()     ← graphLayout.ts
                    └─► <Graph>
                          └─► <CourseNode>
```

Derived values (`ancestors`, `descendants`, `violatingIds`, `searchMatchIds`, `planStats`) are all pure `useMemo` computations — no side effects, no local component state.

---

## `localStorage` keys

| Key | Type | Default | Description |
|---|---|---|---|
| `cursus:takenIds` | `string[]` | `[]` | IDs of completed courses |
| `cursus:currentIds` | `string[]` | `[]` | IDs of in-progress courses |
| `cursus:hiddenAreas` | `AreaType[]` | `[]` | Hidden academic areas |
| `cursus:maxCredits` | `number` | `20` | Credit cap for schedule generation |
| `cursus:collapsedSections` | `string[]` | `['leyenda','stats']` | Collapsed sidebar section IDs |
| `cursus:theme` | `'dark' \| 'light'` | `'dark'` | UI theme |

---

## Contributing

### Adding or editing a course

All course data lives in [`src/data/courses.ts`](src/data/courses.ts). Each entry follows the `Course` interface (see Data model above).

```ts
{
  id: 'ISIS-1234',          // unique key — must equal code
  code: 'ISIS-1234',
  name: 'Nombre del curso',
  credits: 3,
  area: 'software',         // must be one of the ten AreaType values
  semester: 4,              // suggested semester in the official plan (1–8)
  prerequisites: ['ISIS-1221'],   // IDs of hard prerequisites
  isElective: true,         // omit for required courses
}
```

When the official plan lists "A o B" alternatives, use the primary option (A) as the single prerequisite. The scheduler and violation detector treat all listed prerequisites as hard requirements.

### Adding a new area

1. Add the new key to the `AreaType` union in [`src/types/index.ts`](src/types/index.ts).
2. Add a matching entry to `AREA_META` (label, bg, text, border) and to `AREA_ORDER`.
3. Add a short label for the PDF in `AREA_SHORT` inside [`src/utils/pdfExport.ts`](src/utils/pdfExport.ts).
4. Add an RGB accent in `getAreaColor` inside the same file.

### Running tests / type checks

```bash
npm run build   # tsc (strict) + vite build — catches all type errors
```

There is currently no unit-test suite. The pure utility functions (`resolveNodeStyle`, `getAncestors`, `getDescendants`, `generatePlan`) are good candidates for `vitest` unit tests if one is added.

---

## Design constraints

- **`AREA_META` colors are fixed** — the ten area colors in `src/types/index.ts` are set by the department and must not be modified. All visual design tasks work around them (category stripe on the node left edge, badge background, footer label) rather than replacing them.
- **`courses.ts` prerequisites** — when the official plan lists "A o B" alternatives, the primary option (A) is used. The scheduler treats all prereqs as hard requirements.

---

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`:

1. `npm ci` + `npm run build` (`tsc && vite build`) → `dist/`
2. Upload `dist/` as a GitHub Pages artifact
3. Deploy via `actions/deploy-pages`

**One-time setup:** in the repo go to **Settings → Pages** and set the source to **GitHub Actions**.

The `base: '/cursus/'` in `vite.config.ts` ensures all asset URLs are relative to the Pages subdirectory.
