# Encapsulated Contraption Modules — *The Incredible Machine* × *Factorio* Design Plan (Rev. 2)

> **Working Concept:** *The Cabinetmaker's Factory* — A physicalized side-view factory builder set on a sunlit Scandinavian workshop pegboard wall, where you invent continuous Rube Goldberg contraptions inside fixed oak-and-brass cabinets, stress-test and certify them, and bolt them together under real gravity.
>
> *Revision 2 incorporates architectural and design review feedback: single authoritative physics simulation, `80`-unit chassis grid scale, closed recipe & energy economy, hardened certification with wall-failure reproduction, day-one jam recovery, transactional versioned retrofits, and a concrete 4-cabinet vertical slice.*

---

## 1. Core Vision & Locked Pillars

*The Incredible Machine* is one-shot, fragile, and episodic; *Factorio* is steady-state, continuous, and scales through abstraction. This concept fuses them around **three locked pillars** plus one strict **construction boundary**:

1. **Fixed Chassis Cabinets:** Every reusable player invention lives inside one of four standardized oak-and-brass pegboard chassis (`6×6`, `10×6`, `6×12`, `12×10`). Fixed sizes create spatial compression puzzles inside each box and clean modular tiling on the macro wall.
2. **Pure Physical Macro Wall:** Outside the cabinets, the workshop wall runs live 2D side-view physics under real gravity—open birch ramps, shared conveyors, mechanical belt line-shafts, mirror-bounced optical beams, and ballistic launches between cabinets.
3. **Physical Overflow Inside the Box:** Blocked outputs do not politely pause upstream for free. When a downstream ramp backs up, items physically pile up behind the cabinet's glass front and jam or overflow—unless the player engineers mechanical backpressure handling (spillover weirs, momentary pressure-switch cutoffs, counterweight clutches).
4. **Wall vs. Cabinet Boundary (*"Cabinets Do the Work; the Wall Connects Them"*):**
   - **Cabinet-mounted only:** All active sorting, processing, thermal, and assembly fixtures (magnets, fans, sieves, anvils, drop-hammers, focal heaters, presses, induction coils, escapements). This protects chassis compression puzzles and certification integrity.
   - **Open macro wall:** General transport and routing infrastructure (ramps, curved chutes, shared conveyors, drive shafts/belts, mirrors, passive/powered launchers & catchers, wall spawners/deliveries, floor reclamation gutter).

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

### Macro Layer — The Workshop Pegboard Wall
- **Competing Spatial Incentives:** Feed spawners and delivery chutes sit at deliberately inconvenient elevations and lateral offsets so layouts require real trade-offs between wall space, lifting torque, yield, and exposed ballistic shortcuts.
- **Early Duplication Milestone:** Delivery demand scales early enough that the player needs a **second copy of their own invention within the first 15–20 minutes**, establishing the core Factorio × TIM rhythm immediately.
- **Flush Mounting vs. Open-Air Plumbing:** Matching port slots on adjacent cabinets couple flush with zero air gap; spacing cabinets apart opens room for ramps, shared conveyors, drive shafts, optical beams, and parabolic arcs.
- **Oak Roofs as Debris Armor:** Sealed cabinets physically shield their internals from stray items overflowing from upper tiers, magnetic fields, and airflow; only open throats and optical apertures cross the frame.
- **Floor Reclamation Gutter (Balanced, Not Free):** A sloped brass trough runs along the bottom of the wall to catch spilled stock. Recovering spilled items consumes real lifting torque, vertical wall height, and sorting bandwidth—and the HUD displays **Recirculation Rate** alongside net deliveries (e.g., `20/min delivered · 65/min recirculated`) so sloppy dump-and-recycle loops visibly reveal their overhead.

### Anti-Soft-Lock Bootstrap Economy
- **Free Workbench, Paid Wall Deployment:** Stamping cabinets onto the wall consumes manufactured stock proportional to chassis size and internal parts; deleting or downsizing refunds parts.
- **Guaranteed Recoverability:** Basic open-wall timber ramps/chutes are free or generously capped, starting stock is recoverable upon teardown, and a permanent base delivery order (`Iron`) always replenishes construction stock so a failed prototype can never soft-lock the player.

---

## 4. Chassis Scale, Grid Contract & Perimeter Ports

### Unified Physical Scale
The existing *Indirect Method* codebase uses `20`-unit placement increments and `26.4`-unit decorative peg spacing ([src/types/game.ts](../../src/types/game.ts), [src/renderer/pegGrid.ts](../../src/renderer/pegGrid.ts)), with `56`-unit steel balls, `120`-unit gerbil wheels, and `200`-unit seesaws. A literal `6×6` at 20 units (`120×120`) cannot fit real contraptions.

- **Single World Scale:** Both Workbench and Macro Wall share one identical physical coordinate scale; camera zoom changes view and visual LOD only.
- **Chassis Cell Hypothesis (To Validate Empirically):** Define **1 chassis cell = `80` board units** (matching existing gear pitch and subdividing cleanly into **four `20`-unit placement steps**). Define the chassis grid independently of decorative peg artwork.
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
   - Enforces strict **material accounting**: `offered == delivered_per_port + scrapped + residual_inventory` across warm-up, sustained measurement, and post-feed drain phases.
   - Measures sustained throughput, per-port sorting accuracy, losses/unintended exits, latency distribution, and peak mechanical load. Storing stock in a giant empty bin or ejecting rejects out the wrong port fails certification.
2. **Gold Seal (`STALL-SAFE`) — Repeated Interruption & Auto-Recovery:**
   - Runs **multiple repeated shutter closures** across individual product exits and simultaneous downstream blockages (explicitly recording whether any relief outlet must remain clear).
   - To pass, the cabinet must survive sustained backpressure *and* **automatically resume productive operation and recover accumulated inventory** when the shutter reopens.
   - Hoarding 13 items in a passive bin for one brief stall, permanently latching the intake shut, dumping all output to the gutter, or requiring manual reset fails Gold.

### Signature Feature: *"Reproduce Wall Failure on Bench"*
- The active wall maintains a rolling diagnostic window around every cabinet (recent incoming item sequence, arrival timings, shaft RPM/torque history, and downstream blockage intervals).
- When a cabinet jams on the macro wall, one click opens its blueprint on the workbench **pre-loaded with the captured failing feed** so the player can replay the exact jam, engineer a fix, and verify it deterministically. (Where full-world cross-cabinet interactions caused the failure, a full-wall diagnostic scrub lets the player inspect the root cause before opening the bench.)

### Day-One Jam Recovery & 4-State Diagnostics
Physical overflow must spark redesign—never tedious manual cleanup of 40 wedged balls:
- **Four Distinct Cabinet Pilot States:**
  - `Starved` (hollow/dim) — no incoming feed
  - `Blocked` (steady amber) — downstream exit full, holding cleanly
  - `Relieving` (pulsing brass/teal) — safely diverting backpressure through overflow weir/throat
  - `Jammed` (flashing red-amber) — internal obstruction or uncontrolled overflow, with click-to-inspect causal summary
- **Four Built-In Recovery Interventions:**
  1. **Feed Isolation Valve:** Pause/divert intake into a cabinet without deleting ramps.
  2. **Causal Trace:** Highlight the first obstructing body and trace upstream/downstream impacted machines.
  3. **Recent Diagnostic Scrub:** Rewind the diagnostic recording to see *how* the jam started.
  4. **One-Click Drain to Recovery Tray:** Empties a jammed cabinet's loose contents into a visible workshop recovery tray—preserving strict material accounting while costing production downtime rather than player patience.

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
   - `Rubber Husk` *(Dead)* $\xrightarrow{1.5\text{–}3.0\text{s}}$ `Cured Rubber Ball` *(Super-Bouncy — enables self-ejecting rubber kilns!)*
   - `Rubber Husk` or `Cured Rubber` $\xrightarrow{>4.5\text{s overcook}}$ `Carbon Charge` *(Dead, charred — early nuisance scrap, intentionally harvested in Tier 4 as rocket propellant!)*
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
- **No Perpetual-Motion Loops:** Waste-slag gravity wheels generate torque strictly proportional to falling mass $\times$ height; lifting slag back up always consumes more work than dropping it recovers. Similarly, Tier 3 electrical conversion (`Generator → Motor`) enforces explicit conversion loss (`< 100%`) so closed power loops cannot create net energy.

### Staged Infrastructure Rollout
- **Phase 1 (Prototype / Tiers 0–2B) — Single Mechanical Network + Momentary Control:**
  - One clear **Mechanical Torque Network** with visible capacity vs. load gauges and proportional RPM sag when overloaded (`actualRPM = targetRPM × supply / load`). Early **Gerbil Wheels** run continuously (feed-pellet fuel logistics deferred until fuel routing becomes an interesting midgame choice).
  - **Momentary / Reversible Control Signals:** Teal wires driven by momentary Pressure Switches and Light Sensors with configurable release thresholds and hysteresis, actuating reversible Input Gates and Trapdoors (unlike one-shot latching puzzle switches).
  - **Independent Lamp Supply:** Early curing lamps draw from a simple wall supply so thermal onboarding isn't tangled with electrical power grids.
- **Phase 2 (Tiers 3–4) — Full Multi-Network Infrastructure:**
  - Unlocks **Generators**, **Solar Panels**, **Electric Motors** (reversible, high torque), **Heavy Brass Flywheels** (buffering spiky press/hammer loads), **1:2 / 2:1 Brass Gears**, **Optical Power Trunks** (mirror-routed beams vulnerable to physical obstruction), and cross-cabinet **Flax Pull-Cords**.

---

## 9. De-Crowded Tech Tree (Tiers 0 → 4)

| Tier | Theme & New Feedstock | Chassis & Key Parts | Signature Chains | Core Engineering Tension |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0** | **Gravity & Brass**<br>*Mixed Iron + Rubber Husks* | **`10×6` Bench Box**<br>Planks, Adjustable Counterweight Seesaws (with travel stops), Passive Singulator, Chutes, Floor Gutter | Passive mass sorting into sustained delivery | Zero power—clean return-to-rest balance & singulation before burst feeds |
| **Tier 1** | **Crushing, Torque & Duplication**<br>*Raw Geodes* | **`6×12` Chimney Box**<br>Permanent Magnet, Fan, Slotted Sieve, Continuous Gerbil Wheel, Through-Axles, Conveyors, 1:1 Gears, Cam Drop-Hammer, **Jack-in-the-Box** *(first whimsical continuous winder/launcher!)* | Geode Cracking (`Crystal + 2× Slag`) via hammer or tall drop; bounce separation; first vertical lift; **first mandatory blueprint duplication** | **2:1 Slag byproduct ratio** (30 geodes/min → 90 bodies/min out) & height-vs-torque trade-offs |
| **Tier 2A** | **Rubber Curing & Gold Seals**<br>*(Existing feedstocks)* | **`6×6` Pocket Box**<br>Lamp, Magnifying Glass, Mirrors, Lens Ports, Momentary Pressure Switch, Reversible Input Gate, Teal Wires, Spillover Weir | Focal Kiln (`Rubber Husk → Cured Rubber Ball`, self-ejecting kilns!) | **Thermal dwell & sustained backpressure:** backed-up kilns char rubber $\rightarrow$ Gold-Seal stall-safe engineering & down-boxing into `6×6` |
| **Tier 2B** | **Clay & Hot-Forging**<br>*Raw Clay Slugs* | Escapement / Metered Throat, Anvil Heat-Transfer | `Clay Slug → Ceramic Bead`; **Hot-Forging** (`Iron → Hot Iron → Stamped Gear`) | **Sticky transport & ~4s cooling window:** tight kiln-to-anvil coupling or ballistic hot-throws |
| **Tier 3** | **Electricity, Presses & Ballistics**<br>*(Higher-rate spawners; optional gerbil feed pellets)* | **`12×10` Grand Cabinet**<br>Generator, Solar Panel, Electric Motor, Laser, Electromagnet, 2:1 Gears, Flywheel, Boxing Glove Press, Ballistic Catcher & Muzzle | `Raw Crystal → Optical Lens`; 2-input Press Assembly (`Drive Assembly`, `Clockwork Core`) | **1:1 Input Synchronization** (paired escapements + optical sensors prevent cradle jams) & flywheel torque smoothing |
| **Tier 4** | **Magnetics, Rockets & Expansion**<br>*(Brick-walled outer sectors)* | Induction Coil, Balloon Air Nozzle & Pop Pins, Cat/Mouse Critter Loops, Mega-Wall Sectors | `Magnetized Core`, `Flux Bearing`, `Chronometer Module`, `Workshop Rocket` (`Ceramic + Carbon Charge`) | **Self-clumping Magnetized Cores** break ordinary buffers; firing Rockets blasts open high-altitude ceiling spawners |

---

## 10. Vertical-Slice Prototype Spec & Codebase Audit

### Target Milestone 0: The 4-Cabinet Playable Slice
Before building Tiers 2B–4, prove the entire crossover on **one workshop wall**:
- **Wall Setup:** 2× `Bench (10×6)`, 1× `Chimney (6×12)`, and 1× player-chosen fourth cabinet (`Bench`, `Chimney`, or `Pocket 6×6`).
- **Materials:** `Iron Nuggets`, `Rubber Husks`, `Raw Geodes` $\rightarrow$ `Raw Crystals`, `Slag Gravel`, `Cured Rubber Balls`, `Carbon Charge`.
- **Mechanics Included:** Passive mass/magnet sorting, geode cracking (hammer or drop) + bounce separation, single mechanical torque network (continuous gerbil wheel + through-axles + Jack-in-the-Box), momentary pressure switch + reversible gate, rubber curing kiln, Bench Certification (`Brass` + `Gold`), *"Reproduce Wall Failure on Bench"*, and jam recovery tray.
- **Scenario Arc:**
  1. Deliver sustained sorted `Iron` and `Crystals`.
  2. Demand escalates until a single sorter/crusher cannot keep up—prompting the player to **stamp a second copy** of their own blueprint.
  3. Delivery chutes periodically close—causing real internal pileups and inviting the player to earn a **Gold Seal** and **Retrofit All Copies**.

### Verification Gates (Must Pass Before Expanding Scope)
1. Players voluntarily improve and batch-retrofit an existing blueprint.
2. Players can diagnose *why* a jam occurred and reproduce it deterministically on the bench.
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
| Rapier2D body/joint recipes | **Selective reuse** | Reuse shapes/joints; disable free-energy boost in [mischief.ts](../../src/engine/mischief.ts) for passive bounce |
| Parts registry & item types | **Refactor / split** | [registry.ts](../../src/parts/registry.ts) is currently partial; create explicit `FactoryItem` and `CabinetFixture` models instead of overloading the puzzle union |
| Dynamic item lifecycle & continuous runtime | **New subsystem** | [simulation.ts](../../src/engine/simulation.ts) pre-builds fixed puzzle IDs/maps in its constructor; continuous spawn/transform/despawn needs dynamic indexing |
| Reversible controls, shared torque & surface heat | **New / rewrite** | Existing [switches & trapdoors](../../src/engine/simulation.ts) latch until Reset; [drives.ts](../../src/engine/drives.ts) uses fixed speed; [laser.ts](../../src/engine/laser.ts) heats only at unobstructed focus |
| Decoupled `8×` bench stepper, certification & diagnostic ring buffer | **New subsystem** | [useWorkshopLoop.ts](../../src/components/useWorkshopLoop.ts) caps at 4 ticks/frame; ghost trails and sandbox JSON do not store live simulation state |
