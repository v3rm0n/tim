# Encapsulated Contraption Modules — *The Incredible Machine* × *Factorio* Design Plan (Revision 4 · Level-Based Factory Campaign)

> **The Cabinetmaker's Factory** is a **Level-Based Factory Campaign**. Each level gives you a framed, sunlit birch pegboard. One brass ceiling input drops a mix of raw materials. Build or stamp oak-and-brass **Contraption Cabinets** and connect them with open ramps, conveyors, drive belts and launchers. Fill the labeled baskets along the bottom edge to clear the board.
>
> **Your Workshop Library travels with you.** Every cabinet you build, edit or certify stays in your personal blueprint collection permanently. Each puzzle adds tools you can stamp straight into the next level.

---

## 1. Core Vision & Locked Pillars

*The Incredible Machine* is one-shot, fragile, and episodic; *Factorio* is steady-state, continuous, and scales through abstraction. This concept fuses them around **three locked pillars** plus one strict **construction boundary**:

1. **Fixed Chassis Cabinets:** Every reusable player invention lives inside one of four standardized oak-and-brass pegboard chassis (`6×6`, `10×6`, `6×12`, `12×10`). Fixed sizes create spatial compression puzzles inside each box and clean modular tiling on the macro wall.
2. **Pure Physical Macro Wall:** Outside the cabinets, the workshop wall runs live 2D side-view physics under real gravity—open birch ramps, shared conveyors, mechanical belt line-shafts, mirror-bounced optical beams, and ballistic launches between cabinets.
3. **Physical Overflow Inside the Box:** Blocked outputs do not politely pause upstream for free. When a downstream ramp backs up, items physically pile up behind the cabinet's glass front and jam or overflow—unless the player engineers mechanical backpressure handling (spillover weirs, momentary pressure-switch cutoffs, counterweight clutches).
4. **Wall vs. Cabinet Boundary (*"Cabinets Do the Work; the Wall Connects Them"*):**
   - **Cabinet-mounted only:** All active sorting, processing, thermal, and assembly fixtures (magnets, fans, sieves, anvils, drop-hammers, focal heaters, presses, induction coils, escapements). This protects chassis compression puzzles and certification integrity.
   - **Open macro wall:** General transport and routing infrastructure (ramps, curved chutes, shared conveyors, drive shafts/belts, mirrors, passive/powered launchers & catchers, wall spawners/deliveries, floor reclamation gutter). Ordinary wall ramps may passively separate items through gravity, bounce or momentum. Dedicated processing and active sorting fixtures stay inside cabinets.

### Campaign board and completion
Each board follows the [macro wall composition](concept-01-macro-wall.jpg). Read the mix and cadence at the single top inlet, then trace a route to **one bottom basket per required product**. Each label shows the product and live count, such as `Iron 7/10`. Separate labeled bins take surplus or scrap where needed.

A basket credits a matching body once on receipt and retires it. Wrong materials stay on the board for recovery. A closed shutter physically blocks entry. Disposal records scrap once, and neither disposal nor gutter recovery advances a quota. Clear the level when **all product counts reach their targets**. The counters measure cumulative deliveries, so a temporary stall preserves progress.

### Aesthetic Continuity
Built directly on [The Indirect Method's design language](../design-plan.md):
- **Camera:** Straight-on orthographic 2.5D flat-lay for 1:1 hitbox clarity.
- **Materials & Palette:** Sunlit cream-birch perforated pegboard (`#F2EADF`), natural blonde oak cabinet frames, beveled glass fronts, brushed brass hardware, matte terracotta, muted teal, ivory, dark gunmetal steel, and charcoal rubber belts.
- **Lighting:** Soft directional upper-left studio shadows cast onto the pegboard.

---

## 2. Visual Concept Art

### Macro Workshop Wall (*"Sector 02 · Crusher Line"*)
![Macro Workshop Wall](concept-01-macro-wall.jpg)

Sealed oak-and-glass cabinets linked across the open pegboard wall by birch ramps, a shared conveyor, teal motor drive belts, an optical laser power feed, a parabolic crystal launch into a padded catcher funnel, and a bottom brass floor reclamation gutter. Note the center cabinet's lit warning jewel as backed-up steel balls visibly pile up on its seesaw and spill out its side relief throat.

### Cabinet Workbench & Blocked-Output Certification (*"Stall Test"*)
![Cabinet Workbench and Certification](concept-02-cabinet-workbench.jpg)

Zoomed into an open `10×6` Bench chassis during an `8×` turbo certification run. The striped red-and-brass stall shutter has closed over the upper-right exit; backed-up steel balls depress a momentary yellow pressure switch wired to the input trapdoor while excess balls crest a wooden overflow weir out the lower-right relief throat to earn a **Gold Seal**.

### Fixed Chassis & Perimeter Ports Kit Sheet
![Fixed Chassis and Perimeter Ports Kit Sheet](concept-03-chassis-kit.jpg)

The four proportional chassis silhouettes (`POCKET 6×6`, `BENCH 10×6`, `CHIMNEY 6×12`, `GRAND 12×10`) above the standardized perimeter port fittings (Damper Entry Throat, Ballistic Catcher Funnel, Launch Muzzle, Through-Axle Drive Hub, Optical Lens Aperture, Power/Signal/Rope Grommet Block) and the **Brass (`STEADY`)** vs. **Gold (`STALL-SAFE`)** certification medallions.

---

## 3. Two-Scale Core Loop & Economy

### Micro Layer — Inside the Cabinet (Workbench)
- Opening any cabinet unlatches its glass front onto a focused pegboard interior bounded by a thick oak frame.
- **Free Prototyping:** Tinkering inside the workbench uses infinite unlocked parts so experimentation never feels punishing.
- Perimeter ports snap to discrete slots along the oak walls, defining the physical interface to the macro wall.

### Persistent Personal Blueprint Library Across Levels
- **Build and save.** The Workshop Library automatically keeps each new cabinet, including unfinished designs. Name it on the bench and save edits as immutable versions. A restart, level change or game reload preserves the collection.
- **Stamp and adapt.** Open the Library on any later board and choose a version by chassis, ports, seal and tested throughput. A stamp builds an empty instance from the saved layout and settings using the current board’s stock. Loose items, stored energy and delivery counts stay with their board.
- **Certify and retrofit.** The seal and test profile belong to the exact version tested. An edited version needs its own test. Existing copies stay pinned until the player selects a retrofit under Section 6. Earlier versions remain available for other boards.

### Macro Layer — The Workshop Pegboard Wall
- **Routing challenge.** Lateral offsets between the ceiling input and bottom baskets reward compact layouts, shared drives and well-aimed ballistic shortcuts. Leave room for the gutter below the basket mouths.
- **Duplication.** Level 4 doubles the feed through the same inlet. Players can split the stream across copies or improve one design. Freeplay targets the first duplicate within 15–20 minutes.
- **Flush Mounting vs. Open-Air Plumbing:** Matching port slots on adjacent cabinets couple flush with zero air gap; spacing cabinets apart opens room for ramps, shared conveyors, drive shafts, optical beams, and parabolic arcs.
- **Oak Roofs as Debris Armor:** Sealed cabinets physically shield their internals from stray items overflowing from upper tiers, magnetic fields, and airflow; only open throats and optical apertures cross the frame.
- **Floor Reclamation Gutter (Balanced, Not Free):** A sloped brass trough runs along the bottom of the wall to catch spilled stock. Recovering spilled items consumes real lifting torque, vertical wall height, and sorting bandwidth—and the HUD displays **Recirculation Rate** alongside net deliveries (e.g., `20/min delivered · 65/min recirculated`) so sloppy dump-and-recycle loops visibly reveal their overhead.

### Anti-Soft-Lock Bootstrap Economy
- **Free Workbench, Paid Wall Deployment:** Stamping cabinets onto the wall consumes manufactured stock proportional to chassis size and internal parts; deleting or downsizing refunds parts.
- **Guaranteed Recoverability:** Basic open-wall timber ramps/chutes are free or generously capped, starting stock is recoverable upon teardown, and each correct Iron delivery replenishes construction stock even after the basket meets its quota so a failed prototype can never soft-lock the player.

---

## 4. Chassis Scale, Grid Contract & Perimeter Ports

### Unified Physical Scale
The existing *Indirect Method* codebase uses `20`-unit placement increments and `26.4`-unit decorative peg spacing ([src/types/game.ts](../../src/types/game.ts), [src/renderer/pegGrid.ts](../../src/renderer/pegGrid.ts)), with `56`-unit steel balls, `120`-unit gerbil wheels, and `200`-unit seesaws. A literal `6×6` at 20 units (`120×120`) cannot fit real contraptions.

- **Single World Scale:** Both Workbench and Macro Wall share one identical physical coordinate scale; camera zoom changes view and visual LOD only.
- **Milestone 0 Chassis Cell:** Define **1 chassis cell = `80` board units** (matching existing gear pitch and subdividing cleanly into **four `20`-unit placement steps**). Define the chassis grid independently of decorative peg artwork.
- Lock final internal dimensions and throat widths only after layout-testing the simplest complete sorter against actual Rapier2D colliders.

| Chassis | Cell Size | Starting Internal Size (`80` u/cell) | Natural Mechanical Role |
| :--- | :---: | :---: | :--- |
| **Pocket Box** | `6×6` | `480 × 480` | High-density compression puzzles: passive magnetic/air splitters, optical choppers, compact gearboxes, check valves |
| **Bench Box** | `10×6` | `800 × 480` | Horizontal workhorses: conveyor dwell-time kilns, seesaw batchers, buffered sorters with internal overflow weirs |
| **Chimney Box** | `6×12` | `480 × 960` | Vertical energy machines: bucket elevators, powered lift towers, high-drop or cam-driven crushers |
| **Grand Cabinet** | `12×10` | `960 × 800` | Multi-input heavy assemblies: synchronized 2-input press-fit assemblers, combined crusher-sieve units |

### Perimeter Port Fittings
Every cabinet aperture is a real geometric opening in the oak boundary with explicit physics behavior:

| Port Type | Physical Contract | Notes |
| :--- | :--- | :--- |
| **Standard Throat** | Passive curved brass damping collar + finite physical capacity | Reduces drop bounce, but arrival angle, spin, shape, and clustered timing still matter |
| **Metered Throat** | Built-in escapement wheel inside the collar | Enforces bounded single-item spacing at the cost of extra slot footprint and lower peak throughput |
| **Ballistic Catcher Funnel** | Wide padded terracotta-and-brass capture mouth | Built to catch parabolic throws; displays its capture cone and spills cleanly on misses |
| **Exit / Launch Muzzle** | Gravity roll-out throat or powered spring/jack-in-the-box launcher | Launchers preview a shaded trajectory range based on observed variance and live shaft RPM |
| **Through-Axle Drive Hub** | Mechanical shaft port (`RPM` + torque load) | Muted-teal collar with brass gear/belt hub; links internal and external drive trains |
| **Optical Lens Aperture** | Beveled glass porthole | Passes light/laser beams through the oak wall while blocking physical items |
| **Binding Posts & Grommet** | Momentary teal signal, gold power (Tier 3+), flax rope | External control signals (with explicit transit delay so in-flight items remain the cabinet's responsibility) |

---

## 5. Authoritative Simulation Architecture

> **Core Rule:** Camera zoom, focus, and inspection must **never** alter industrial output, jam state, or delivery counts.

### Prototype & Active Wall Runtime: One Authoritative Continuous Rapier2D World
Rather than approximating cabinets as abstract transfer curves and attempting to reconstruct live physics on zoom or jam (which fails on stateful mechanisms like cam phase, seesaw oscillation, kiln thermal history, and press cradle occupancy), the active factory runs in **one authoritative continuous Rapier2D world**:

- **Compound Cabinet Boundaries:** Each deployed cabinet is a real oak frame with geometric apertures inside the shared Rapier2D world; inter-cabinet contacts, flush couplings, and internal overflows all obey the same physics solver.
- **Deterministic Fixed-Timestep Ordering:** One fixed physics clock executes subsystems in a strict explicit order each tick:
  1. `Signals & Gates` (momentary sensors, hysteresis, trapdoors)
  2. `Mechanical Power & Drives` (shared shaft capacity, load, proportional RPM)
  3. `Rapier2D Physics Step` (collisions, joints, item motion)
  4. `Transformations` (impact cracking, surface thermal dwell, press-fit, induction)
  5. `Accounting & Diagnostics` (throughput meters, recirculation tracking, ring-buffer recording)
- **Visual LOD Only:** Zooming out simplifies rendering (glass sheen, simplified interior motion, aggregated status jewels) without pausing or abstracting the underlying simulation.
- **Disposable Bench Certification World:** Running Bench Certification spawns an isolated, headless Rapier2D simulation containing only the blueprint and test rig, decoupled from the 60 Hz animation loop so `8×` turbo stepping runs without frame-step caps.

### Honest Scaling Path (Post-Prototype)
Only after profiling real worst-case jammed walls on desktop and tablet targets:
1. Optimize the single world first: body sleeping, spatial query culling, drive-graph caching, render culling, and bounded item budgets.
2. Introduce **Bounded Wall Sectors** connected via explicitly buffered inter-sector transfer chutes.
3. Evaluate accelerated execution *only* for explicitly constrained self-resetting modules (or an opt-in abstracted mature-sector mode)—never silently substituting fake physics behind live glass.

---

## 6. Certification, Diagnostics, Jam Recovery & Retrofits

### Hardened Two-Tier Certification
Certification is a reproducible stress test and measurement harness—not an exploitable checkbox. Reported speed is explicitly labeled **Tested Throughput** under the recorded feed profile.

1. **Brass Seal (`STEADY`) — Mass-Balanced Sustained Flow:**
   - Feeds reproducible seeded arrival patterns: **cold start, burst clusters, alternating mixes, and interrupted streams**.
   - Balance each material `m` over warm-up, measurement and drain, carrying closing inventory into the next interval. Count each offered item once per intake attempt. A rejection stays upstream.
     - Intake balance — `offered[m] == accepted[m] + rejected_at_intake[m]`
     - Cabinet balance — `initial_inventory[m] + accepted[m] + produced_by_recipe[m] == consumed_by_recipe[m] + delivered[m] + scrapped[m] + final_inventory[m]`
   - Record recipe inputs and outputs atomically. Cracking consumes one geode and produces one crystal and two gravel. Count each exit once by port, including relief transfers in delivered stock. Only destruction at a scrap sink counts as scrap. Only correct products at designated exits earn yield credit.
   - Measure tested throughput, sorting accuracy, losses, latency and peak load. Wrong-port delivery and undrained stock fail Brass.
2. **Gold Seal (`STALL-SAFE`) — Repeated Interruption & Auto-Recovery**
   - Run an unobstructed Brass control and matched trials with the same seeded offers and drive. After 60 s of warm-up, test each product exit separately, then all together, resetting between trials. Each trial runs three cycles of **15 s closed / 20 s open**. Record any relief throat that must remain clear.
   - Within **20 s of every reopening**, clear the accumulated queue back to the control inventory range and restore productive flow (at least **85%** of control throughput per product over the last 10 s of recovery). Use a continuous test feed with nonzero control output in each measurement window.
   - At each recovery deadline, require **≥85% of nominal tested yield** per product over the complete 35 s cycle. Compare correct deliveries per offered feed against the matched control. Rejections, relief and scrap earn no credit. Charring blocked rubber into `Carbon Charge` fails Gold even if the ledger balances. Any manual reset, persistent intake latch or uncontrolled overflow also fails.

### Wall Failure Diagnosis & Bench Regression
- **Exact Wall Replay** keeps a bounded rolling series of full-world Rapier2D checkpoints with matching game state (including recipe exposure, drives, signals, inventories, IDs and RNG) and tick-indexed external events. Restore the preceding checkpoint in a diagnostic copy and replay events in original order on the same build to scrub the original jam bit-exactly.
- **Bench Failure Test Profile** captures incoming offers by tick and port (item state, pose and velocity), shaft RPM history and exit blockage intervals. Apply these boundary conditions from a repeatable bench reset to test a revised blueprint deterministically. Cross-cabinet contacts remain available only in Exact Wall Replay.

### Day-One Jam Recovery & Five Pilot States
Show the first matching state in this priority order. The four faults override normal operation.

| Priority | Pilot | Trigger |
| --- | --- | --- |
| 1 | `Jammed` · flashing red-amber | Uncontrolled internal overflow, or occupied beyond the no-progress timeout. Suspend that timer during a controlled downstream hold. |
| 2 | `Relieving` · pulsing brass/teal | Excess stock is actively leaving through a spillover or relief throat. |
| 3 | `Blocked` · steady amber | A downstream exit is full. Closing the cabinet’s own intake preserves this indication even when empty. |
| 4 | `Starved` · hollow/dim | Intake open, internal inventory empty and no arrivals past the starvation timeout. |
| 5 | `Running` · steady green | Normal production, including ordinary gaps between arrivals. |

- **Feed Isolation Valve** pauses or diverts intake without removing ramps.
- **Causal Trace** highlights the first obstruction and affected upstream and downstream machines.
- **Recent Diagnostic Scrub** opens Exact Wall Replay at the onset of the fault.
- **One-Click Drain to Recovery Tray** transfers each loose item once to a visible tray at gutter elevation. Preserve exact identity, count and material state, including thermal exposure. Book the transfer as a nonproductive recovery exit and matching tray receipt. Every return to an upper line requires paid lifting work, including after a retrofit.

### Transactional, Versioned *"Retrofit All Copies"*
Blueprints are **immutable versions** (`v1`, `v2`, ...). Upgrading deployed cabinets on the macro wall runs a compatibility preflight first—showing a live summary such as *`12 installed · 8 compatible · 3 require rerouting · 1 awaiting drain`*:

| Blueprint Change | Retrofit Behavior |
| :--- | :--- |
| Internal change, unchanged ports | Eligible for batch replacement (previews throughput, latency & torque deltas) |
| Moved, removed, or retyped port | Creates new version; leaves incompatible copies running old version and flags them for reroute |
| Smaller chassis ("down-boxing") | Requires placement anchor choice and external connection check |
| Occupied or jammed cabinet | Drains contents cleanly into the recovery tray before swapping |
| Risky timing/rate upgrade | Supports **Canary Deploy**: upgrade 1 copy live before batch-upgrading the rest |

Material deltas are reserved atomically upfront and removed parts refunded once.

---

## 7. Materials, Physical Properties & Closed Recipe Graph

### Physical Property Matrix
Every manufactured item is a real rigid body whose physical properties govern how it must be sorted, moved, and transformed:

| Property | Values | Gameplay Consequence |
| :--- | :--- | :--- |
| **Mass** | `Light` · `Medium` · `Heavy` | Trips counterweighted seesaws, depresses spring trapdoors, resists airflow, sets drop-impact energy |
| **Bounce** | `Dead` · `Moderate` · `Super-Bouncy` | Separates on angled plates, leaps unbaffled ramps (passive bounces never gain free height!) |
| **Shape** | `Sphere` · `Lumpy` · `Flat Disk` · `Sticky Slug` | Spheres roll freely; lumpy geodes tumble erratically; sticky clay stalls on shallow ramps and requires belts/steep chutes |
| **Size** | `Small` · `Large` | Slotted sieves separate `Large` uncracked geodes from `Small` fragments (`Crystal` and `Slag`) |
| **Magnetism** | `None` · `Ferrous` · `Active Magnet` | Ferrous bends toward magnets; **Active Magnets** exert short-range, visually haloed, oak-shielded attraction and clump unless singulated |
| **Optics / Thermal** | `Opaque` · `Translucent` · `Heat-Sensitive` | Translucent crystals transmit beams through light sensors; heat-sensitive materials absorb surface energy to cure, glow, or char |

### The 5 Open-Air Physics Transformation Verbs (Closed Recipe Graph)
1. **Impact Cracking** *(Kinetic threshold via cam drop-hammer, boxing glove, OR sufficiently tall natural chimney drop onto an anvil — creating a direct height-vs-power trade)*:
   - `Raw Geode` *(Large, Heavy, Lumpy, Brittle)* $\rightarrow$ `1× Raw Crystal` *(Small, Light, Super-Bouncy, Translucent)* + `2× Slag Gravel` *(Small, Medium, Dead, Opaque)*
   - *Sorting note:* Slotted sieves separate uncracked `Large` Geodes from `Small` fragments; **angled-plate bounce separation** (and later optical sensors) separates `Super-Bouncy` Crystals from `Dead` Slag.
2. **Thermal Dwell** *(Surface energy absorbed inside a focused light/heat zone over $[t_{\min}, t_{\max}]$; opaque bodies absorb heat at surface contact rather than only at an unobstructed focal point)*:
   - Track continuous exposure `E` in equivalent heated seconds per item. Start at zero, add `1.0 s/s` in heat and subtract `0.25 s/s` outside heat, floored at zero.
   - On first heating, `0 ≤ E < 1.5` leaves a dead `Rubber Husk`. At `1.5 ≤ E ≤ 4.0` it becomes a stable, super-bouncy `Cured Rubber Ball`. Above `4.0` it chars irreversibly into dead `Carbon Charge` (early scrap, Tier 4 propellant). Cooling never reverses curing. Reheating resumes from the remaining exposure toward char.
   - Curing a stationary ball adds no kinetic energy. A self-ejecting kiln uses a small step-drop or gentle powered agitation to land the cured ball on an angled plate.
   - `Clay Slug` *(Sticky)* $\xrightarrow{2.0\text{–}4.0\text{s}}$ `Ceramic Bead` *(Smooth, hard, heatproof sphere)*
   - `Raw Crystal` $\xrightarrow{\text{Laser Focus}}$ `Optical Lens` *(Clear glass disk)*
3. **Hot-Forging** *(Thermal dwell + timed impact; cooling window is a tunable prototype parameter, starting ~4s; cooled iron returns cleanly to reheatable `Iron Nugget`)*:
   - `Iron Nugget` $\xrightarrow{\text{Heat}}$ `Hot Iron` *(glowing ~4s)* $\xrightarrow{\text{Impact Strike}}$ `Stamped Gear` *(Flat rolling disk)*
4. **Press-Fit Assembly** *(Two items seated in contact inside a cradle + Boxing Glove / Press Ram impulse)*:
   - `Stamped Gear` + `Cured Rubber Ball` $\rightarrow$ `Drive Assembly`
   - `Stamped Gear` + `Optical Lens` $\rightarrow$ `Clockwork Core`
   - `Ceramic Bead` + `Magnetized Core` $\rightarrow$ `Flux Bearing`
   - `Clockwork Core` + `Flux Bearing` $\rightarrow$ `Chronometer Module` *(endgame assembly)*
   - `Ceramic Bead` + `Carbon Charge` $\rightarrow$ `Workshop Rocket` *(demolition & endgame deliverable)*
5. **Induction Charging** *(Ferrous item passing through a powered induction coil)*:
   - `Iron Nugget` $\xrightarrow{\text{Coil + Power}}$ `Magnetized Core` *(Active Magnet)*

---

## 8. Power, Energy Conservation & Staged Networks

### Energy Conservation Rules (Protecting the Gravity Economy)
- **No Free-Energy Bouncers:** Unlike one-shot puzzles in *The Indirect Method*, passive **Springs** and **Trampolines** are energy-conserving/lossy—great for bounce separation and arc redirection, never climbing higher than drop height.
- **Lifting Always Costs Work:** Raising items upward requires mechanical drive torque (belt-wound **Jack-in-the-Box** launchers, motorized bucket ladders, powered blowers) or true counterweight drops.
- **No Perpetual-Motion Loops:** Each slag drop supplies at most `mgh` of gravitational potential energy. Shaft work equals the energy converted after losses, so mean torque is `W_shaft / Δθ` over the wheel’s rotation in radians. Lifting the slag back costs more work than the wheel recovers. Similarly, Tier 3 electrical conversion (`Generator → Motor`) enforces explicit conversion loss (`< 100%`) so closed power loops cannot create net energy.

### Staged Infrastructure Rollout
- **Phase 1 (Prototype / Tiers 0–2B) — Single Mechanical Network + Momentary Control:**
  - One clear **Mechanical Torque Network** with visible capacity vs. load gauges and proportional RPM sag when overloaded (`actualRPM = targetRPM × supply / load`). Early **Gerbil Wheels** run continuously (feed-pellet fuel logistics deferred until fuel routing becomes an interesting midgame choice).
  - **Momentary / Reversible Control Signals:** Teal wires driven by momentary Pressure Switches and Light Sensors with configurable release thresholds and hysteresis, actuating reversible Input Gates and Trapdoors (unlike one-shot latching puzzle switches).
  - **Independent Lamp Supply:** Early curing lamps draw from a simple wall supply so thermal onboarding isn't tangled with electrical power grids.
- **Phase 2 (Tiers 3–4) — Full Multi-Network Infrastructure:**
  - Unlocks **Generators**, **Solar Panels**, **Electric Motors** (reversible, high torque), **Heavy Brass Flywheels** (buffering spiky press/hammer loads), **1:2 / 2:1 Brass Gears**, **Optical Power Trunks** (mirror-routed beams vulnerable to physical obstruction), and cross-cabinet **Flax Pull-Cords**.

---

## 9. De-Crowded Tech Tree (Tiers 0 → 4)

The tiers group engineering capabilities. The starter campaign introduces the permanent magnet with the first Bench Box so Level 1 can teach magnetic sorting. Section 11 sets the campaign pace for duplication, Gold certification and the Pocket Box.

| Tier | Theme & New Feedstock | Chassis & Key Parts | Signature Chains | Core Engineering Tension |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0** | **Gravity & Brass**<br>*Mixed Iron + Rubber Husks* | **`10×6` Bench Box**<br>Permanent Magnet, Planks, Adjustable Counterweight Seesaws (with travel stops), Passive Singulator, Chutes, Floor Gutter | Magnetic or passive mass sorting into sustained delivery | Zero power—clean return-to-rest balance & singulation before burst feeds |
| **Tier 1** | **Crushing, Torque & Duplication**<br>*Raw Geodes* | **`6×12` Chimney Box**<br>Fan, Slotted Sieve, Continuous Gerbil Wheel, Through-Axles, Conveyors, 1:1 Gears, Cam Drop-Hammer, **Jack-in-the-Box** *(first whimsical continuous winder/launcher!)* | Geode Cracking (`Crystal + 2× Slag`) via hammer or tall drop; bounce separation; first vertical lift; **blueprint duplication** | **2:1 Slag byproduct ratio** (30 geodes/min → 90 bodies/min out) & height-vs-torque trade-offs |
| **Tier 2A** | **Rubber Curing & Gold Seals**<br>*(Existing feedstocks)* | **`6×6` Pocket Box**<br>Lamp, Magnifying Glass, Mirrors, Lens Ports, Momentary Pressure Switch, Reversible Input Gate, Teal Wires, Spillover Weir | Focal Kiln (`Rubber Husk → Cured Rubber Ball`, self-ejecting kilns!) | **Thermal dwell & sustained backpressure:** backed-up kilns char rubber $\rightarrow$ Gold-Seal stall-safe engineering & down-boxing into `6×6` |
| **Tier 2B** | **Clay & Hot-Forging**<br>*Raw Clay Slugs* | Escapement / Metered Throat, Anvil Heat-Transfer | `Clay Slug → Ceramic Bead`; **Hot-Forging** (`Iron → Hot Iron → Stamped Gear`) | **Sticky transport & ~4s cooling window:** tight kiln-to-anvil coupling or ballistic hot-throws |
| **Tier 3** | **Electricity, Presses & Ballistics**<br>*(Higher-rate spawners; optional gerbil feed pellets)* | **`12×10` Grand Cabinet**<br>Generator, Solar Panel, Electric Motor, Laser, Electromagnet, 2:1 Gears, Flywheel, Boxing Glove Press, Ballistic Catcher & Muzzle | `Raw Crystal → Optical Lens`; 2-input Press Assembly (`Drive Assembly`, `Clockwork Core`) | **1:1 Input Synchronization** (paired escapements + optical sensors prevent cradle jams) & flywheel torque smoothing |
| **Tier 4** | **Magnetics, Rockets & Expansion**<br>*(Brick-walled outer sectors)* | Induction Coil, Balloon Air Nozzle & Pop Pins, Cat/Mouse Critter Loops, Mega-Wall Sectors | `Magnetized Core`, `Flux Bearing`, `Chronometer Module`, `Workshop Rocket` (`Ceramic + Carbon Charge`) | **Self-clumping Magnetized Cores** break ordinary buffers; firing Rockets blasts open high-altitude ceiling spawners |

---

## 10. Vertical-Slice Prototype Spec & Codebase Audit

### Target Milestone 0: The Freeplay/Sandbox 4-Cabinet Playable Slice
Before building Tiers 2B–4, prove the entire crossover on **one workshop wall**:
- **Wall Setup:** 2× `Bench (10×6)`, 1× `Chimney (6×12)`, and 1× player-chosen fourth cabinet (`Bench`, `Chimney`, or `Pocket 6×6`).
- **Materials:** `Iron Nuggets`, `Rubber Husks`, `Raw Geodes` $\rightarrow$ `Raw Crystals`, `Slag Gravel`, `Cured Rubber Balls`, `Carbon Charge`.
- **Mechanics Included:** Passive mass/magnet sorting, geode cracking (hammer or drop) + bounce separation, single mechanical torque network (continuous gerbil wheel + through-axles + Jack-in-the-Box), momentary pressure switch + reversible gate, rubber curing kiln, Bench Certification (`Brass` + `Gold`), Exact Wall Replay, Bench Failure Test Profile, and jam recovery tray.
- **Scenario Arc:**
  1. Deliver sustained sorted `Iron` and `Crystals`.
  2. Demand escalates until a single sorter cannot keep up—prompting the player to **stamp a second copy** of their own blueprint.
  3. Delivery chutes periodically close—causing real internal pileups and inviting the player to earn a **Gold Seal** and **Retrofit All Copies**.

### Verification Gates (Must Pass Before Expanding Scope)
1. Players voluntarily improve and batch-retrofit an existing blueprint.
2. Verify both replay modes on a recorded jam.
   - **Exact Wall Replay** must reproduce identical per-tick world and game-state hashes through the jam, including after seeking backward.
   - **Bench Failure Test Profile** must drive a revised blueprint twice with identical captured inputs and produce matching delivery, inventory and fault logs across both runs. Confirm the fix clears the targeted failure where the original bench case reproduced it.
3. Repeated downstream stalls resolve automatically without lost or duplicated items.
4. Identical runs produce identical delivery logs regardless of camera pan/zoom.
5. A 30-minute continuous run maintains bounded item counts and flat memory usage.
6. Worst-case jammed walls hold target frame rates on desktop and tablet hardware.
7. **Decisive Playtest Metric:** *After fixing a jam, does the player immediately want to push production higher?*

### Codebase Reuse vs. New Engineering (`src/`)
Grounded in the current *Indirect Method* implementation:

| Subsystem | Strategy | Concrete Codebase Notes |
| :--- | :--- | :--- |
| Visual language, pegboard/oak/brass sprites, Web Audio Foley | **High reuse** | Preserves existing sunlit Scandinavian workshop look |
| Part editor, rotation dial, overlap checks, link tools | **Reuse + extend** | Scope placement to cabinet-local vs. wall-global transforms |
| Rapier2D body/joint recipes | **Selective reuse** | Reuse shapes and joints. Remove trampoline amplification in [mischief.ts](../../src/engine/mischief.ts) and fixed-speed coil spring launch in [src/engine/simulation.ts:983](../../src/engine/simulation.ts#L983) for passive bounce |
| Parts registry & item types | **Refactor / split** | [registry.ts](../../src/parts/registry.ts) is currently partial; create explicit `FactoryItem` and `CabinetFixture` models instead of overloading the puzzle union |
| Dynamic item lifecycle & continuous runtime | **New subsystem** | [simulation.ts](../../src/engine/simulation.ts) pre-builds fixed puzzle IDs/maps in its constructor; continuous spawn/transform/despawn needs dynamic indexing |
| Reversible controls, shared torque & surface heat | **New / rewrite** | Existing [switches & trapdoors](../../src/engine/simulation.ts) latch until Reset; [drives.ts](../../src/engine/drives.ts) uses fixed speed; [laser.ts](../../src/engine/laser.ts) heats only at unobstructed focus |
| Decoupled `8×` bench stepper, certification & diagnostic ring buffer | **New subsystem** | [useWorkshopLoop.ts](../../src/components/useWorkshopLoop.ts) caps at 4 ticks/frame; ghost trails and sandbox JSON do not store live simulation state |

---

## 11. Starter Campaign — Six Levels

Each row describes one fresh board. The Library carries forward even if you leave a board unfinished. The last column suggests how to grow your collection. The product baskets determine completion.

| Level | Single brass ceiling input | Bottom basket targets | Disposal | Workshop Library progression |
| --- | --- | --- | --- | --- |
| **1 · First Sort** | Iron + Rubber | 10 Iron | Surplus Bin for husks | Build and save your first **Magnetic Sorter** in a Bench Box. Pull iron aside and let husks roll past. |
| **2 · Geode Harvest** | Iron + Geodes | 10 Iron + 8 Crystals | Slag Bin | Stamp the Level 1 Sorter. Feed its nonmagnetic output into a new **Chimney Geode Crusher**. Separate bouncing crystals from gravel and save the Crusher. |
| **3 · Three-Way Workshop** | Iron + Rubber + Geodes | 10 Iron + 8 Crystals + 8 Cured Rubber | Scrap Bin | Reuse the Sorter and Crusher. Split husks from heavy geodes with a counterweighted seesaw inside a cabinet. Build and save a **Rubber Curing Kiln**. |
| **4 · Double Shift** | Iron + Rubber + Geodes at **2×** Level 3 speed | 20 Iron + 14 Crystals + 12 Cured Rubber | Scrap Bin | Stamp duplicate Library cabinets or save faster `v2` blueprints to handle the doubled flow. |
| **5 · Shutter Shift** | Iron + Rubber + Geodes | 14 Iron + 8 Crystals + 8 Cured Rubber | Scrap Bin | Periodic shutters close the product baskets. Upgrade the Library Sorter to **Gold Seal** on the bench and use **Retrofit All Copies** to handle backups. |
| **6 · Tight Quarters** | Iron + Rubber + Geodes | 12 Iron + 8 Crystals + 8 Cured Rubber | Scrap Bin | A compact oak frame leaves less routing space. Down-box the Sorter into a **`6×6` Pocket Box**, check its connections and save it alongside the original. |

Board labels use **Iron** for Iron Nuggets, **Rubber** for Rubber Husks, **Geodes** for Raw Geodes, **Crystals** for Raw Crystals and **Cured Rubber** for Cured Rubber Balls. Keep disposal bins open during shutter cycles. Plan for two pieces of Slag Gravel per cracked geode, so even the first eight crystals need a route for sixteen pieces of gravel.

---

## 12. Freeplay/Sandbox — Frozen Milestone 0 Four-Cabinet Benchmark

This continuous wall retains three ceiling sources, timed demand phases and sustained rate targets for the Section 10 verification gates. Run it independently of the six single-input campaign boards.


### Wall geometry and routing
Use a **40×28-cell wall** at **80 board units per cell** (`3200×2240`). Coordinates below are in cells from the upper-left corner, with positive y downward. Cabinet coordinates mark top-left anchors. The gutter and Recovery Tray sit at `y=28`. Start the scenario with Tier 1 available and unlock Tier 2A before minute 20.

| Slot | Anchor | Footprint | Feed and route |
| --- | --- | --- | --- |
| A · Bench Sorter | (2, 4) | 10×6 | Ceiling mix A. Send iron left and husks right. |
| B · Bench Sorter | (16, 4) | 10×6 | Stamp the identical A blueprint at minute 10. Use the same port orientation. |
| C · Chimney Crusher/Separator | (31, 4) | 6×12 | Crack ceiling geodes and bounce-sort crystals from gravel. Size for 12 geodes/min throughout. |
| D · Rubber Kiln | (12, 13) | 10×6 default | Merge both husk streams above the kiln. Discharge cured balls and char separately. |

Route A and B iron down separate lanes at `x=1` and `x=11` to a common chute at `(6,26)`. Route B’s iron through the gap between the sorters, passing above A’s husk ramp before descending left of D. Bring husks from the sorters’ right edges to `(15,13)` using the three rows above D. Before installing D, divert husks to a dedicated surplus bin there. Route cured balls to `(15,26)` and crystals to `(32,26)`. Always-open scrap bins at `(36,26)` and `(21,26)` consume **Slag Gravel** and **Carbon Charge** respectively, recording each disposal once. Optionally pass slag over a gravity wheel before disposal under Section 8.

### Ceiling supply and bounded stock
All three spawners sit at `y=0`, 2240 units above the gutter and 320 units above the receiving roofs.

| Source | Board position | Offered feed |
| --- | --- | --- |
| Mix A | (560, 0) | From start, 12 Iron Nuggets + 6 Rubber Husks/min |
| Mix B | (1680, 0) | From minute 10, identical to A |
| Geodes | (2720, 0) | 6 Raw Geodes/min initially, 12/min from minute 10 |

Each mixed source repeats iron, husk, iron evenly over 10 s. Offset B by half a mixed-feed interval. Offer geodes every 10 s, then every 5 s. One reference sorter handles 18 mixed items/min. Two supply 24 iron and 12 husks/min, enough for 10 cured balls/min at 85% yield. C produces up to 24 gravel/min alongside 12 crystals.

Cap wall stock at **256 loose bodies**, including sleeping items, cabinet contents, gutter and tray stock. Reserve two additional slots per intact geode against that same budget so cracking can always finish. Before spawning, require a clear mouth and room for the entire reservation. Skip blocked spawn attempts and count missed offers without queuing future bodies. Retire delivered and discarded bodies immediately. Keep diagnostic history in fixed-size rings. Verify bounded memory over 30 minutes, including a forced backup at the cap.

### Fourth-slot fit check
Reserve `[12,22) × [13,25)` for D. Each choice uses the same top inlet at `x=15` and leaves at least one row above the sinks. Adjust outlet ramps for each footprint.

| Kiln chassis | How it fits and handles dwell |
| --- | --- |
| 6×6 Pocket | Compact heated shelf, gated step-drop and angled ejector. Hold the queue on the unheated inlet ramp. |
| 10×6 Bench | Horizontal conveyor sets dwell with belt speed and leaves room for a cool exit buffer. |
| 6×12 Chimney | Staggered shelves meter exposure before a vertical drop onto a deflector. Use the extra height for cool staging. |

At 12 husks/min the mean spacing is 5 s. Target 2 s in heat, leaving 3 s per item for release and reset. Verify each variant with actual colliders, the merged feed and the Phase 3 shutter test. Require at least 10 cured balls/min without charring during holds. These are acceptance targets pending playtest.

### Delivery schedule

| Phase | Sustained net deliveries | Pressure on the build |
| --- | --- | --- |
| 1 · 0–10 min | 12 Iron Nuggets/min + 6 Raw Crystals/min | Run A and C with open deliveries. Divert surplus husks. |
| 2 · 10–20 min | 24 Iron Nuggets/min + 12 Raw Crystals/min | Enable B’s feed and double C’s input. Copy A to meet the doubled iron quota and prepare D. |
| 3 · 20+ min | Maintain Phase 2 rates + 10 Cured Rubber Balls/min | Feed D and cycle all three product shutters together, **25 s open / 15 s closed**, starting open. Earn Gold and batch-retrofit A and B for automatic recovery. |

Measure settled rates over complete 120 s windows (three shutter cycles in Phase 3), counting only correct deliveries. Each 40 s cycle requires 16 iron, 8 crystals and an average of 6⅔ cured balls. Allow each open chute at least 1 item/s so the iron line can clear six queued nuggets plus ongoing arrivals within 20 s. Keep scrap sinks open throughout.
