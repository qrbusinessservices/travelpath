# Changelog

## 1.7.0 — Row signboards, moving direction arrows, and mobile layout polish

- Replaced plain row-name text with signboard-style markers positioned at the numbered start of every street.
- Each signboard shows the authoritative row letter and the matching Ottawa street alias.
- The destination row signboard receives a gold highlight and pulse effect.
- Added three repeated directional chevrons moving along the preparation-route animation.
- Added three repeated directional chevrons moving along the calculated Dijkstra floor route.
- Kept the existing moving guest marker and animated route line so users can understand both direction and progress.
- Improved phone spacing, touch targets, map panning, sticky destination information, compact cards, and bottom search actions.
- Added a mobile map hint explaining that users can swipe to explore the floor map.

## 1.6.0 — In-the-bay option and Floor 2 L-row start correction

- Added a separate **In the bay** starting-point option to the preparation step, in addition to **At the front of the bay door**.
- The new **In the bay** option tells the guest to collect a cart or dolly if needed, move to the elevator lobby, and use the front keypad before M Street only for secured Floor 1 units.
- Kept the **front of the bay door** option and its instruction to enter the five-digit gate code followed by **#** at the bay keypad to enter the bay.
- Corrected Floor 2 **L Row** so its numbering starts from the **H end** instead of starting from the centre at M.
- Floor 2 L Row is now treated as one continuous row from H through M toward I.
- Added automated tests for the new preparation option and the revised Floor 2 L-row numbering model.

## 1.5.0 — Bay-door prompt, start-of-row street boards, and Floor 2 M correction

- Kept DM mini units as box-style lockers with top/bottom guidance only; no odd/even left-right aisle instructions are shown for mini units on either floor.
- Refined the preparation workflow so the guest can confirm they are at the **front of the bay door** and is told to enter the five-digit gate code followed by **#** at the bay keypad to enter the bay.
- Ensured every Ottawa alias starts with the same alphabet as its row letter.
- Moved the rendered street-name boards to the **start of each row**, such as the A board at the A101 start area.
- Corrected Floor 2 so **M Row stops at G** and there is **no direct link between M and L**. Routes to L now travel through the side corridors instead of through M.
- Added automated tests for the Floor 2 M-row correction.

## 1.4.0 — Mini-unit stacking, Ottawa alphabet aliases, and bay-door keypad guidance

- Updated Ottawa street aliases so every configured row now uses a real Ottawa name that starts with the same alphabet as the row letter, such as A → Aviation Parkway and B → Bank Street.
- Updated the floor-map label placement so each street name appears at the numbered start of its row instead of near the midpoint.
- Added the new customer workflow option **At the front of the bay door** and instructs the guest to enter the five-digit gate code followed by # at the bay keypad to enter the bay.
- Revised DM mini-unit guidance so mini units no longer use left/right odd-even door instructions.
- Mini units are now described as stacked box lockers: odd-numbered DM units are the top box and the next even-numbered DM units are directly below them.
- Updated the unit-access preview so DM routes explain the stacked top/bottom layout.
- Added automated tests for the revised mini-unit instructions.

## 1.3.0 — Separate Floor 2 graph and Ottawa street aliases

- Replaced the mirrored Floor 2 graph with the separate sketch supplied by Premsingh Padya.
- Added Floor 2 rows N and O.
- Configured A–G and L as split rows crossing H, M, and I.
- Configured J as a short row limited to J201–J213.
- Added the right-side J/K/N/O annex.
- Added two Floor 2 elevator landmarks.
- Added the Floor 2 DM area before the elevators without guessing its number range.
- Added Ottawa street aliases to row labels and spoken directions on both floors.
- Added Floor 2-only row validation so N101 and O101 are rejected.
- Added tests for the new geometry, J range, N/O routing, and pending Floor 2 DM range.

## 1.2.0 — Front keypad and split-row correction

- Corrected the secured Floor 1 start point to the front keypad before the M Street doors.
- Added the five-digit access code followed by `#` instruction without collecting the code in the website.
- Split A–E at M Street on both floors.
- Configured Floor 1 `101–120` left of M and `121–146` right of M.
- Configured Floor 2 `201–220` left of M and `221–246` right of M.
- Positioned odd/even door pairs at the same walking distance.
- Corrected A–E parity to odd-left and even-right when facing outward from M.
- Updated animated highlighting so only the required A–E half-row glows.
- Added automated tests for the split, pair positioning, keypad wording, and door sides.

## 1.1.0 — Entry, access, and motion update

- Added Premsingh Padya's complete entry workflow for office entrance, bay, elevator lobby, and loading-dock approach.
- Added staff-controlled side-gate instructions and removed loading-dock vehicle access from normal after-hours choices.
- Added an animated access-journey map with a moving marker and step legend.
- Added live unit-access guidance for DM101–DM106, DM107–DM113, secured Floor 1 units, and Floor 2 units.
- Upgraded the floor map with a continuous animated route, moving guest marker, target-row glow, waypoints, and pulsing destination.
- Added reduced-motion support for accessibility.
- Added a dependency-free PowerShell local server and a Node.js fallback server; Python is no longer required.
- Updated the PWA cache version and application documentation.

## 1.0.0 — 2026-06-27

Initial full project created for Premsingh Padya.

- Added guest concierge flow and location confirmation.
- Added Toronto-time office-hours logic.
- Added office entrance, bay, elevator lobby, and loading-dock workflows.
- Added after-hours, washroom, keypad, and safety notices.
- Added strict Floor 1, Floor 2, DM, and lease-format unit validation.
- Added graph generation and Dijkstra shortest-path calculation.
- Added independent Floor 1 and Floor 2 JSON configurations.
- Added interactive SVG rendering and route highlighting.
- Added browser speech guidance.
- Added PWA manifest and offline service worker.
- Added configuration inspector, tests, validation scripts, and documentation.
