# Floor 2 Layout Interpretation

**Prepared by Premsingh Padya**

Version 1.3 uses the separate Floor 2 sketch preserved at `docs/source-floor2-plan.jpeg`.

## Implemented geometry

- A, B, C, D, E, F, G, and L are horizontal rows.
- Those rows cross H on the left, M in the centre, and I on the right.
- M is the main centre corridor.
- H is the left outer corridor.
- I is the right outer corridor of the main block.
- J is the short lower-right row from I to N and is configured only through J213.
- K is aligned above J.
- N runs vertically between J and K.
- O is the far-right vertical corridor.
- Two elevators are shown at the Floor 2 arrival area.
- The Floor 2 DM mini-unit area is shown before the elevators.

## Numbering assumptions

A through G and L use the same centre-restart model:

- `201–220`: start at M and travel toward H on the left.
- `221–246`: restart at M and travel toward I on the right.
- Facing outward from M, odd doors are on the left and even doors are on the right.

J is restricted to `J201–J213` from the supplied description.

## Deliberately not guessed

The exact Floor 2 DM number range was not supplied. The map shows the area, but the unit parser rejects DM2xx searches until the real minimum and maximum are confirmed. This avoids generating a believable route to a unit that may not exist.

## Required field verification

Before customer use, confirm:

1. The two elevator positions.
2. The exact endpoints of H, I, J, K, L, M, N, and O.
3. Whether the connector from J to O is walkable.
4. Whether the upper L-to-O connector is walkable.
5. Minimum and maximum numbers for every Floor 2 row.
6. The exact Floor 2 DM unit range.
7. Odd/even door sides on H, I, J, K, M, N, and O.
