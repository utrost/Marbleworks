# Marbleworks

Design a wall-mounted marble run, watch a marble try it, and download the parts for your 3D printer. The designer runs in your browser and mounts every element on IKEA SKÅDIS boards with V6 direct hooks.

[Open the designer](https://utrost.github.io/Marbleworks/) · [Browse the 24 elements](docs/elements/README.md) · [Read the specification](docs/SPECIFICATION.md)

![Desktop designer showing the V6 workshop and the rear sockets lifted off their direct hooks](docs/images/workspace.png)

## Try a run

1. Open the [V6 workshop](https://utrost.github.io/Marbleworks/?example=v6) and press **Release marble**. The 80 mm straight feeds the catch tray.
2. Select a straight. In **Inspector → Geometry**, set the inlet and outlet hook heights in 1 mm steps from 0 to 15 mm. The inspector shows the resulting angle. Open **Mount** to see the panel and slot for each hook.
3. Switch to **Front** to position pieces and **3D view** to check depth. Open **Layout checks** after moving a piece or changing its geometry.
4. Choose **Export 3MF → Selected element** to print one assembly. Choose **Individual designs** for quantities or **Packed build plates** for printer-sized layouts. Open the files in your slicer and select your printer, material and supports.

On a phone, tap **Library** to search and add an element. The designer returns to **Wall** with the piece selected. Tap **Inspector** to edit it.

![Phone library showing searchable, labeled element previews](docs/images/mobile-library.png)

## Build your own wall

Use the project menu to create a blank wall, then open **Project settings** for board dimensions, printer volume, marble size and mounting fit. A new wall starts with one 760 × 560 mm SKÅDIS panel, V6 direct hooks, a 220 × 220 × 250 mm printer and 16 mm marbles.

The element library shows the functional pieces on their own. Use **Mounts** on the wall to see the separate hardware in gray. Under **Export 3MF**, select **Element without mounts** or **Mounts only** to print just that group. The [element audit](docs/ELEMENT-AUDIT.md) lists measured installed heights for every part.

### Print and mount the V6 straight

1. Download the [80 mm rail](https://utrost.github.io/Marbleworks/feet/direct-hook-v6-rail.3mf) and the [0 and 2 mm hook pair](https://utrost.github.io/Marbleworks/feet/direct-hook-v6-pair.3mf). The rail prints channel up. Each hook prints on its broad side. These files contain geometry in millimeters. Choose the material and layer settings in your slicer.
2. Insert the hooked ends into two slots 40 mm apart on the same row. Lower each hook until it seats. The upper latch faces the board and the two element pins point upwards.
3. Put the higher hook at the inlet. Lower the rail’s rear sockets over the pins until they latch and the sockets rest on the support noses. The 2 mm rise over 40 mm gives a 2.86° incline. To reverse it, pinch the spring pins, lift the rail, and exchange the hooks.
4. To print a different length or incline, use the designer’s **Element without mounts** and **Mounts only** exports. The installation list gives each hook’s height and slot coordinates from its own panel’s lower-left corner.

### Four connected rails on one print plate

[Download the two-colour V6 plate](https://utrost.github.io/Marbleworks/feet/v6-four-rails-two-colour.3mf). It contains four identical 80 mm rails and one hook of each height from 0 to 14 mm in 2 mm steps, arranged for a 220 × 220 mm bed. Open the 3MF as a project in OrcaSlicer and select your printer profile. Load black in filament slot 1 for the rails and flush height numerals. Load white in slot 2 for the hook bodies. Preview both colours before printing.

[Open this four-rail layout in the designer](https://utrost.github.io/Marbleworks/?example=height-grid) to edit the heights, run a marble or export the parts list. Aligning another straight keeps its slope and can raise or lower the connected straight run together to fit the next pair of hooks.

Use eight consecutive slots on one horizontal row, 40 mm apart. From the inlet, mount the hooks in pairs **14/12 → 10/8 → 6/4 → 2/0 mm**, with one rail per pair. This makes a continuous 320 mm run at about 2.86°. The taller hooks have been checked against the sockets in CAD and await a physical load test.

[Download the plate with a catch tray](https://utrost.github.io/Marbleworks/feet/v6-four-rails-catch-tray.3mf) for the same run with a black catch tray and two additional white 0 mm hooks. All 15 parts fit on one 220 × 220 mm plate. The tray prints on its closed end with local supports. For a run to the right, place the first tray hook 20 mm to the right and 20 mm below the last rail hook, then the second tray hook 40 mm farther right on that same row.

The V6 straight and hook fit was accepted in a physical trial. The other element families have been checked digitally with the same socket interface.

The browser autosaves changes on this device. Choose **Save project file** and share the JSON to give someone your editable layout. Example links open that example’s own browser save.

## Example runs

| Open | What to try |
| --- | --- |
| [V6 direct-hook workshop](https://utrost.github.io/Marbleworks/?example=v6) | Inspect the rail sockets, exchange hook heights and release a marble. |
| [4 × 2 wall](https://utrost.github.io/Marbleworks/?example=panels) | Follow the straight across A1 and B1. Tap a panel label to zoom and inspect its slots. |
| [Switchyard race](https://utrost.github.io/Marbleworks/?example=switchyard) | Release two marbles through an alternating turnout into separate catch trays. |
| [Single-row run](https://utrost.github.io/Marbleworks/?example=row) | A start cup, lane shift, arch tunnel and catch tray use the same slot row. [Download the packed plates](https://utrost.github.io/Marbleworks/feet/single-row-run-plates.zip). |
| [Pegboard Grand Prix](https://utrost.github.io/Marbleworks/?example=grandprix) | Lift the simulated starting gate and see which lane latches the finish flag. |
| [Loop and letters](https://utrost.github.io/Marbleworks/?example=stunts) | Follow a marble around the loop, through a pocket wheel and past a hinged letter tile. |
| [Valley run](https://utrost.github.io/Marbleworks/?example=valley) | Roll through a dip, a depth-changing lane shift and an arch tunnel. |

## Run locally

Use Node.js 22.12 or newer and npm in the project directory.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To serve a production build locally, run `npm run build` followed by `npm run preview`. The production site in `dist/` includes the documentation, screenshots, print downloads and WebAssembly modules.

For a systemd user service, `deploy/marbleworks.service` serves the production build on loopback port 4173. It assumes a checkout at `~/Marbleworks`. A local service override can set `WorkingDirectory` and `MARBLEWORKS_BIND` for another checkout or a Tailscale address.

## Development checks

```sh
npm test
npm run build
npx playwright install firefox
npm run test:responsive
```

The geometry suite exercises all 24 families, connections, mounting, simulation, packing and exports. The browser checks cover small phones, landscape, tablet and desktop layouts.

After changing a model, run `npm run docs:catalog` to refresh its parameter table. With the app running locally, use `npm run docs:screens -- http://localhost:5173/` to recapture the screenshots. The guide and specification are rendered from the repository Markdown during the site build.

Marbleworks is licensed under the GNU Affero General Public License v3.0. [License](https://github.com/utrost/Marbleworks/blob/main/LICENSE)
