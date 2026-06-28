# Routing Model

**Author: Premsingh Padya**

## Why a graph is used

A fixed paragraph such as “turn left, then right” works for only one destination and one starting point. This project models the facility like a road network:

- An **intersection or endpoint** is a node.
- A **walkable corridor section** is an edge.
- The geometric corridor length is the edge weight.
- A unit is inserted temporarily at its proportional position on a street.
- Dijkstra's algorithm selects the route with the lowest total weight.

## Data flow

1. `unit-parser.js` validates and normalizes the unit.
2. The floor number selects `floor1.json` or `floor2.json`.
3. `graph-builder.js` converts street paths and connectors into a bidirectional weighted graph.
4. Floor 1 A–E and Floor 2 A–G/L select a centre-to-left or centre-to-right branch; paired odd/even doors share one walking position. Other rows use their configured continuous range.
5. A temporary destination node is inserted into the correct street segment.
6. `dijkstra.js` returns the shortest node and edge sequence.
7. `instructions.js` groups consecutive edges and produces plain-language turns.
8. `map-renderer.js` draws the same graph and highlights the selected route.
9. `speech.js` reads the final instruction text.

## Centre-split rows and unit sides

Configured split rows are not treated as one continuous numbering line. Each begins at M and has two outward branches.

### Floor 1

- `101–120`: begin at M Street and continue toward the left end.
- `121–146`: restart at M Street and continue toward the right end.

### Floor 2

A, B, C, D, E, F, G, and L use:

- `201–220`: begin at M and continue toward H on the left.
- `221–246`: restart at M and continue toward I on the right.

Odd/even doors are paired at the same walking distance. For example, `A221` and `A222` are opposite one another. When the guest faces away from M Street along either half-row:

- Odd-numbered door: left
- Even-numbered door: right

Floor 1 F through M and Floor 2 H, I, J, K, M, N, and O use their configured start-to-end model until their individual door-side rules are verified in the facility.

## Floor 1 access start

Regular secured Floor 1 routes begin at the front keypad immediately before the M Street secured doors. The guest enters the five-digit code followed by `#` on the physical keypad, waits for the doors to open, and then starts the route at M Street. The web application never collects or stores the code.

## Floor 2

Floor 2 uses the separate sketch supplied by Premsingh Padya:

- A–G and L are horizontal rows crossing H, M, and I.
- H is the left outer corridor.
- M is the centre corridor.
- I is the right edge of the main block.
- J is the short lower-right row and is limited to J201–J213.
- K is aligned above J.
- N connects J to K.
- O is the far-right corridor.
- Two elevators and the Floor 2 DM area before the elevators are displayed.

The Floor 2 DM number range is intentionally not guessed. The area is shown, but DM2xx search remains disabled until the real range is supplied. Geometry and ranges can still be changed in JSON without changing Dijkstra's algorithm.
