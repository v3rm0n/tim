# The Indirect Method — Design Plan

## 1. Core Vision
A clean, modern, tactile take on *The Incredible Machine*: classic Rube Goldberg puzzle-solving with crisp physics, joyful trial-and-error ergonomics, and a timeless Scandinavian workshop aesthetic.

- **Platform:** Web app (desktop + tablet/touch friendly)
- **Visual Style:** Crisp 2.5D flat-lay (straight-on orthographic camera with beveled tactile edges and soft directional cast shadows onto the board for 1:1 hitbox clarity)
- **Palette & Backdrop:** Sunlit Scandinavian Workshop — warm cream-birch perforated pegboard (`#F2EADF`) framed in natural oak, paired with matte terracotta, muted teal, mustard yellow, ivory, brushed brass, and dark gunmetal steel
- **UI Chrome:** Clean floating HUD — minimal top transport pill (Play / Pause / Slow-Mo / Reset) + sleek docked parts tray maximizing board area
- **Modes** include a 55-level campaign, five optional challenges and an open sandbox.

---

## 2. Part Catalog

Materials carry clear mechanical meaning: **steel** is heavy & magnetic; **rubber/balloons** bounce, float & ride airflow; **wood & brass** build structure & transmit torque; **lasers & switches** trigger distant parts cleanly.

### Movers & Projectiles
1. **Rubber Bouncy Ball** — light, high restitution, pushed easily by fans (matte terracotta)
2. **Steel Bowling Ball** — heavy, smashes dominoes, trips heavy balances, attracted by magnets (brushed dark steel)
3. **Domino Tile** — tall toppling wood block for chain reactions (ivory wood with brass dot)
4. **Balloon & Pin** — a balloon can lift a light load and send a signal when a pin, scissor tip or spinning gear pops it.

The **Mouse** starts running when a visible **Cat** comes within 260 board units on its level. It keeps its horizontal speed over a gap. The cat pursues a visible mouse within 520 units and prefers a **Fishbowl** within 360. A solid partition can block the view. Their feet need support to change direction.

The **Fishbowl**, **Candle**, **Flashlight** and unlit **Rocket** can fall, slide and tip. Use real shelves to support them in puzzles. The cat tracks the bowl's current position, the flame rises from the moving wick and the flashlight button travels with the barrel. A signal wire carries no weight.

### Structure & Redirectors
5. **Timber Plank / Ramp** — rotatable & length-selectable wooden ramp (natural birch/oak)
6. **Curved Chute / Pipe** — 90° smooth redirector for rolling balls
7. **Seesaw / Lever** — balanced wooden beam on a brass pivot fulcrum
8. **Coil Spring Pad** — elastic launcher with visible brass coil and matte red bumper

The **Trampoline** returns an incoming ball with extra speed on each bounce up to a limit. The fabric flexes and recovers after a landing.

Each **Brick Wall** is a separate support. A rocket strike removes the section from both physics and the light path. Nearby sections stay in place.

The **Jack-in-the-Box** winds one turn per launch. The lid supports a load while the belt winds. A stopped shaft preserves the partial turn. Reversing the shaft reverses the throw.

### Power & Transmission
9. **Electric Motor** — constant-torque rotary driver, reversible, toggleable via wire (muted teal body + brass hub)
10. **Belt Connector** — connect an electric motor, gerbil wheel or windmill to a gear or conveyor, or a gear to a conveyor
11. **Conveyor Belt** — adjustable transport track with fixed-size rollers. Sandbox players can extend both ends using the Length slider or step buttons.
12. **Rope, Eye Hook, Pulley & Counterweight Bucket** — eye hooks anchor ropes. Pulleys redirect pulls between bucket handles, balloon knots and either end of a seesaw. Steel and rubber balls ride loose in buckets or roll off beams. A direct line tethers a bucket. Routing it over a pulley lets a loaded bucket open a gate, ring a bell or switch on a bulb. A loose bucket falls and can tip or land on a shelf.

The **Gerbil Wheel** wakes on a firm hit from a ball, bucket, domino or boxing glove and drives a belt until Reset. A **windmill** turns in a steady breeze or a short puff. **Gears** mesh in pairs or trains to reverse a drive. **Scissors** close when a ball, balloon or glove pushes a handle. The blades sever tethers and bucket ropes. The green dot previews the cut position.

A belt-driven **Generator** supplies electricity to fans, magnets, lasers and motors. A gold socket lights up when supplied. If a teal control wire is also connected, the device waits for the signal.

Puzzles show gold plugs on devices with `requiresPower` and use the level’s `signalPorts` to identify exposed pins and jacks by fixed part ID or inventory type. Attached leads keep both fittings visible. The same rules apply to the tray, board, toolbar and touch targets throughout a run. Sandbox exposes all supported fittings and keeps built-in power until the player connects a supply.

A loaded bucket pulls the pin on a **Pull-cord Bulb**. The bulb stays on after the stroke. A **Solar Panel** supplies the same loads as a generator while a real beam reaches its cells. Aiming guides preview the path in Build mode. The simulation starts each power calculation from cold sockets so a laser cannot sustain its own supply.

### Forces & Logic
13. **Desk Fan / Blower** — directional airflow pushes rubber balls and balloons. Wind ribbons appear only during powered operation and pause with the rotor.
14. **Magnet** — pulls steel balls (ignores rubber/wood), toggleable via switch or always-on
15. **Pressure Switch / Button** — activates wired fans, motors, magnets, or trapdoors when pressed
16. **Trapdoor / Release Gate** — hinged wooden/brass barrier that flips open on trigger
17. **Laser Emitter, Mirror & Light Sensor** — clean straight red/amber beam reflecting off rotatable mirrors into a sensor that fires a wire trigger when lit (or broken)

The **Bellows** deliver a brief gust per press. The **Boxing Glove** extends on a brass linkage and retracts. Both respond to physical contact on the gold control and rearm after release.

A **Candle** lights a **Fuse** at its red end. Sparks travel at 80 board pixels per second and can burn a rope, pop a balloon or light the next fuse at the end of a run. Players can flip and resize fuses in both campaign and sandbox.

The **Flashlight** has a mechanical button and an optional control wire. Its dashed preview uses the same reflections and obstructions as the lit beam. A **Magnifying Glass** focuses a flashlight or laser beam 140 board units beyond the glass. Heat can light a wick, start a fuse or launch a **Rocket**. The rocket takes its direction from its nose at ignition and leaves a moving heat source behind it.

### Goals
18. **Goal Basket / Catcher** — woven wire/brass hoop that registers target balls
19. **Brass Target Bell / Workshop Lamp** — strike or power to complete a level

A **Mouse Hole** is recessed into the board. It shelters one mouse and sends a signal that stays on until Reset.

Levels can specify an array of [objectives](../src/engine/objectives.ts). Each group names the target IDs, a short label, a condition and an optional continuous duration in seconds. All groups must be satisfied together. A lost protected part ends the attempt. Exit rules let only the designated part cross the chosen frame edge. Existing levels keep their automatic goal behavior when the array is absent.

---

## 3. Modern UX & Simulation Ergonomics
- The **padlock** in a sandbox piece’s menu protects it from accidental movement, rotation, flipping, resizing and deletion. Links stay editable and physics runs normally. Locked pieces start on the puzzle board and can serve as goals. Unlocked pieces go in the player’s tray.
- **Build / Simulate Split:** Edit freely in Build mode; hit Play to simulate deterministically; Reset restores exact initial transforms.
- **Last-Run Ghost Trails:** After stopping a run, faint dotted trajectories of moving balls/balloons remain visible on the pegboard so players can tweak angles and spacing precisely without guesswork.
- **Smart Placement:** Subtle grid alignment, 15° angle snap (with free-rotate override), one-tap flip and clear overlap warnings. Mounted fixtures use bolted brackets or wooden pegs. Freestanding parts have no board hardware, even when locked for editing.
- **Connections** can start at either end. Drag or tap between matching gold plugs and outlets or teal sender pins and input jacks. Selecting the part also offers each available connection in its toolbar. A ring adds a connection and a minus removes one. Select the line itself to disconnect it. Pulleys guide a rope along the chosen path and eye hooks anchor it.
- **Transport Controls:** Play, Pause, 0.25× Slow-Mo, Instant Reset, Undo/Redo.

---

## 4. Campaign, Optional Challenges and Sandbox
Each puzzle has fixed scenery and a limited tray of parts. Any contraption that reaches the goal wins. A ball emblem on a basket or bell shows which ball must reach it. See the [campaign review](campaign-review.md) for the current order and balance checks.

- **Act 1 — Gravity & Motion (Levels 1–5):** Ramps, bouncy vs. steel balls, dominoes, seesaws, springs, goal baskets.
- **Act 2 — Power & Forces (Levels 6–10)** introduces belts, airflow, magnets, pressure switches, trapdoors and pulleys.
- **Act 3 — Triggers & Precision (Levels 11–15)** introduces laser reflections and combines optics, electricity and mechanical triggers.
- **Act 4 — Workshop Machines (Levels 16–20)** introduces windmills, meshing gears and rope cuts, then combines them in a single chain reaction.
- **Act 5 — Master Inventor (Levels 21–25)** combines multiple systems per puzzle. The finale uses dominoes, a switch, wind power, a gear train and a spring.
- **Act 6 — Ropes & Gravity (Levels 26–30)** covers balloon lift, pendulums, multiple pulleys and cutting a loaded line.
- **Act 7 — Mechanical Mischief (Levels 31–35)** combines growing rebounds, air pulses and direct impacts on buttons and wheels.
- **Act 8 — Power & Timing (Levels 36–40)** combines generator circuits, burning fuses, timed rope cuts and a balloon flight.
- **Act 9 — Sparks & Smoke (Levels 41–45)** introduces focused light, rockets, breakable walls, protection and timed objectives.
- **Act 10 — Animal Antics (Levels 46–50)** combines chases, distractions, spring jumps and arrival signals.
- **Act 11 — Clockwork Chaos (Levels 51–55)** combines winding, a pull cord and solar power. The last launch brings a mouse home.
- **Optional Challenges (Levels 56–60)** combine familiar parts in five independent puzzles.
- **Sandbox Mode:** Blank pegboard, full palette, JSON export/import for saving and sharing contraptions.

Level 1 and Sandbox are open from the start. Each win opens the next puzzle in display order. Next Level advances across acts. Completing 55 or 60 returns to the level picker, with 56 unlocked after 55. The campaign and optional challenges have separate progress counts.

Locked tiles show a padlock. The current puzzle shows its five-letter code, and the victory panel gives the next puzzle’s code. The key button accepts a code to open one puzzle. The `iddqd` cheat opens all puzzles. Only a win earns a bell or a personal best.

---

## 5. Planned Technical Stack
- **App & UI:** Vite + TypeScript + React
- **Rendering:** HTML5 Canvas 2D (orthographic 2.5D flat-lay, transparent PNG and WebP sprites, native Retina DPR pegboard & oak frame, animated airflow/belts/ropes/lasers/ghost trails)
- **Physics:** Rapier2D WASM (`@dimforge/rapier2d-compat`) with fixed-timestep determinism, revolute/rope joints, and native raycasting for lasers
- **Audio:** Procedural Web Audio API Foley (wood clacks, steel thuds, rubber boings, brass bell chimes, balloon pops, gentle fan hum)

---

## 6. Frozen Art Bible References (Option A)
All concept art sheets are preserved in `docs/concept-art/` as the permanent visual target for future polish passes:

- `docs/concept-art/pass1-a-hero-board.jpg` — Primary visual North Star (sunlit cream-birch pegboard, oak frame, directional studio shadows, right-edge tray, frosted top pill, locked brackets vs. wooden dowels)
- `docs/concept-art/pass2-a-kit-of-parts.jpg` — Full orthographic 22-part material & silhouette sheet
- `docs/concept-art/pass2-b-build-edit-ux.jpg` — Build/Edit selection frame, 15° rotate dial, Flip/Delete pill, drag-wiring, and ghost trail
- `docs/concept-art/pass2-c-level-complete.jpg` — Victory celebration modal, chime rings, and restrained confetti
- `docs/concept-art/pass3-a-title-campaign.jpg` — Title & 3-Act Campaign Level Select layout
- `docs/concept-art/pass3-b-sandbox-mode.jpg` — Original sandbox concept with a categorized two-column toolbox
- `docs/concept-art/pass3-c-material-vfx-study.jpg` — Close-up motor/belt, laser/mirror/sensor, fan airflow, and overlap warning cues
- `docs/concept-art/pass4-a-connectors-kit.jpg` — Updated connector kit sheet organizing all 17 power- and signal-capable parts into four hardware families: **Gives Power** (recessed amber-gold & brass 2-hole outlets on Generator and Solar Panel), **Takes Power + Signal** (dangling braided amber-gold 2-prong brass plugs + recessed petrol-teal/porcelain input jacks on Motor, Fan, Magnet, and Laser), **Gives Signal** (protruding petrol-teal collars with single brass mono sender pins on Trip Switch, Light Sensor, Mouse Hole, Fuse, Pin, and Balloon), and **Takes Signal** (recessed petrol-teal & white porcelain circular input jacks on Flashlight, Trapdoor, Conveyor, Candle, and Bell)
- `docs/concept-art/pass4-b-connector-closeup-study.jpg` — 4-panel macro close-up study showing mating amber-gold outlets & 2-prong plugs, petrol-teal sender pins & porcelain input jacks, all three systems (belt + power + signal) coexisting cleanly on the Electric Motor, and Build-mode port-matching highlights
- `docs/concept-art/pass4-c-hero-board-power-signals.jpg` — Updated full workshop hero board (`LEVEL 38 · POWER & SIGNALS`) demonstrating power outlets/plugs, signal sender pins/jacks, rotary belt hubs, and braided flax ropes at gameplay and tray-icon scale
- `docs/concept-art/sprites-sheet-1.jpg` & `docs/concept-art/sprites-sheet-2.jpg` — Isolated white-background sprite source sheets


### Workshop texture references

The [hero board](concept-art/pass1-a-hero-board.jpg) sets the light direction and the [parts sheet](concept-art/pass2-a-kit-of-parts.jpg) sets material colors. The newer [WebP sprites](../public/sprites/) use the same upper-left light. The renderer adds shadows on the pegboard.

- Compare the campaign picker and the **Chain reaction** sandbox example with the artwork at 1344 × 756. Both desktop frames share a [46-column, 25-row grid](../src/renderer/pegGrid.ts). Mounts use the holes inside the playfield. Placement still snaps every 20 board units.
- The [steel ball](../src/renderer/bench.ts) uses separate layers for the reflection and finger holes. When replacing the [206 × 207 texture](../public/sprites/steel_ball.png), align the three ellipses with the new holes and check that the highlight stays at the upper left as the ball rolls.
- The [parts study](concept-art/parts-study/README.md) contains the source sheets for the 16 updated pieces. Their WebPs use four pixels per board unit. The [part renderer](../src/renderer/partRenderer.ts) advances the cat and mouse through four poses by distance travelled. Register their paws on the bottom edge of each frame.
- The [jack-in-the-box](../src/renderer/jackBox.ts) uses a [768 × 512 sprite sheet](../public/sprites/jackSheet.webp). Keep the winding screw at (241, 217) aligned with the belt axle. The hinge sits six units in from the launch side so the lid swings in the direction of the throw. Draw the lid, spring and jester in front of the belt.
- The bulb rope follows the pin when flipped. The rocket fins and flashlight foot contact the shelf at the same height as their physics bodies.
- Keep the gerbil and rotating wheel separate. The three poses share a foot position on the inner wooden tread. The belt goes behind the animal.
- The [bellows and trampoline renderer](../src/renderer/mischief.ts) uses source pixels to locate hinges, springs and fabric. Keep the bellows at 478 × 240 and the trampoline at 480 × 150 when replacing textures, or update those coordinates.
- The [gear rim](../src/renderer/machinery.ts) uses the drive system’s pitch and tooth count. Keep the hub at the center of the face and the windmill rotor. The scissors use one 612 × 182 blade texture twice, with the pivot at (275, 92) in source pixels.
- The [seesaw and motor](../src/renderer/partRenderer.ts) use the screw at (269, 66) on the fulcrum and the axle at (231, 234) on the motor housing. The [spring](../src/renderer/bench.ts) uses a 490 × 468 texture. Only the coil between the steel cap and oak foot compresses.
- The [conveyor](../src/renderer/conveyor.ts) uses a 1424 × 194 strip with roller centers 96 pixels from either end. Keep the outer 192 pixels on each side intact and tile the straight section so the rollers keep their diameter.
- Match the [drive belts](../src/renderer/belt.ts) to the slim charcoal rubber in the [material study](concept-art/pass3-c-material-vfx-study.jpg). The board, linking preview and campaign tile share the [hub positions and radii](../src/renderer/linkGeometry.ts). Keep the two straight runs tangent to both hubs.
- Use the [connector study](concept-art/pass4-b-connector-closeup-study.jpg) for the [fittings](../src/renderer/connectors.ts) on the board and in the tray. Gold outlets have two slots and a loose plug has two brass prongs. Teal sender pins protrude and a porcelain ring surrounds each recessed jack. Use the same [positions](../src/engine/connectors.ts) for the hardware, matching rings, dashed preview and touch targets. The gold braid and smooth teal signal wire stay distinct from light flax rope and charcoal belts.
- The [pressure switch and trapdoor](../src/renderer/bench.ts) use fixed landmarks. The housing starts at row 134 in the 480 × 248 switch texture. The hinge pin at (76, 88) in the 800 × 176 trapdoor texture must stay eight board units from either hinge end when flipped.
- Keep the wooden dowels and brass studs centered over the holes. The [steel bracket](../src/renderer/mounts.ts) has its screw at (99, 193) in a 198 × 270 texture. Stretch only the metal between the rolled lip and screw when the shelf moves.
- Test the idle, moving and flipped parts on the board and in small tray thumbnails. The glove button, bellows paddle and candle wick must stay aligned with their physics contacts.
