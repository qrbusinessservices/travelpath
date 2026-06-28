## Version 1.7 visual wayfinding and mobile update

Version 1.7 improves the presentation without changing the validated routing graph:

- Row names now appear as high-contrast hallway-style signboards at the numbered start of each street.
- The selected destination row is visually highlighted.
- Repeated moving arrows show the travel direction on both the preparation map and the calculated floor route.
- The existing moving guest marker remains visible.
- Phone layouts use larger touch targets, tighter spacing, improved horizontal map panning, sticky destination details, and easier bottom actions.

## Version 1.6 in-the-bay option and Floor 2 L-row correction

Version 1.6 adds the latest field corrections from Premsingh Padya:

- The preparation workflow now includes both **At the front of the bay door** and **In the bay** as separate starting options.
- **At the front of the bay door** tells the guest to enter the five-digit gate code followed by **#** at the bay keypad to enter the bay.
- **In the bay** tells the guest to collect a cart or dolly if needed, continue to the elevator lobby, and use the front keypad only for secured Floor 1 access.
- On Floor 2, **L Row starts from the H end**, not from the centre at M.

## Version 1.5 bay-door and Floor 2 M-row correction

Version 1.5 adds the latest field corrections from Premsingh Padya:

- Mini units on both floors are treated as **stacked box units** instead of odd/even aisle-side units.
- The preparation flow includes **At the front of the bay door** and tells the guest to enter the five-digit gate code followed by **#** at the bay keypad to enter the bay.
- Street-name boards are drawn at the **start of each row**.
- Floor 2 **M Row stops at G**, with **no direct M-to-L link**.

# Dymon Coventry Smart Navigator

**Designed and developed by Premsingh Padya**

A mobile-first indoor wayfinding prototype for the storage facility at 323 Coventry Road, Ottawa. The application asks for a guest's name, confirms the facility, adjusts preparation choices for office hours, validates unit numbers, calculates a shortest walkable path through a graph, displays an interactive SVG route, and speaks the instructions aloud.

## Important status

This is an **independent prototype for portfolio and internal demonstration purposes**. It is not an official DYMON product and has not been approved as an emergency, fire-safety, accessibility, security, or evacuation map. All routes, unit ranges, gate instructions, public contact details, and both floor layouts must be verified by authorized facility management before customer deployment.

Floor 2 now uses the separate hand-drawn layout supplied by Premsingh Padya and preserved at `docs/source-floor2-plan.jpeg`. The graph includes A–G, H, I, J, K, L, M, N, and O, the two elevators, the right-side J/K/N/O annex, and the Floor 2 DM area before the elevators. Exact dimensions, row ranges other than J, and the Floor 2 DM number range still require facility verification.


## Version 1.4 Mini-unit and bay-door update

Version 1.4 keeps the separate Floor 2 graph from Version 1.3 and adds the latest field corrections from Premsingh Padya:

- DM mini units now use **top/bottom stacked-box guidance** instead of left/right odd-even door guidance. For each DM pair, the odd unit is on top and the next even unit is directly below it.
- The starting-location option **At the front of the bay door** now tells the guest to enter the five-digit gate code followed by **#** at the bay keypad to enter the bay.
- Ottawa street aliases now match the row letter alphabet, such as **Aviation Parkway** for A Row and **Bank Street** for B Row.
- Street-name labels on the animated maps now appear at the numbered **start of each row**.

## Version 1.3 Floor 2 and Ottawa street-name update

Version 1.3 replaces the mirrored Floor 2 assumption with the separate plan supplied by Premsingh Padya:

- A through G and L run horizontally through H, M, and I.
- M is the central corridor.
- H is the left-side corridor and I is the right side of the main block.
- J is the short lower-right row and is configured only from `J201` through `J213`.
- K is aligned above J, N runs vertically between J and K, and O is the far-right corridor.
- Two elevators are displayed at the Floor 2 arrival area.
- The Floor 2 DM mini-unit area is displayed before the elevators.
- Floor 2 DM lookup remains intentionally disabled until the exact DM2 unit range is supplied.
- A–G and L use the split numbering model: `201–220` left of M and `221–246` right of M.
- Both floors now display friendly Ottawa street aliases while retaining the row letter as the authoritative identifier.

## Version 1.2 keypad and A–E numbering correction

Version 1.2 corrects the Floor 1 access point and the split numbering used on A, B, C, D, and E Streets:

- The front keypad is immediately before the secured doors leading to M Street.
- A secured Floor 1 guest enters the five-digit access code followed by the `#` key on the physical keypad.
- The website never asks for or stores the access code.
- On Floor 1, `101–120` run from M Street toward the left end; `121–146` restart at M Street and run toward the right end.
- On Floor 2, `201–220` run from M Street toward the left end; `221–246` restart at M Street and run toward the right end.
- Paired doors share one walking position, such as `A221` and `A222`.
- When facing away from M Street on either half-row, odd doors are on the left and even doors are on the right.
- The animated map now highlights only the required half of A–E instead of the entire row.

## Version 1.1 entry and motion update

Version 1.1 adds the complete guest-entry workflow supplied by Premsingh Padya:

- Animated access journey from the office entrance, bay, elevator lobby, or loading-dock approach
- Side vehicle gate warning: the gate is closed by default and authorized staff must provide access
- Loading-dock option is available only during office hours unless access was arranged separately
- Cart/dolly collection, bay side-door, elevator-lobby, keypad, and washroom instructions
- Live unit-access preview explaining whether the guest needs the Floor 1 keypad or elevator
- Continuous animated floor route with a moving guest marker and highlighted destination row
- Richer dark access-map background and route glow, with reduced-motion accessibility support
- A built-in Windows PowerShell launcher for computers without Python or Node.js

## Main features

- Guest name validation and personalized greeting
- Confirmation of Dymon Storage at 323 Coventry Road
- Google Maps link when the guest is not at the facility
- Office-hours logic in the `America/Toronto` time zone
- Monday–Friday: 8:00 a.m.–9:00 p.m.
- Saturday–Sunday: 9:00 a.m.–6:00 p.m.
- Open-hours and after-hours preparation workflows
- Office entrance, bay, elevator lobby, and loading-dock starting choices
- Cart, dolly, front-keypad, loading-dock, and washroom guidance
- Live unit validation and immediate clearing of malformed long inputs
- Lease normalization: `A0101` becomes `A101`; `A0201` becomes `A201`
- Floor 1 `1xx`, Floor 2 `2xx`, and `DM101–DM113` recognition
- Dijkstra shortest-path routing
- Data-driven interactive SVG maps for Floor 1 and Floor 2
- Spoken directions using the browser Web Speech API
- Accessible live error and status announcements
- High-contrast and large-text modes
- Recent unit searches saved only on the current device
- Installable Progressive Web App with offline caching
- Configuration inspector at `admin.html`
- Automated Node tests and configuration validation

## Run locally

Do **not** double-click `index.html`. Browsers block JSON `fetch()` calls from `file://` pages.

### Windows

1. Double-click `start-local-server.bat`.
2. Keep the black/blue server window open.
3. The website should open automatically at `http://localhost:8080`.

The launcher now checks for Python, then Node.js, and finally uses the included `start-local-server.ps1` PowerShell server. **Python is no longer required.**

If Windows blocks the PowerShell script, right-click `start-local-server.bat`, choose **Run as administrator** only if your organization permits it, or run this command from the project folder:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start-local-server.ps1 -Port 8080
```

### macOS or Linux

```bash
./start-local-server.sh
```

Then open `http://localhost:8080`.

### Node project checks

```bash
npm run check
```

This validates JSON references, checks the service-worker asset list, confirms Premsingh Padya attribution in source files, and runs the routing and unit-validation tests.

## Deploy to GitHub Pages

1. Create a new repository.
2. Upload the contents of this folder to the repository root.
3. In GitHub, open **Settings → Pages**.
4. Deploy from the main branch and root folder.
5. Open the generated HTTPS address once while online so the service worker can cache the application.

The project uses only relative paths, so it works from a GitHub Pages repository subfolder.

## Files to edit most often

- `data/facility.json` — address, hours, starting points, washrooms, and approved public phone number
- `data/unit-rules.json` — accepted unit rows and number ranges
- `data/floor1.json` — Floor 1 nodes, walkways, street paths, and landmarks
- `data/floor2.json` — Floor 2 graph from the supplied separate sketch
- `service-worker.js` — update `CACHE_VERSION` after publishing changes
- `js/access-animator.js` — animated office/bay/loading-dock preparation journey
- `start-local-server.ps1` — no-Python Windows local server

## Unit assumptions in Version 1

- Floor 1 rows A through M are configured; Floor 2 rows A through O are configured.
- Normal Floor 1 units use `101–146`.
- Normal Floor 2 units use `201–246`.
- K Row is configured through `145` on Floor 1. Floor 2 uses the general `201–246` prototype range except J.
- Floor 1 DM mini units are configured from `DM101` through `DM113`.
- `DM101–DM106` are treated as outside the secured first-floor gate.
- `DM107–DM113` are treated as inside the secured front row.
- For A–E, Floor 1 units `101–120` run from M toward the left and `121–146` restart from M toward the right.
- For A–G and L on Floor 2, units `201–220` run from M toward H on the left and `221–246` restart from M toward I on the right.
- When facing away from M Street on a configured split row, odd units are on the left and even units are on the right.
- Floor 2 J is configured only from `J201` through `J213`.
- Floor 2 DM units are mapped before the two elevators, but their exact searchable number range remains disabled until verified.
- Other rows keep a start-to-end parity assumption until individually field-verified.

These are configuration assumptions, not independently verified facility facts.

## Privacy and security

- The guest's name stays only in JavaScript memory for the current page session.
- The application never asks for, records, or stores a gate code.
- Only display preferences and recent unit IDs are stored in the browser.
- Do not publish a private employee phone number in `facility.json`.
- Do not use unit-search history as an access-control system.

## Author

**Premsingh Padya**  
Concept, floor-graph interpretation, application architecture, routing implementation, interface design, documentation, and testing.
