# Taxonomy of Mermaid diagram types

Dec 1, 2026 · @Farina Pontejos

## Summary

Mermaid 12.4.0 documents 33 diagram types, which this doc classifies along 10 facets. Nine of the 33 are explicitly beta and accept only a `-beta` keyword (architecture, radar, venn, wardley, cynefin, treeView, use case, swimlanes, railroad). Two more, treemap and ishikawa, are still documented with a `-beta` keyword although the parser also accepts the plain one. ZenUML is an external plugin rather than part of the core bundle.

The type list comes from the docs sidebar (`packages/mermaid/src/docs/.vitepress/config.ts`) and the `docs/syntax/*.md` pages on the `develop` branch, cross-checked against the diagram detectors compiled into the published `mermaid@12.4.0` npm package. Grid layout appears in the sidebar but is a layout mode for other diagram types, so it is listed as a value of the layout-engine facet, not as a type. The internal `info` and `error` diagrams are excluded.

Read the facets section first; the table then gives one row per type with one column per facet.

## Facets

Each facet is independent: a type takes one value per facet (a few take two, written with "+"). Facets 1 to 3 describe what the diagram is about, 4 to 8 describe its visual grammar, and 9 to 10 describe the Mermaid implementation.

| # | Facet | Question it answers | Values used in the table |
| --- | --- | --- | --- |
| 1 | Subject modeled | What aspect of a system or domain does it represent? | Structure, Behavior (process/flow), Interaction (messages between parties), Time (schedule/history), Quantity (data values), Hierarchy (decomposition), Strategy (analysis/decision framing), Grammar (language syntax), Work tracking |
| 2 | Purpose | What is the reader meant to do with it? | Design/specify, Explain/document, Plan/track, Analyze/decide, Report data |
| 3 | Notation lineage | Does it follow an external standard or method? | UML, SysML, ER (crow's foot), C4 model, Event Modeling, Wardley mapping, Cynefin, Ishikawa, BNF family (EBNF/ABNF/PEG), Git, Agile/Kanban, CX/UX journey mapping, None (generic) |
| 4 | Visual form | What geometric arrangement carries meaning? | Node-link graph, Lifeline/sequence, Lanes, Time axis, Cartesian chart, Radial chart, Area-proportional, Grid/columns, Tree, Regions (overlapping or partitioned), Track (railroad) |
| 5 | Layout control | Who decides positions? | Auto (graph layout: dagre/ELK, grid optional), Fixed algorithm (positions computed from the data, no author control), Author-placed (coordinates, columns or bit offsets given in the source) |
| 6 | Element typing | Are nodes and edges generic boxes and lines, or typed by the notation? | Generic, Typed nodes, Typed nodes + typed edges, No edges |
| 7 | Directionality | What do the connections or axes express? | Directed, Undirected/mixed, Ordered (sequence or time order without arrows), None |
| 8 | Nesting | How does it express containment? | Flat, Containers (subgraphs, groups, boundaries), Strict tree (indentation depth = level) |
| 9 | Quantitative | Do numeric values in the source drive geometry? | Yes (sizes, angles, positions or lengths come from numbers), Partial (numbers set some geometry, such as durations or scores), No (qualitative) |
| 10 | Syntax family | What does a source line look like? | Edge statements (`A --> B`), Message lines (`A->>B: text`), Declarations + blocks (`class X { }`, `requirement r { }`), Function calls (`Person(id, "label")`), Indented outline, Section/item lists (`section` + `task : data`), Data rows (`label: value`, CSV, arrays), Coordinates, Grammar rules, Commands (commit, branch, merge), Code-like (ZenUML), Box art (treeView) |

Status and version (keyword, beta flag, release that introduced it) are recorded as two more columns; see the beta section for detail.

## Classification table

One row per type, in the order of the official docs sidebar. Each type name links to its syntax page in the Mermaid repo.

| Type | Keyword | 1 Subject | 2 Purpose | 3 Lineage | 4 Visual form | 5 Layout | 6 Element typing | 7 Direction | 8 Nesting | 9 Quant. | 10 Syntax family | Status (since) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Flowchart](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/flowchart.md) | `flowchart`, `graph` | Behavior + Structure | Explain | None | Node-link graph | Auto | Generic (shapes) | Directed | Containers (subgraph) | No | Edge statements | Stable |
| [Swimlanes](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/swimlanes.md) | `swimlane-beta` | Behavior (handoffs) | Explain | None (BPMN-style lanes) | Lanes + node-link | Auto within lanes | Generic | Directed | Containers (lanes) | No | Edge statements | Beta (v11.16.0) |
| [Sequence](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/sequenceDiagram.md) | `sequenceDiagram` | Interaction | Design | UML | Lifeline/sequence | Fixed | Typed nodes + typed edges | Ordered + directed | Containers (box, loop/alt) | No | Message lines | Stable |
| [Class](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/classDiagram.md) | `classDiagram` | Structure | Design | UML | Node-link graph | Auto | Typed nodes + typed edges | Directed | Containers (namespace) | No | Declarations + blocks, edge statements | Stable |
| [State](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/stateDiagram.md) | `stateDiagram-v2` | Behavior | Design | UML | Node-link graph | Auto | Typed nodes (start, end, fork, choice) | Directed | Containers (composite states) | No | Edge statements | Stable |
| [Entity relationship](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/entityRelationshipDiagram.md) | `erDiagram` | Structure (data) | Design | ER (crow's foot) | Node-link graph | Auto | Typed nodes + typed edges (cardinality) | Undirected | Flat | No | Declarations + blocks | Stable |
| [User journey](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/userJourney.md) | `journey` | Behavior (experience) | Analyze | CX journey mapping | Time axis | Fixed | Typed items (score, actors) | Ordered | Containers (section) | Partial (1–5 score) | Section/item lists | Stable |
| [Gantt](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/gantt.md) | `gantt` | Time (schedule) | Plan/track | None | Time axis | Fixed | Typed items (task, milestone, crit) | Ordered + dependencies | Containers (section) | Partial (dates, durations) | Section/item lists | Stable |
| [Pie](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/pie.md) | `pie` | Quantity (parts of whole) | Report data | None | Radial chart | Fixed | No edges | None | Flat | Yes | Data rows | Stable |
| [Quadrant chart](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/quadrantChart.md) | `quadrantChart` | Strategy (2x2 prioritization) | Analyze/decide | None (2x2 matrix) | Cartesian chart | Author-placed (0–1 coords) | No edges | None (axes) | Flat | Yes | Coordinates | Stable |
| [Requirement](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/requirementDiagram.md) | `requirementDiagram` | Structure (traceability) | Design/specify | SysML | Node-link graph | Auto | Typed nodes + typed edges (satisfies, verifies) | Directed | Flat | No | Declarations + blocks | Stable |
| [Use case](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/usecase.md) | `usecase-beta` | Behavior (functional scope) | Design | UML | Node-link graph | Auto | Typed nodes (actor, use case) | Directed | Containers (systemBoundary) | No | Edge statements + declarations | Beta (v12.0.0) |
| [GitGraph](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/gitgraph.md) | `gitGraph` | Time (version history) | Explain | Git | Lanes + time axis | Fixed | Typed items (commit types, merge, cherry-pick) | Ordered | Flat (branches as lanes) | No | Commands | Stable |
| [C4](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/c4.md) | `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` | Structure (software architecture) | Design | C4 model (PlantUML-compatible) | Node-link graph | Fixed (row packing) | Typed nodes (Person, System, Container) | Directed | Containers (boundaries) | No | Function calls | Stable (no beta flag in current docs) |
| [Mindmap](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/mindmap.md) | `mindmap` | Hierarchy (ideas) | Explain | None | Tree (radial) | Auto | Generic (shapes) | Undirected | Strict tree | No | Indented outline | Stable |
| [Timeline](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/timeline.md) | `timeline` | Time (history) | Explain | None | Time axis | Fixed | Generic | Ordered | Containers (section) | No | Section/item lists | Stable |
| [ZenUML](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/zenuml.md) | `zenuml` | Interaction | Design | UML | Lifeline/sequence | Fixed | Typed edges (sync, async, creation) | Ordered + directed | Containers (nested calls, fragments) | No | Code-like | External plugin |
| [Sankey](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/sankey.md) | `sankey` (`sankey-beta` accepted) | Quantity (flows) | Report data | None | Area-proportional | Fixed | Generic nodes, weighted edges | Directed | Flat | Yes | Data rows (CSV) | Stable (v10.3.0) |
| [XY chart](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/xyChart.md) | `xychart` (`xychart-beta` accepted) | Quantity (series) | Report data | None | Cartesian chart | Fixed | No edges | None (axes) | Flat | Yes | Data rows (arrays) | Stable |
| [Block](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/block.md) | `block` (`block-beta` accepted) | Structure (system blocks) | Explain | None | Grid/columns + node-link | Author-placed (columns, spans) | Generic | Directed | Containers (nested blocks) | No | Declarations + edge statements | Stable |
| [Packet](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/packet.md) | `packet` (`packet-beta` accepted) | Structure (data format) | Design/specify | None (RFC-style bit layout) | Grid/columns (bit rows) | Author-placed (bit ranges) | No edges | None | Flat | Yes (bit widths) | Data rows (ranges) | Stable (v11.0.0) |
| [Kanban](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/kanban.md) | `kanban` | Work tracking | Plan/track | Agile/Kanban | Grid/columns | Fixed | Typed items (assignee, ticket, priority) | None | Containers (columns) | No | Indented outline | Stable |
| [Architecture](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/architecture.md) | `architecture-beta` | Structure (cloud/infrastructure) | Design | None | Node-link graph | Auto (author sets edge sides) | Typed nodes (service, junction, icons) | Undirected/mixed | Containers (group) | No | Declarations + edge statements | Beta (v11.1.0) |
| [Radar](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/radar.md) | `radar-beta` | Quantity (multi-attribute) | Analyze/decide | None | Radial chart | Fixed | No edges | None | Flat | Yes | Data rows | Beta (v11.6.0) |
| [Event modeling](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/eventmodeling.md) | `eventmodeling` | Behavior (event-sourced information flow) | Design | Event Modeling | Lanes + time axis | Fixed | Typed nodes (ui, cmd, evt, read model) | Ordered + directed | Containers (lanes) | No | Data rows (`tf 01 cmd Name`) | Stable, no beta flag (v11.15.0) |
| [Treemap](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/treemap.md) | `treemap-beta` (`treemap` accepted) | Quantity + Hierarchy | Report data | None | Area-proportional | Fixed | No edges | None | Strict tree | Yes | Indented outline with values | Beta keyword in docs |
| [Venn](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/venn.md) | `venn-beta` | Structure (set relationships) | Explain | Venn (set theory) | Regions | Fixed | No edges | None | Flat | Partial (optional set sizes) | Declarations (`set`, `union`) | Beta (v11.12.3) |
| [Ishikawa](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/ishikawa.md) | `ishikawa-beta` (`ishikawa` accepted) | Strategy (cause analysis) | Analyze/decide | Ishikawa (fishbone) | Tree (fishbone) | Fixed | Generic | Directed (causes to effect) | Strict tree | No | Indented outline | Beta keyword in docs (v11.12.3) |
| [Wardley](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/wardley.md) | `wardley-beta` | Strategy (value chain evolution) | Analyze/decide | Wardley mapping | Cartesian chart + node-link | Author-placed (coords) | Typed nodes (anchor, component) | Directed | Flat | Yes (coords) | Coordinates + edge statements | Beta (v11.14.0) |
| [Cynefin](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/cynefin.md) | `cynefin-beta` | Strategy (decision context) | Analyze/decide | Cynefin | Regions | Fixed | Typed regions (5 domains) | Directed (transitions) | Containers (domains) | No | Indented outline | Beta (v11.16.0) |
| [TreeView](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/treeView.md) | `treeView-beta` | Hierarchy (files/directories) | Explain | None | Tree (directory listing) | Fixed | Typed items (directory vs file) | None | Strict tree | No | Box art / indentation | Beta (v11.14.0) |
| [Agentflow](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/agentflow.md) | `agentflow` (`agentflow-beta` accepted) | Behavior (LLM agent workflows) | Design | None | Node-link graph | Auto | Typed nodes + typed edges (sequence, reference, failure) | Directed | Containers (`flow … end`) | No | Edge statements | Stable keyword since v12.3.0 (v12.0.0) |
| [Railroad](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/railroad.md) | `railroad-ebnf-beta`, `railroad-abnf-beta`, `railroad-peg-beta`, `railroad-beta` | Grammar | Design/specify | BNF family (EBNF, ABNF, PEG) | Track | Fixed | Typed items (terminal, nonterminal) | Directed (reading order) | Flat (one track per rule) | No | Grammar rules | Beta (v11.16.0) |

Versions in parentheses are those stated in the page heading; pages without one predate the docs' version tagging or do not state it. [Grid layout](https://github.com/mermaid-js/mermaid/blob/develop/docs/syntax/grid-layout.md) (`layout: grid`, v12.3.0) is an optional Auto-layout mode for flowchart, agentflow, state, class, ER, requirement, use case and mindmap.

## Families

Combining Subject (facet 1) with Visual form (facet 4) yields nine families. Two types (Treemap, Ishikawa) belong to two families; they are listed in both.

| Family | Defining facet values | Types |
| --- | --- | --- |
| Process graphs | Behavior; node-link or lanes; directed; Auto layout | Flowchart, Swimlanes, State, Use case, Agentflow |
| Interaction sequences | Interaction; lifelines; ordered + directed | Sequence, ZenUML |
| Structural models | Structure; node-link or grid; typed nodes | Class, ER, Requirement, C4, Architecture, Block |
| Time-axis diagrams | Time or Behavior; time axis; ordered | Gantt, Timeline, GitGraph, User journey, Event modeling |
| Quantitative charts | Quantity; Fixed layout; numbers drive geometry | Pie, XY chart, Radar, Sankey, Treemap |
| Trees | Hierarchy; strict tree nesting; indented outline syntax | Mindmap, TreeView, Ishikawa, Treemap |
| Analysis frameworks | Strategy; named method; positions or regions carry meaning | Quadrant chart, Wardley, Cynefin, Ishikawa, Venn |
| Format specifications | Structure or Grammar; Design/specify; no free layout | Packet, Railroad |
| Work tracking | Work tracking; columns | Kanban |

Three facet correlations hold across the table. Types with an external notation lineage (facet 3) have typed nodes or edges (facet 6), while lineage "None" types are mostly generic. Every quantitative type (facet 9 = Yes) uses Fixed or Author-placed layout; none uses graph auto-layout. Syntax family (facet 10) tracks visual form: node-link graphs use edge statements, trees use indented outlines, charts use data rows.

## Beta and experimental status

Mermaid marks beta status in the keyword itself: a beta type is declared with a `-beta` suffix, and its docs page carries the warning that "the syntax may still change in a backwards-incompatible way before it is declared stable." When a type graduates, the parser keeps accepting the `-beta` keyword as an alias. The detector regexes in the 12.4.0 bundle show which state each type is in.

| Status | Evidence | Types |
| --- | --- | --- |
| Beta | Only `-beta` keyword accepted; beta warning on docs page | Architecture, Radar, Venn, Wardley, Cynefin, TreeView, Use case, Swimlanes, Railroad (4 keywords) |
| Beta keyword still documented | Docs examples use `-beta`; parser accepts both forms; no beta warning | Treemap, Ishikawa |
| Graduated, alias kept | Docs use the plain keyword; parser accepts `-beta` too | Sankey, XY chart, Block, Packet, Agentflow (plain keyword since v12.3.0) |
| External plugin | Not bundled; load `@mermaid-js/mermaid-zenuml` and register it | ZenUML |
| In development within a stable type | State diagram page notes some features "are in development and will be available in a future version" | State (partial) |
| Stable | Plain keyword only, no warning | All other types |

The XY chart docs still show `xychart-beta` in some later examples (for example the v11.17.0 legend section) while the main examples use `xychart`. C4 was historically labelled experimental in Mermaid's docs; the current page carries no such label, so it is listed as stable here, with that caveat. `flowchart-elk` is a renderer variant of flowchart, not a separate type.

## Sources

All retrieved 1 December 2026. The mermaid.js.org site was not reachable from this environment, so the same Markdown pages were read from the repository.

- [Docs sidebar config](https://github.com/mermaid-js/mermaid/blob/develop/packages/mermaid/src/docs/.vitepress/config.ts), `develop` branch: the list of syntax pages
- [docs/syntax/](https://github.com/mermaid-js/mermaid/tree/develop/docs/syntax), `develop` branch: one page per type, linked from the classification table; source of keywords, versions, beta warnings and example syntax
- [mermaid 12.4.0 on npm](https://www.npmjs.com/package/mermaid/v/12.4.0): diagram detector regexes in `dist/chunks/mermaid.core`, used to confirm which keywords and `-beta` aliases the parser accepts
- [packages/mermaid/package.json](https://github.com/mermaid-js/mermaid/blob/develop/packages/mermaid/package.json): confirms `develop` is at version 12.4.0, matching the npm release

The uploaded all-examples.md holds only an include directive (`virtual:diagramExamples`), so it contributed no types. Facet values are my classification of each type from its docs page; they are judgments, not Mermaid's own categories.
