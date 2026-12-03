# Cursus

Interactive prerequisite graph and schedule planner for the Ingeniería de Sistemas y Computación curriculum at Universidad de los Andes. Supports two study plans: the new **plan 2026-20** and the previous **currículo 2024** (pensum antiguo).

**Live demo:** https://deozelot.github.io/cursus/

---

## Features

- **Two study plans** — switch between *Plan 2026-20* (53 courses) and *Plan 2024* (59 nodes) from the header selector. Progress (taken / in-progress courses) is stored separately for each plan.
- **Prerequisite graph** — courses rendered as nodes; solid arrows show prerequisites, dashed arrows show corequisites.
- **Ancestor / descendant highlighting** — click any course to highlight all of its prerequisites (blue) and all courses that require it (red), dimming everything else.
- **Area filtering** — toggle visibility per academic area (only the areas used by the selected plan are listed).
- **Transition rules (plan 2024 ↔ 2026-20)** — the detail panel shows each course's equivalent in the other plan, per the department's rules for students who entered before 2025-20. In plan 2024 a course can be marked as completed *with* a new-plan course ("La cumplí"); the node then reads "Vía ISIS-xxxx". Each new course can be used only once.
- **Choice groups** — mutually exclusive alternatives (e.g. ISIS-3425 / ISIS-3710 in plan 2024) count once in credits and only one is scheduled.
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
    ├── context/
    │   └── CurriculumContext.tsx   # React context exposing the selected plan (useCurriculum)
    │
    ├── data/
    │   ├── curricula.ts            # CURRICULA registry, DEFAULT_CURRICULUM_ID, getCurriculum
    │   ├── courses2026.ts          # 53-course catalogue (Uniandes ISIS 2026-20)
    │   ├── courses2024.ts          # 59-node catalogue (Uniandes ISIS currículo 2024)
    │   └── transition.ts           # Transition rules 2024 ↔ 2026-20 (equivalences, infra scenarios)
    │
    ├── hooks/
    │   ├── usePersistedState.ts    # Generic useState + localStorage sync
    │   └── useWindowWidth.ts       # Responsive breakpoint helper
    │
    ├── utils/
    │   ├── curriculumUtils.ts      # Credit/course counting (choice groups once), areasInUse, skippedAlternatives
    │   ├── storageMigration.ts     # Moves pre-multi-plan localStorage keys to the 2026-20 namespace
    │   ├── transition.ts           # activeInfraScenario, newOptionsForOld, oldTargetsForNew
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
  corequisites?: string[];  // ids that may be taken in the same semester or earlier
  isElective?: boolean;
  choiceGroup?: string;     // members of a group are alternatives — take only one
  notes?: string;           // transcription decisions / rules, shown in the detail panel
}
```

### `Curriculum`

```ts
interface Curriculum {
  id: string;          // '2026-20' | '2024' — also namespaces localStorage progress
  label: string;       // selector label, e.g. "Plan 2024"
  description: string;
  source: string;      // official document the data was transcribed from
  courses: Course[];
}
```

Components read the selected plan with `useCurriculum()`; nothing imports a course list directly. `App` remounts the planner (`key={curriculum.id}`) when the plan changes, so all per-plan state reloads cleanly.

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
| `getAncestors(id, courses)` | DFS upward through the requirement graph (prerequisites + corequisites); returns all transitive requirement IDs |
| `getDescendants(id, courses)` | Builds a reverse adjacency map, then DFS downward; returns all transitive dependent IDs |

### `src/utils/graphLayout.ts`

| Export | Description |
|---|---|
| `NODE_WIDTH`, `NODE_HEIGHT` | 220 × 135 px — size of every course card |
| `COL_WIDTH` | 270 px — horizontal distance between semester columns |
| `ROW_HEIGHT` | 160 px — vertical distance between nodes in the same column |
| `HEADER_Y` | 70 px — top margin reserved for semester header labels |
| `NODE_X_OFFSET` | Centers a node within its lane |
| `computePositions(courses, opts)` | Maps each course to an (x, y). Normal mode: `x = (semester − 1) × COL_WIDTH`. Plan mode: taken courses go to a "Tomadas" column at `x = −2 × COL_WIDTH`, current courses to "En curso" at `x = −COL_WIDTH`, others use their scheduled semester; courses not in the plan (skipped choice-group alternatives) get no node. |
| `buildGraph(...)` | Assembles the full React Flow `nodes` + `edges` arrays. Applies highlight, dim, violation, and drag state to each node's data. Edges are animated and gold-colored when connected to the selected course; muted green when both endpoints are taken; corequisite edges are dashed. |

### `src/utils/scheduler.ts`

`generatePlan(allCourses, takenIds, currentIds, maxCredits?)` implements list-scheduling on the prerequisite DAG:

1. **Criticality** — precompute for every remaining course the number of transitive descendants. Courses on the longest chains score highest and are taken as early as possible.
2. **Choice groups** — for each group, if a member is taken/in progress the others are skipped; otherwise the member with the fewest pending requirements is kept (ties → catalogue order). Skipped members are returned in `PlanResult.skipped` and count as satisfied.
3. **Availability** — a course is available when every listed prerequisite is either completed (taken or already scheduled) or absent from the catalogue (treated as an external satisfied requirement).
4. **Greedy fill** — each round, sort available courses by criticality (desc), break ties by credits (desc), then add greedily up to `maxCredits`. A course with corequisites also needs each of them completed or picked in the same round (passes repeat until nothing else fits). If nothing fits, force the smallest course in to make progress.
5. **Loop until empty** — or until no course becomes available (unresolvable cycle), in which case the remaining courses are returned in `PlanResult.unscheduled`.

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

`App` owns the selected plan (`cursus:curriculum`) and renders `Planner` inside a `CurriculumProvider`. `Planner` holds all other application state. Uses `usePersistedState` (a thin `useState` + `localStorage` sync hook) for `takenIds`, `currentIds`, `hiddenAreas`, `maxCredits`, `collapsedSections`, and `theme`. Derives `ancestors`, `descendants`, `displayPlan`, `violatingIds`, `planStats`, `searchMatchIds`, and more via `useMemo`. Passes everything down through `Header`, `Sidebar`, `Graph`, and `DetailPanel`.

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

`computeViolations` (in `App.tsx`) scans the drag-edited plan and flags any course whose prerequisite appears in the same or a later semester, or whose corequisite appears in a later semester. It only runs while drag-drop mode is active and the user has edited the auto-generated plan.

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
| `cursus:curriculum` | `string` | `'2026-20'` | Selected study plan |
| `cursus:<planId>:takenIds` | `string[]` | `[]` | IDs of completed courses, per plan |
| `cursus:<planId>:currentIds` | `string[]` | `[]` | IDs of in-progress courses, per plan |
| `cursus:<planId>:satisfiedVia` | `Record<string, string>` | `{}` | Old-plan course → new-plan course it was completed with (only plan 2024 uses it) |
| `cursus:hiddenAreas` | `AreaType[]` | `[]` | Hidden academic areas |
| `cursus:maxCredits` | `number` | `20` | Credit cap for schedule generation |
| `cursus:collapsedSections` | `string[]` | `['leyenda','stats']` | Collapsed sidebar section IDs |
| `cursus:theme` | `'dark' \| 'light'` | `'dark'` | UI theme |

Older versions stored progress as `cursus:takenIds` / `cursus:currentIds` (always plan 2026-20). `migrateLegacyStorage()` moves them to `cursus:2026-20:*` on startup.

---

## Contributing

### Adding or editing a course

Course data lives in [`src/data/courses2026.ts`](src/data/courses2026.ts) and [`src/data/courses2024.ts`](src/data/courses2024.ts). Each entry follows the `Course` interface (see Data model above).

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

When the official plan lists "A o B" alternatives, use the option that exists in the plan as the single prerequisite, and record the official wording in `notes`. The scheduler and violation detector treat all listed prerequisites as hard requirements.

### Adding another study plan

1. Create `src/data/coursesXXXX.ts` exporting a `Course[]`.
2. Register it in `CURRICULA` in [`src/data/curricula.ts`](src/data/curricula.ts). The `id` namespaces stored progress — never change it after release.
3. Semester headers, lanes, areas and stats are derived from the data; per-semester credits should match the official chart (choice groups count once).

### Plan 2024 transcription notes

Source: *Currículo 2024 – Ingeniería de Sistemas y Computación* (versión con Precálculo). Decisions that are not a literal reading of the chart are stored in each course's `notes` and shown in the app:

- **Areas** — the 2024 chart is black & white with no area legend; areas are this project's classification, reusing the 2026-20 palette. Electivas profesionales are filed under *Programación y Software*.
- **MATE-1203 ← MATE-1201** — not drawn in the chart, assumed because this version of the chart is for students starting with Precálculo. Students placed directly into Cálculo mark MATE-1201 as taken.
- **FISI-1528** — chart says "FISI-1018 o FISI-1528" (self-reference typo); FISI-1518 is used.
- **ISIS-1106 corequisite ESCR-1102** — dashed arrow in the chart.
- **ESCR-1101 → ESCR-1102** — both are 8-week courses in semester 1; since 1101 is a prerequisite, the scheduler places them in consecutive semesters.
- **Footnotes encoded as prerequisites** — ISIS courses of semesters 6–8 (incl. electivas profesionales) require LENG-2999 + ESCR-1102; ISIS-3007 requires every obligatory level 1–2 course; electivas profesionales require ISIS-2007 (level-4 rule).
- **ISIS-3425 / ISIS-3710** — choice group `C7`.

### Transition rules (plan 2024 ↔ 2026-20)

Source: *Tenemos nuevo plan de estudios en el DISC* — reglas de transición for students who entered before 2025-20. They let students **stay on plan 2024** and take new courses that count as their old equivalent; they are not a conversion table for switching plans (the document says old students should, in most cases, not switch). Data in [`src/data/transition.ts`](src/data/transition.ts):

- `TABLE_EQUIVALENCES` — the table "curso nuevo → curso equivalente en el pénsum viejo". Some new courses have several possible targets (ISIS-1611, ISIS-2611, ISIS-3311); `OLD_EP` means any Electiva Profesional slot.
- `INFRA_SCENARIOS` / `INFRA_EQUIVALENCES` — infrastructure depends on what the student already took (none / ISIS-1304 / ISIS-1304 + ISIS-2203). **Interpretation:** the document lists the courses of each scenario but not which old course each replaces; the pairing follows row order (Esc. 1: 1311→1304, 2311→2203, 3311→3204; Esc. 2: 1311→2203, 2311→3204; Esc. 3: 2311→3204). The app says so and suggests confirming with the Coordinación Académica.
- The scenario is computed from old infrastructure courses actually taken or in progress — courses completed through a new course are excluded, so marking one doesn't shift the scenario.
- "Un curso sólo se puede homologar por otro curso": a new course can be used for one old course only. All paired courses have equal credits (3 ↔ 3); Electivas Profesionales are 2-credit slots in the 2024 chart, so a 3-credit course counts for its 3 credits.
- `UNCHANGED_COURSES` — ISIS-1001, 1221, 1225, 1226, 1107 and 3007 are the same in both plans.
- Física A's code `FISI-1418` (plan 2026-20) comes from this document; its id stays `FISI-A` so stored progress keeps working.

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
- **Course data prerequisites** — when the official plan lists "A o B" alternatives, the in-plan option is used. The scheduler treats all prereqs as hard requirements.

---

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`:

1. `npm ci` + `npm run build` (`tsc && vite build`) → `dist/`
2. Upload `dist/` as a GitHub Pages artifact
3. Deploy via `actions/deploy-pages`

**One-time setup:** in the repo go to **Settings → Pages** and set the source to **GitHub Actions**.

The `base: '/cursus/'` in `vite.config.ts` ensures all asset URLs are relative to the Pages subdirectory.
