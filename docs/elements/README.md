# Element directory

All 24 elements are shown at their default dimensions with V6 rear sockets. The separate direct hooks are hidden in the library. Each image is a screenshot of the designer’s library preview. Measurements are in millimeters unless another unit is shown. A field’s range is an input limit. Combinations still have to pass the geometry and printer checks.

[Designer guide](../../README.md) · [Specification](../SPECIFICATION.md)

**Loading and catching** · [Start cup](#start-cup) · [Catch tray](#catch-tray)

**Tracks and crossings** · [Straight track](#straight-track) · [Drop chute](#drop-chute) · [Turnaround](#turnaround) · [Swoop valley](#swoop-valley) · [Lane shift](#lane-shift) · [Arch tunnel](#arch-tunnel) · [Crossing bridge](#crossing-bridge) · [Vertical loop](#vertical-loop) · [Stair cascade](#stair-cascade) · [Zigzag](#zigzag) · [Wave track](#wave-track)

**Bowls and spirals** · [Funnel](#funnel) · [Spiral descent](#spiral-descent) · [Overtaking bowl](#overtaking-bowl)

**Race equipment** · [Two-lane starting gate](#two-lane-starting-gate) · [Peg maze](#peg-maze) · [Photo-finish flag](#photo-finish-flag)

**Moving mechanisms** · [Alternating turnout](#alternating-turnout) · [Batch-release bucket](#batch-release-bucket) · [Hand-cranked screw lift](#hand-cranked-screw-lift) · [Pocket wheel](#pocket-wheel) · [Flip-letter rail](#flip-letter-rail)

## Loading and catching

### Start cup

![Start cup track and functional components](images/start.png)

A wide loading cup narrows to a single outlet. Put it at the high end of a run for a repeatable release point.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 52 mm | 40–240 mm |
| Vertical drop | 10 mm | 2–100 mm |
| Mouth width | 38 mm | 24–90 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Catch tray

![Catch tray track and functional components](images/catch.png)

A widening tray with an end stop receives the marble. Connect it after the last track to record a successful catch.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 63 mm | 40–240 mm |
| Vertical drop | 5 mm | 2–100 mm |
| Mouth width | 40 mm | 24–90 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

## Tracks and crossings

### Straight track

![Straight track track and functional components](images/straight.png)

Use two V6 hooks of different heights to set the slope. Reversing the incline swaps the support heights and reuses the same rail print.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 130 mm | 40–240 mm |
| Inlet hook height | 4 mm | 0–15 mm |
| Outlet hook height | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Drop chute

![Drop chute track and functional components](images/drop.png)

A steep chute spends height over a short horizontal distance. Use a receiving track below the outlet for a deliberate drop.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 65 mm | 40–240 mm |
| Vertical drop | 32 mm | 2–100 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Turnaround

![Turnaround track and functional components](images/turn.png)

A half turn sends the marble back along the wall in the other direction. Its radius determines the depth needed in front of the board.

| Control | Default | Range |
| --- | ---: | ---: |
| Turn radius | 22 mm | 20–65 mm |
| Vertical drop | 18 mm | 2–100 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Swoop valley

![Swoop valley track and functional components](images/valley.png)

The marble accelerates into a dip and must climb back out. Increase the feeder height or reduce valley depth if it stalls.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 156 mm | 100–240 mm |
| Vertical drop | 16 mm | 2–100 mm |
| Valley depth | 12 mm | 5–35 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Lane shift

![Lane shift track and functional components](images/laneshift.png)

A smooth bend changes the distance from the wall. Use it to lead into a deeper track and align the downstream inlet in 3D.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 115 mm | 100–240 mm |
| Vertical drop | 8 mm | 2–100 mm |
| Depth change | 26 mm | 10–55 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Arch tunnel

![Arch tunnel track and functional components](images/tunnel.png)

Open-sided arches cover the running channel. Extra headroom sets how much space the marble has beneath them.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 108 mm | 80–240 mm |
| Vertical drop | 8 mm | 2–100 mm |
| Arch count | 4 | 2–6 |
| Arch thickness | 5 mm | 3–8 mm |
| Extra headroom | 4 mm | 1–16 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Crossing bridge

![Crossing bridge track and functional components](images/bridge.png)

The track swings outward from the board to cross in front of another lane. Inspect the clear span and depth against the passing track in the 3D view.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 155 mm | 100–240 mm |
| Vertical drop | 12 mm | 2–100 mm |
| Bridge offset | 32 mm | 20–60 mm |
| Clear span | 48 mm | 20–70 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Vertical loop

![Vertical loop track and functional components](images/loop.png)

A descending feeder supplies speed for a vertical loop. The exit crosses the entry at a different depth. Feeder drop and loop radius affect whether the marble clears the crown.

| Control | Default | Range |
| --- | ---: | ---: |
| Loop radius | 32 mm | 26–45 mm |
| Feeder length | 115 mm | 95–145 mm |
| Feeder drop | 136 mm | 80–170 mm |
| Extra crossover clearance | 7 mm | 3–18 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Stair cascade

![Stair cascade track and functional components](images/stairs.png)

A series of downward steps breaks a descent into short drops. The riser height and tread length set the total fall and run.

| Control | Default | Range |
| --- | ---: | ---: |
| Steps | 5 | 2–9 |
| Tread length | 22 mm | 14–32 mm |
| Drop per step | 4 mm | 3–12 mm |
| Sidewall height | 15 mm | 9–30 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Zigzag

![Zigzag track and functional components](images/zigzag.png)

Alternating bends move the marble towards and away from the board. Bend depth and count control the changes of direction.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 140 mm | 90–240 mm |
| Vertical drop | 16 mm | 2–100 mm |
| Bends | 2 | 1–3 |
| Bend depth | 15 mm | 5–24 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Wave track

![Wave track track and functional components](images/wave.png)

A track with repeated rises and dips superimposed on an overall fall. Tall waves can stop a slow marble.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 155 mm | 80–240 mm |
| Vertical drop | 16 mm | 2–100 mm |
| Wave height | 3 mm | 1–12 mm |
| Waves | 2 | 1–3 |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

## Bowls and spirals

### Funnel

![Funnel track and functional components](images/funnel.png)

A sloping bowl feeds a central outlet. Leave a receiving lane beneath it and check the outlet against your marble diameter.

| Control | Default | Range |
| --- | ---: | ---: |
| Mouth diameter | 85 mm | 55–155 mm |
| Outlet diameter | 22 mm | 18–50 mm |
| Bowl depth | 30 mm | 22–85 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Spiral descent

![Spiral descent track and functional components](images/spiral.png)

A helical channel loses height on each turn. The pitch must leave sufficient clearance beneath the turn above.

| Control | Default | Range |
| --- | ---: | ---: |
| Turn radius | 35 mm | 20–65 mm |
| Pitch per turn | 28 mm | 24–65 mm |
| Turns | 1.5 | 1–3 |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Overtaking bowl

![Overtaking bowl track and functional components](images/race.png)

A wide, banked bowl accepts two marbles side by side and narrows toward its outlet. Adjust its width and entry spacing to give the marbles room to pass.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 150 mm | 100–240 mm |
| Vertical drop | 20 mm | 2–100 mm |
| Bowl width | 62 mm | 45–95 mm |
| Bank height | 8 mm | 3–18 mm |
| Entry center spacing | 21 mm | 15–32 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 58 mm | 12–240 mm |

## Race equipment

### Two-lane starting gate

![Two-lane starting gate track and functional components](images/gridgate.png)

Two fingers stage marbles in adjacent lanes. Lift the shared gate on the printed assembly to release them together.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 74 mm | 65–240 mm |
| Vertical drop | 14 mm | 2–100 mm |
| Lane center spacing | 32 mm | 24–48 mm |
| Extra lift travel | 5 mm | 2–12 mm |
| Moving fit clearance | 0.35 mm | 0.2–0.7 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 68 mm | 12–240 mm |

### Peg maze

![Peg maze track and functional components](images/pegmaze.png)

Three removable pegs per row and alternating guide fences split the sloping chamber into branching paths. Change the peg pattern after printing, or adjust row count and spacing before export.

| Control | Default | Range |
| --- | ---: | ---: |
| Peg rows | 3 | 1–5 |
| Row spacing | 32 mm | 24–40 mm |
| Tray slope | 11 ° | 5–18 ° |
| Lane center spacing | 32 mm | 24–48 mm |
| Peg diameter | 6 mm | 4–9 mm |
| Stagger direction | 1 | 0–1 |
| Moving fit clearance | 0.35 mm | 0.2–0.7 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 68 mm | 12–240 mm |

### Photo-finish flag

![Photo-finish flag track and functional components](images/finishflag.png)

The first marble to hit the central trigger swings the flag and latches the winning side. Lift the pin and recenter the pointer to run another race.

| Control | Default | Range |
| --- | ---: | ---: |
| Length | 85 mm | 76–240 mm |
| Vertical drop | 10 mm | 2–100 mm |
| Lane center spacing | 32 mm | 24–48 mm |
| Trigger clearance above floor | 4 mm | 2–7 mm |
| Reset tab side (0 rear, 1 front) | 1 | 0–1 |
| Moving fit clearance | 0.35 mm | 0.2–0.7 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 68 mm | 12–240 mm |

## Moving mechanisms

### Alternating turnout

![Alternating turnout track and functional components](images/turnout.png)

A pivoting paddle guides successive marbles into alternate branches. Align outlet A and outlet B with separate receiving tracks.

| Control | Default | Range |
| --- | ---: | ---: |
| Paddle reach | 23 mm | 20–32 mm |
| Paddle travel | 26 ° | 18–32 ° |
| Exit slope | 14 ° | 8–24 ° |
| Axle clearance | 0.35 mm | 0.2–0.8 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Batch-release bucket

![Batch-release bucket track and functional components](images/bucket.png)

A counterweighted bucket holds a marble until the load tips it. The pivot location and counterweight offset affect how many marbles it releases together.

| Control | Default | Range |
| --- | ---: | ---: |
| Cup length | 49 mm | 38–75 mm |
| Pivot from lip | 16 mm | 10–24 mm |
| Counterweight offset | 22 mm | 14–36 mm |
| Axle clearance | 0.35 mm | 0.2–0.8 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Hand-cranked screw lift

![Hand-cranked screw lift track and functional components](images/lift.png)

A hand crank turns an auger that carries marbles up to an elevated discharge. The sleeve, screw, bearing cap and crank print as separate components.

| Control | Default | Range |
| --- | ---: | ---: |
| Lift height | 122 mm | 90–180 mm |
| Screw pitch | 26 mm | 18–45 mm |
| Crank radius | 27 mm | 18–45 mm |
| Axle clearance | 0.4 mm | 0.2–0.8 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 50 mm | 12–240 mm |

### Pocket wheel

![Pocket wheel track and functional components](images/wheel.png)

A marble enters a pocket and turns the rotor under its weight. The cover and retaining clip hold the axle in the frame.

| Control | Default | Range |
| --- | ---: | ---: |
| Wheel radius | 32 mm | 27–45 mm |
| Wheel pockets | 5 | 4–7 |
| Inlet height above axle | 45 mm | 43–75 mm |
| Outlet runout | 48 mm | 36–68 mm |
| Moving fit clearance | 0.35 mm | 0.2–0.7 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |

### Flip-letter rail

![Flip-letter rail track and functional components](images/letters.png)

A passing marble trips a hinged letter tile. Choose A–Z before export and reset the tile by hand after a run.

| Control | Default | Range |
| --- | ---: | ---: |
| Letter | G | A–Z |
| Letter tile size | 15 mm | 12–22 mm |
| Trigger reach | 12 mm | 9–16 mm |
| Rail length | 82 mm | 70–120 mm |
| Rail fall | 11 mm | 5–20 mm |
| Moving fit clearance | 0.35 mm | 0.2–0.7 mm |
| Both hook heights | 0 mm | 0–15 mm |
| Wall offset | 28 mm | 12–240 mm |
