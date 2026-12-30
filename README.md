# Marbleworks

[Open the Marbleworks designer](https://utrost.github.io/Marbleworks/) · [Try the 4 × 2 wall](https://utrost.github.io/Marbleworks/?example=panels)

Marbleworks designs printable marble runs for IKEA SKÅDIS pegboards and magnetic steel walls. The browser generates the solids, checks the layout, and simulates marbles and moving parts. Projects autosave on the current browser and origin. Use the project menu to download or open an editable JSON copy.

## Switchyard race

Open [the switchyard example](https://utrost.github.io/Marbleworks/?example=switchyard) for the two-marble example with its own local save, or choose **Load Switchyard race** in the project menu. The amber and blue marbles drop onto the same hinged paddle. One branch leads through the stair cascade and the other through a straight bypass. Both end in catch trays. The simulation reports travel time from each marble’s release. Project settings control marble count and release interval.

The six additional designs are the stair cascade, crossing bridge, alternating turnout, batch-release bucket, overtaking bowl, and hand-cranked screw lift. The turnout and bucket have printable axles and retaining clips. The lift has a separate auger, bearing cap, and keyed crank. Its simulated crank turns at a fixed speed. The inspector and whole-run export include assembly instructions.

## Loop and letters

Open [the stunts example](https://utrost.github.io/Marbleworks/?example=stunts) to release one marble down a feeder ramp, around a vertical loop, into a pocket wheel and past a flip-letter rail. The loop exits farther from the wall to clear its inlet. Its radius and feeder drop affect whether a marble reaches the crown. The wheel turns under the marble’s weight. Choose A–Z in the letter rail inspector to emboss your own flip tile, or place multiple letter rails in sequence. Reset the printed tile by hand after a run. Whole-run downloads include assembly instructions.

## Pegboard Grand Prix

Open [the grandprix example](https://utrost.github.io/Marbleworks/?example=grandprix) to race two 16 mm marbles from the sliding gate, through removable staggered pegs, into a two-lane finish. The example has a separate browser save. Changing **Stagger direction** mirrors the peg arrangement. The simulation lifts the gate after staging both marbles and reports the latched finish lane. On the board, lift the gate by hand. Lift the finish pin and center the flag between races. The part files include a lift-off latch guide for assembly.

## Valley run

Open [the valley example](https://utrost.github.io/Marbleworks/?example=valley) to roll a marble through a swooping valley, an S-shaped lane shift that moves the track away from the board, and a tunnel with open-sided arches. Change the dip, lane offset, or arch dimensions in the inspector. Reverse the lane shift with **Bend toward wall** when the inlet has sufficient wall clearance.

## Multiple SKÅDIS panels

In **Project settings → Panel layout**, set columns, rows, individual panel dimensions and gaps. Four columns and two rows of 760 × 560 mm panels make a 3,040 × 1,120 mm wall. With 10 mm between panels in both directions it measures 3,070 × 1,130 mm. The panel grid starts at A1 in the lower left. Each panel repeats the first-slot offsets from **Board fit**. Editing the wall keeps existing elements at their wall coordinates.

Open [the panels example](https://utrost.github.io/Marbleworks/?example=panels) for a rail spanning A1 and B1. Tap a panel label to zoom in and **Fit wall** to see all boards. Each two-hook base fits wholly on one panel. The mount inspector and the installation section of the exported parts list give both slot centers in millimeters from that panel’s lower-left corner. If no pair is reachable, move the flagged element or change the spacing before exporting it.

## SKÅDIS mounting

New projects use universal feet on a 760 × 560 mm board. Every element has the same underside grip profile. The hook bases, feet and clips are separate prints. A straight has one symmetric print shape. Changing the incline, travel direction, wall position or stand-off changes its mounting assembly. Two clips register a rail; wedge the fixed clip and leave the other free to slide. Short rails have a shared carrier with two removable risers. The funnel and crank lift each have two separately hooked bases and keyed clips.

Open [the feet example](https://utrost.github.io/Marbleworks/?example=feet) for the two-rail workshop. Select a straight to see the requested and achieved angle. **Reverse incline** swaps the support heights in place. Front-view labels mark the selected slots, foot heights and end elevations. **Mount** lists coordinates measured from the lower left. **Download straight rail only** exports the symmetric rail. **Export 3MF → Individual designs** groups physical components and quantities.

The [fit kit](https://utrost.github.io/Marbleworks/feet/fit-kit.zip) contains two copies of one 200 mm straight, the 0/3/6 mm trial heights and the two additional feet for the lower board row. Use either the individually counted designs or the packed plate. The German assembly sheet describes both tests. The full workshop ZIP includes the catch tray. Test hook seating and wedge grip on your board before loading a funnel or turning the lift by hand.

Under **Project settings → Board fit**, set your measured panel thickness, hook clearance, and first-slot center coordinates from the bottom-left. The preset uses 5 × 15 mm slots, 40 mm spacing along a row, and alternating rows shifted 20 mm. These are nominal community measurements. [SKÅDIS dimension guide](https://vertex.mintmotive.com.au/learn/skadis)

Earlier projects retain the mounting system they were saved with. In **Project settings**, selecting **SKÅDIS · universal feet** previews recalculated supports and affected seams before applying the conversion. The original socket-on-track bracket and magnetic pockets remain available.

## Run locally

With Node.js 22.12 or newer and npm installed, run the following in the project directory.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To serve the existing production build on this machine, run the following and open http://127.0.0.1:4173.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

The optional systemd user service in `deploy/marbleworks.service` serves the production build on loopback port 4173. It assumes the checkout is at `~/Marbleworks`. Run `npm run build` first. For another checkout location or a Tailscale address, set `WorkingDirectory` and `Environment=MARBLEWORKS_BIND=your-address` in a local service override.

## Design a run

1. Open **Project settings** and enter your build volume, measured marble diameter, and board fit. The initial SKÅDIS preset uses a 16 mm marble. The steel-wall preset takes 10 × 3 mm disc magnets by default.
2. Click a library tile to add a piece. Drag the piece on the wall, then change its dimensions in the inspector. Use **Front** for alignment and **3D view** to inspect depth.
3. Bring an inlet near a compatible outlet to snap the piece into alignment. Under **Placement & connections**, you can also choose and align the downstream piece, or allow a deliberate drop. Changes to a piece flag affected joints. **Layout checks** shows overlaps and parts outside the wall or print area.
4. Use the release button to run the simulation from the first start cup. Layouts without a start cup can release directly into a turnout, bowl, bucket, or screw intake. A marble that leaves the run is marked at its last track contact. Physical results depend on the printed finish, joint alignment, and actual marble.
5. Choose **Export 3MF** for the selected element, a ZIP of unique designs with quantities, or packed build plates. Assemblies export as separate print objects with clearance between them. Multi-plate selections download as a ZIP. Whole-run archives include the mounting list. Select your printer, filament and removable supports in the slicer. Adjust **Bed edge margin** and **Part spacing** for the support and adhesion settings you use.

For a first physical check, print two adjoining tracks and a funnel. Check bracket seating or magnet grip on the actual wall and roll a marble across the seam before printing a whole layout.

On phones, use **Wall**, **Library**, and **Inspector** to switch views. Adding an element returns to the wall with the new piece selected.

## Development checks

```sh
npm test
npm run build
```

For the responsive layout checks, run `npx playwright install firefox` once, then `npm run test:responsive`.

The tests cover all twenty-four element families, separate printable components, parameter limits, bracket registration, magnet pockets, project persistence, intersecting solids, both turnout outlets, successful and broken runs, plate spacing, quantities, and printer fit. The production build in `dist/` contains the browser dependencies and WebAssembly modules and can run on a static HTTP server.

