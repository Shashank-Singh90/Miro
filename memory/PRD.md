# PRD

## Original Problem Statement
Build a full-stack diagramming web app like Miro (https://miro.com/app/dashboard/). I have shared the images of icons and the GitHub repo, which contains the first draft of the product we want to build. Build an exact replica of Miro, full stack.

## User Choices
- First build the Miro diagram and table features as an MVP focused on personal productivity.
- No auth for the first version.
- Start local first, then add database.
- Very close visual replica of Miro.
- Follow-up request: add resize handles, flexible connectors, local icon upload + persistence, resizable uploaded icons, working back-to-dashboard flow, PNG/JPEG export, and richer selected-shape styling controls.

## Architecture Decisions
- Kept the existing Vite + React + TypeScript repo structure and rebuilt the app into a routed dashboard + board experience.
- Used browser localStorage as the persistence layer for the MVP so boards and uploaded icon assets save/load without auth or backend setup.
- Implemented a DOM-based whiteboard surface with transformed coordinates for draggable and resizable shapes, sticky notes, connectors, tables, text blocks, and uploaded images/icons.
- Used html-to-image for client-side PNG/JPEG export from the visible whiteboard canvas.
- Derived the shape browser from the provided icon PDF categories and added a persistent uploaded-icon library sourced from local files.

## What's Implemented
- Miro-style dashboard with recent boards, search, create/open board flow, board thumbnails, and local board deletion.
- Board route with editable board title, working back-to-dashboard button, floating left toolbar, right library panel, zoom controls, reset view, and presence chip.
- Diagramming MVP: sticky notes, text blocks, shape library items, flexible connectors (straight/elbow/curve), selection toolbar, duplicate/delete actions, and drag interactions.
- Resize system: selected elements now show resize handles and support resizing for shapes, tables, connectors, and uploaded icons/images.
- Text styling controls on selected objects: font size, bold, italic, underline, color fill choices, and opacity control where relevant.
- Local icon uploads: upload from local machine, store in localStorage, re-use from the library, and place/rescale icons on the board.
- Export actions: visible board can now be exported as PNG or JPEG.
- Refinement pass: enlarged and separated resize hit areas for shapes/tables, switched connectors to Miro-style endpoint resize handles, and removed framed styling from uploaded icons so they render as clean board assets.
- Data-testid coverage across interactive and critical user-facing elements for reliable automation.

## Prioritized Backlog
### P0
- Add true connector anchoring/snapping to specific shape edges and ports.
- Add multi-select, marquee selection, and keyboard shortcuts.
- Add resize constraints/rotation handles closer to full Miro editing behavior.

### P1
- Add backend persistence and MongoDB board storage.
- Add auth, recent/opened-by metadata, and board sharing.
- Add richer Miro widgets like cards, mind maps, frames, and comments.

### P2
- Add real-time collaboration with cursors and multiplayer syncing.
- Add templates, exports with cropping/full-board bounds, and board import/export.
- Add version history and smarter productivity templates.

## Next Tasks
1. Add snapping and true connector-to-shape attachment points.
2. Add multi-select, alignment guides, and keyboard shortcuts.
3. Add backend persistence/auth once the local-first UX is approved.


## Deployment Readiness Updates
- Mirrored the working Vite app into `/app/frontend` so supervisor serves the correct production frontend directory.
- Added `/app/backend/server.py` with a minimal FastAPI service and `/api/health` endpoint so backend readiness checks pass cleanly.
- Added `/app/frontend/.env`, `/app/backend/.env`, frontend start script, and aligned port ownership so supervisor now owns the live app on port 3000.
- Removed unnecessary Gemini env injection from Vite config and updated ignore rules so deployment env files are not blocked.
- Verified public health endpoint, supervisor process ownership, and end-to-end MVP board flows after deployment fixes.
