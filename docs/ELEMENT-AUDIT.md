# Element and mount audit

The first peg maze had three pegs near the edges. A marble could travel down the middle with little deflection. The new tray flares out between the original two-lane ports. Each default row has three removable pegs and two 25.2 mm passages. Slanted fences redirect the outside approaches. In the Grand Prix simulation both marbles move laterally and reach the finish, and mirroring the stagger changes the winning lane.

## How much wall height does a part use?

The table shows the total installed height in mm, including the selected mounting hardware, for a 16 mm marble at wall coordinates (300, 300). The three assemblies use the same nominal track settings. V6 straights use the shallow V channel from the printed fit trial. Moving a piece can change its selected slot row and installed height. Heights measure the occupied wall area, including space above the running surface.

| Element | Raised feet | Compact feet | V6 hooks | Independent inspection |
| --- | ---: | ---: | ---: | --- |
| Start cup | 83.6 | 49.6 | 62 | The backstop retains the staged marble. The narrowing mouth fed all twelve isolated transfer trials. |
| Straight track | 71.4 | 43.4 | 37.6 | The rail is symmetric. Two 200 mm rails in the workshop share one mounting row and a marble crosses their seam. |
| Drop chute | 97.7 | 63.7 | 76.1 | The slope steepens toward the outlet. The revised 32 mm drop delivered to the receiving tray. |
| Turnaround | 102.0 | 50.4 | 80.4 | The half-turn reverses travel and moves the exit outward. It delivered into a reversed tray. |
| Funnel | 88.8 | 43.8 | 53.2 | A marble dropped through the outlet into a tray below. Inspect from above or below to see the outlet at small preview sizes. |
| Zigzag | 77.7 | 45.1 | 56.1 | The path weaves sideways in smooth bends. Its appearance is closer to a slalom than an angular zigzag. The outlet transfer passed. |
| Wave track | 77.7 | 45.1 | 56.1 | Two vertical undulations remain visible along a 16 mm overall fall. The marble cleared both crests. |
| Spiral descent | 122.0 | 88.0 | 80.4 | The default 1.5 turns descend at 28 mm per turn. The marble reached the tray. Check pitch again when increasing marble size. |
| Catch tray | 78.6 | 44.6 | 57 | The widened mouth and terminal stop caught the marbles in the isolated trials. |
| Swoop valley | 97.7 | 63.7 | 96.1 | The marble descended into the dip and climbed out into the receiver with the revised 12 mm dip. |
| Lane shift | 77.7 | 43.7 | 56.1 | A single lateral transition changes the distance from the wall. It transferred with 8 mm fall. |
| Arch tunnel | 95.0 | 61.0 | 73.4 | Four open-sided roof ribs provide clearance above the channel. The marble passed through. |
| Stair cascade | 101.0 | 48.5 | 59.4 | Five 4 mm drops create distinct steps. The marble exited into the tray. |
| Crossing bridge | 77.7 | 43.7 | 37.6 | The span moves outward from the board. A second lane must pass behind it. The catalog now describes this direction. The isolated crossing delivered to its tray. |
| Vertical loop | 217.7 | 173.1 | 176.1 | The feeder supplies approach speed and the exit clears the entry in depth. The stunt simulation crossed the crown. |
| Pocket wheel | 171.0 | 137.0 | 149.4 | The installed face cover obscures most of the rotor. The stunt simulation measured rotor travel and release downstream. |
| Flip-letter rail | 104.2 | 70.2 | 82.5 | The tile starts behind its mask. The stunt simulation flipped it and carried the marble into the catch tray. Moving components now have a separate preview color. |
| Two-lane starting gate | 94.5 | 60.9 | 72.9 | Both fingers hold their marbles before release. Both marbles reached the finish in each stagger configuration. |
| Peg maze | 99.3 | 53.7 | 77.7 | Nine removable pegs, three fixed guides and unchanged port positions. The higher camera angle shows the passages in the library. |
| Photo-finish flag | 98.3 | 64.3 | 76.7 | A mechanical pointer and latch register the first arrival. Each lane won a simulated race with the latch remaining engaged. |
| Alternating turnout | 131.0 | 97.0 | 129.4 | The moving paddle feeds two distinct outlets. The two-marble fixture filled both receiving trays. |
| Batch-release bucket | 123.0 | 79.4 | 81.4 | The fixture held one marble, then tipped under the second. Printed behavior depends on pivot friction and counterweight. |
| Overtaking bowl | 97.7 | 47.1 | 56.1 | The widened bank and offset post allow different paths. Both marbles reached the tray. The default race showed zero lead changes inside the bowl using a 1 mm tie threshold. [Follow-up #8](https://github.com/utrost/Marbleworks/issues/8) |
| Hand-cranked screw lift | 202.0 | 174.0 | 186.4 | The sleeve obscures most of the helix. The simulated auger delivered to an elevated tray. The requested lifting height still determines most of the wall space. |

The single-row example joins a start cup, lane shift, arch tunnel and catch tray on the 300 mm slot row. Their running surfaces descend 13 mm in total over 338 mm of horizontal length. A simulated marble reached the tray. [Open the layout](https://utrost.github.io/Marbleworks/?example=row)

## Reproduce the checks

Run `npm run audit:elements` to generate every default assembly, compare its mounting heights, check solid intersections, open the 3MF packages and count build items. The same script builds twelve separate cup–element–tray fixtures on a steel wall to isolate the running surfaces from the SKÅDIS mount design. Each marble must reach its assigned tray. Run `npm test` for compact mount registration, component interchangeability, separate downloads, reversible rails, multi-panel seams and mechanism sequences.

All 24 default V6 assemblies exported with two hooks each. No overlapping parts were found in their seated positions. The 80 mm straight and V6 hooks were tried on a physical board. The other models, especially the loaded funnel and hand-cranked lift, still need physical load and release tests.
