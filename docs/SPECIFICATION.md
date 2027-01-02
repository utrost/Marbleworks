# Designer specification

Marbleworks turns an editable wall layout into a set of independently printable parts. This document describes the behavior of the current application. The [element directory](elements/README.md) gives individual dimensions and controls. The [designer guide](../README.md) walks through a first run.

## Wall and coordinates

All design and export lengths use millimeters. In the front view, X increases to the right, Y increases up the wall and positive Z extends toward the viewer. Dragging changes X and Y. The wall offset sets track depth. An element can run in either direction where its geometry supports it.

A new SKÅDIS wall is a regular grid of identical coplanar panels. Set 1–8 columns, 1–8 rows, panel width and height, and horizontal and vertical gaps. The overall width is the number of columns times the panel width plus one gap per internal seam. Height follows the same rule for rows. Four by two 760 × 560 mm panels measure 3,070 × 1,130 mm with 10 mm gaps.

A1 is the lower-left panel. Letters increase to the right and row numbers increase upwards. Each panel starts its own staggered slot pattern at the configured first-slot X and Y. The mount inspector and installation list give each hook center relative to that panel’s lower-left corner. Resizing the grid preserves element positions and recalculates mounts.

## Geometry and hardware

| New-project setting | Value |
| --- | --- |
| Panel | 760 × 560 mm, 5.2 mm nominal thickness |
| Slot pattern | First center at (20, 20) mm, 40 mm horizontal spacing, 20 mm row spacing, alternate rows shifted 20 mm |
| Printer and nozzle | 220 × 220 × 250 mm, 0.4 mm nozzle |
| Marble and running clearance | 16 mm diameter, 2 mm diametral allowance |
| Track wall thickness | 2.4 mm |
| Plate edge margin and part spacing | 8 mm each |
| Magnetic hardware preset | Two 10 × 3 mm discs, 24 mm apart, 0.25 mm pocket diameter allowance |

The project supplies hardware defaults. A piece stores its own shape and optional hardware overrides. Running width is marble diameter plus clearance. Increasing either can make an existing shape invalid. For example, the funnel outlet must accommodate that width, and vertical spacing on a spiral must also clear the track walls.

**V6 direct hooks.** New SKÅDIS projects use two independently printed one-piece hooks per element. Each occupies one slot. The element has two vertical sockets behind the running surface. The 4.5 mm wide hook has a rigid cheek and a spring pin that latches over the socket. A reinforced support nose carries the socket from below. A rear lip, upper latch and lower bearing surface secure the hook to the panel. The print export uses the free spring profile. The installed preview represents the compressed pin.

The 80 mm reference rail uses an 18 mm wide channel for a 16 mm marble, with the channel center 28 mm from the wall. Its 5.2 and 6.4 mm wide eyes share a 4.2 mm depth. The rail prints channel up and the hooks print on their broad faces. Straight socket spacing follows the 40 mm slot pitch up to 120 mm. The higher hook adds a whole-millimeter rise based on this spacing and the requested angle. The inspector reports the achieved incline. A fixed-shape element uses two level hooks and structural connections to its rear sockets.

![Wall-facing view of the V6 straight lifted above its two direct hooks](images/v6-direct-hooks.png)

Older projects keep their saved mounting system. Select **Project settings → Mounting system → SKÅDIS · V6 direct hooks** to review conversion, mount placement and affected connections before applying it.

**Compact universal feet (earlier design).** Each element has a grip edge. One clip design fits all 24 elements. Each 49 × 17 mm wall base has two side-by-side seats. Short elements place both detachable feet on a shared base. Longer rails, funnels and lifts use independent bases. Feet are sized by reach, lateral offset and height. The designer prefers a common slot row near the working element and tries lower rows if assembled components interfere. Signed heights are offsets from a reference pivot 4 mm below the slot centers. The track, feet, bases, clips and wedges are separate printable solids.

Two clips lock a rigid feature in its working orientation. On a straight, one wedge fixes the rail while the other clip allows longitudinal play. A 6 mm difference across 120 mm gives 2.86°. Reversing the incline uses the same rail print. The preview and simulation use the achieved angle. Saved raised-foot projects retain their original mounts until converted under Project settings.

**Wall-side clips (trial).** Select this mounting system in Project settings to preview a conversion. Two headed buttons project 4.6 mm from the wall-facing surface. On a straight their centers sit 4 mm above the floor. Shaped elements carry the same buttons on a reinforced rear pad. Both buttons lower into open forks. Bearing pads steady the lower edge and two removable top keepers capture the necks. On straights, the second fork allows 0.9 mm of additional longitudinal play. Lift off the keepers before lifting out the element.

The inspector shows the actual fitted and lifted geometry from the board side. The selected-element, mounts-only and whole-run exports use the selected grip design. The fit kit contains one upright-oriented 80 mm straight, a low-profile twin-seat base, two feet and two identical keepers. Its ZIP includes a packed plate, individual designs, an installation list and the editable project. The trial uses a 16 mm marble at a 28 mm channel offset. Printed retention and repeated release still require a physical test. The installed height also depends on the slot row, and some wide or tall elements can occupy more height with this mount.

![Rear view of the trial with the track and blue keepers lifted off the two forks](images/wall-side-grip.png)

**Panel seams.** A track may cross a seam. Each V6 hook requires its own usable slot and contact area on one panel. The two hooks can occupy different panels if the spacing matches the rail. Each earlier two-hook base and its back plate must fit on one panel. The mount search checks nearby slot pairs within reach, including alternatives for compact carriers and legacy brackets. If a valid placement cannot be found, the editor flags the element and blocks its export. A project containing that error must be corrected before whole-run export.

**Other mounts.** Legacy SKÅDIS projects use a detachable two-hook bracket with a track-side socket. Changing to universal feet previews the conversion. Steel walls use rear-facing pockets for glued magnets. Measure board thickness, hook clearance or magnet fit against the intended hardware during a test print.

## Placement and connection checks

The editor keeps explicit upstream-to-downstream links, including the outlet branch on a turnout. Drag near a compatible end to snap, or select a downstream element under **Placement & connections**. Alignment also adjusts the moving element’s depth within the permitted offset.

A normal joint requires matching port modes, compatible widths and travel directions, and endpoints less than 1 mm apart in 3D. A deliberate drop is initially aligned with an 18 mm fall. Its check allows up to 150 mm of fall with less than 5 mm of sideways displacement in the X–Z plane. Moving or resizing an element rechecks its recorded joints. Layout checks also report overlapping solids, bounds and print-fit problems. A seam warning can still be explored in simulation.

## Simulation

Release, pause, resume and reset control a Rapier rigid-body world running at 240 steps per simulated second under gravity. Fixed printable surfaces supply collision meshes. Moving parts use their configured pivots, collision shapes and travel limits. The starting gate opens in simulation and the auger has a prescribed crank speed. The printed lift is hand operated.

A release uses the marble diameter at the chosen starting element. Set 1–6 marbles and their release interval. Eligible starts include the two-lane gate, start cup, turnout and certain mechanisms. A universal-foot straight with no upstream link can also start a run. Outcomes include a catch, finish, stall, departure or a 60-second time limit. A departing marble is marked at its last track contact.

The simulation estimates motion. Printed surface finish, actual axle friction, magnet strength, hook seating and loaded wall deflection require physical checks. No load rating is established for the mounts.

## Project files and browser storage

**Save project file** downloads editable JSON, and **Open project file** validates and restores it. Version 1 stores the project name, settings, pieces and links. Each piece has an ID, kind, wall position, orientation, shape and overrides. Each link names its upstream and downstream pieces, with drop and branch information. The importer accepts at most 300 pieces and checks supported versions, dimensions, unique IDs and link references.

Autosave uses local storage for the current browser and site. Built-in example URLs have separate saves. Existing single-panel SKÅDIS files use their saved dimensions and slot offsets; steel projects retain their wall settings. A project file carries the editable design between devices. The meshes are regenerated when the file opens.

## Print output

| Export choice | Result |
| --- | --- |
| Selected element | One print-oriented 3MF if the assembly fits one plate. A multi-plate assembly is packaged as a ZIP. |
| Element without mounts / Mounts only | Separate selected-element downloads. Moving mechanisms and removable maze pegs belong to the element. |
| Individual designs | ZIP with printable designs and a quantity and installation list. Universal rails, feet, clips and moving components are counted separately. |
| Packed build plates | ZIP with one 3MF per plate, including all copies, plus the parts list. |

3MF files declare millimeters and contain triangle meshes. The packer accounts for build height, edge margin and part spacing, and tries in-plane quarter-turns. It reports the dimensions of an object that exceeds the usable volume. A universal straight can be exported by itself from the inspector. Whole-run manifests identify panel-local slots and support heights for SKÅDIS, or disc magnet sizes and quantities for magnetic mounts.

The slicer supplies material, layers, supports and machine instructions. For a first V6 hardware check, print the reference rail and the 0 and 2 mm hook pair. Check that the rear sockets latch, the support noses bear on the element and the lower heels seat against the board under load. A loaded funnel and a hand-cranked lift provide subsequent physical checks for retention and reach.

## Implementation and verification

The React and TypeScript editor stores project parameters. A browser worker uses Manifold WebAssembly to generate solids. The preview, connection checks, simulation and 3MF export consume the resulting geometry and placement metadata. Three.js renders the wall with a canvas fallback. GitHub Pages serves the static build, and the browser performs CAD, simulation and file generation locally.

The regression suite exercises each element family and boundary dimensions, closed solids and positive volume, board-local mounting, connection failures, project migration, 3MF grouping and plate fit. Reference runs cover catches, branches and moving parts. Firefox browser tests cover phone, tablet and desktop interaction. Physical print and fit checks remain part of commissioning a run.
