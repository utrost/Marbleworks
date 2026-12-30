# Designer specification

Marbleworks turns an editable wall layout into a set of independently printable parts. This document describes the behavior of the current application. The [element directory](elements/README.md) gives individual dimensions and controls. The [designer guide](../README.md) walks through a first run.

## Wall and coordinates

All design and export lengths use millimeters. In the front view, X increases to the right, Y increases up the wall and positive Z extends toward the viewer. Dragging changes X and Y. The wall offset sets track depth. An element can run in either direction where its geometry supports it.

A new SKÅDIS wall is a regular grid of identical coplanar panels. Set 1–8 columns, 1–8 rows, panel width and height, and horizontal and vertical gaps. The overall width is the number of columns times the panel width plus one gap per internal seam. Height follows the same rule for rows. Four by two 760 × 560 mm panels measure 3,070 × 1,130 mm with 10 mm gaps.

A1 is the lower-left panel. Letters increase to the right and row numbers increase upwards. Each panel starts its own staggered slot pattern at the configured first-slot X and Y. The mount inspector and installation list give the two hook centers relative to that panel’s lower-left corner. Resizing the grid preserves element positions and recalculates mounts.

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

**Universal feet.** A separate two-hook base, foot and clip support the grip edge. The fixed end of a straight uses a wedge and its other clip allows longitudinal play. A short straight can use one compact carrier with two risers. Funnels and screw lifts use separated supports with keyed clips. The requested incline sets a rounded height difference over the actual support spacing. A 6 mm difference across 120 mm gives about 2.86°. The mounted preview and simulation use the achieved angle. The same rail print can serve both directions.

**Panel seams.** A track may cross a seam. Each two-hook base and its 49 × 25 mm back plate must fit on one panel. The mount search checks nearby slot pairs within reach, including alternatives for compact carriers and legacy brackets. If a valid placement cannot be found, the editor flags the element and blocks its export. A project containing that error must be corrected before whole-run export.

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
| Individual designs | ZIP with printable designs and a quantity and installation list. Universal rails, feet, clips and moving components are counted separately. |
| Packed build plates | ZIP with one 3MF per plate, including all copies, plus the parts list. |

3MF files declare millimeters and contain triangle meshes. The packer accounts for build height, edge margin and part spacing, and tries in-plane quarter-turns. It reports the dimensions of an object that exceeds the usable volume. A universal straight can be exported by itself from the inspector. Whole-run manifests identify local slot pairs and foot heights for SKÅDIS, or disc magnet sizes and quantities for magnetic mounts.

The slicer supplies material, layers, supports and machine instructions. For a first hardware check, print two rails, their supports and clips. Try reversing the feet and slowly rolling a 16 mm marble across their joint. A loaded funnel and a hand-cranked lift provide subsequent physical checks for retention and reach.

## Implementation and verification

The React and TypeScript editor stores project parameters. A browser worker uses Manifold WebAssembly to generate solids. The preview, connection checks, simulation and 3MF export consume the resulting geometry and placement metadata. Three.js renders the wall with a canvas fallback. GitHub Pages serves the static build, and the browser performs CAD, simulation and file generation locally.

The regression suite exercises each element family and boundary dimensions, closed solids and positive volume, board-local mounting, connection failures, project migration, 3MF grouping and plate fit. Reference runs cover catches, branches and moving parts. Firefox browser tests cover phone, tablet and desktop interaction. Physical print and fit checks remain part of commissioning a run.
