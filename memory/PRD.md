# PRD

## Original Problem Statement
Build a full-stack diagramming web app like Miro (https://miro.com/app/dashboard/). I have shared the images of icons and the GitHub repo, which contains the first draft of the product we want to build. Build an exact replica of Miro, full stack.

## User Choices
- First build the Miro diagram and table features as an MVP focused on personal productivity.
- No auth for the first version.
- Start local first, then add database.
- Very close visual replica of Miro.

## Architecture Decisions
- Kept the existing Vite + React + TypeScript repo structure and rebuilt the app into a routed dashboard + board experience.
- Used browser localStorage as the persistence layer for the MVP so boards save/load without auth or backend setup.
- Implemented a DOM-based whiteboard surface with transformed coordinates for draggable sticky notes, text blocks, shapes, connectors, and editable tables.
- Derived the right-side library taxonomy from the provided icon PDF categories to stay close to a Miro-like shape browser.

## What's Implemented
- Miro-style dashboard with recent boards, search, create board flow, board thumbnails, and local board deletion.
- Board route with editable board title, floating left toolbar, right library panel, zoom controls, reset view, and presence chip.
- Diagramming MVP: sticky notes, text blocks, shape library items, connectors, selection toolbar, duplicate/delete actions, and drag interactions.
- Table MVP: editable table cells, quick add table, add row/column controls from the floating toolbar.
- Local persistence: boards auto-save to localStorage and reappear on the dashboard.
- Data-testid coverage across interactive and critical user-facing elements for reliable automation.

## Prioritized Backlog
### P0
- Add resize handles and richer element transforms (resize/rotate).
- Add multi-select, marquee selection, and keyboard shortcuts.
- Improve connector behavior so lines can snap to shapes instead of moving independently.

### P1
- Add backend persistence and MongoDB board storage.
- Add auth, recent/opened-by metadata, and board sharing.
- Add richer Miro widgets like cards, mind maps, frames, and comments.

### P2
- Add real-time collaboration with cursors and multiplayer syncing.
- Add templates, exports, and board import/export.
- Add version history and smarter productivity templates.

## Next Tasks
1. Connect board persistence to backend storage while preserving the current local-first UX.
2. Add resizing, snapping, and connector-to-shape anchoring for more accurate diagramming.
3. Expand the library with more of the provided Miro icon groups and advanced widgets.
