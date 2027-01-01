# Encapsulated Contraption Modules — *The Incredible Machine* × *Factorio* Design Plan

> **Working Concept:** *The Cabinetmaker's Factory* — A physicalized side-view factory builder set on a sunlit Scandinavian workshop pegboard wall, where you invent continuous Rube Goldberg contraptions inside fixed oak-and-brass cabinets, stress-test and certify them, and bolt them together under real gravity.

---

## 1. Core Vision & Locked Pillars

*The Incredible Machine* is one-shot, fragile, and episodic; *Factorio* is steady-state, continuous, and scales through abstraction. This concept fuses them around **three locked design pillars**:

1. **Fixed Chassis Cabinets:** Every reusable player invention lives inside one of four standardized oak-and-brass pegboard chassis (`6×6`, `10×6`, `6×12`, `12×10`). Fixed sizes create spatial compression puzzles inside each box and clean modular architecture on the macro wall.
2. **Pure Physical Macro Wall:** Outside the cabinets, the workshop wall is still live 2D side-view physics under real gravity—open birch ramps, shared conveyors, mechanical belt line-shafts, mirror-bounced optical beams, and parabolic ballistic launches between cabinets.
3. **Physical Overflow Inside the Box:** Blocked outputs do not politely pause upstream for free. If a downstream ramp backs up, items physically pile up behind the cabinet's glass front and jam or overflow—unless the player engineers real mechanical backpressure handling (spillover weirs, pressure-switch cutoffs, counterweight clutches).

### Aesthetic Continuity
Built directly on [The Indirect Method's design language](../design-plan.md):
- **Camera:** Straight-on orthographic 2.5D flat-lay for 1:1 hitbox readability.
- **Materials & Palette:** Sunlit cream-birch perforated pegboard (`#F2EADF`), natural blonde oak cabinet frames, beveled glass fronts, brushed brass hardware, matte terracotta, muted teal, ivory, dark gunmetal steel, and charcoal rubber belts.
- **Lighting:** Soft directional upper-left studio shadows cast onto the pegboard.

---

## 2. Visual Concept Art

### Macro Workshop Wall (*"Sector 02 · Crusher Line"*)
![Macro Workshop Wall](concept-01-macro-wall.jpg)

Sealed oak-and-glass cabinets linked across the open pegboard wall by birch ramps, a shared conveyor, teal motor drive belts, an optical laser power feed, a parabolic crystal launch into a padded catcher funnel, and a bottom brass floor reclamation gutter. Note the center cabinet's glowing amber warning jewel as backed-up steel balls visibly pile up on its seesaw and spill out its side relief throat.

### Cabinet Workbench & Blocked-Output Certification (*"Stall Test"*)
![Cabinet Workbench and Certification](concept-02-cabinet-workbench.jpg)

Zoomed into an open `10×6` Bench chassis during an `8×` turbo certification run. The striped red-and-brass stall shutter has closed over the upper-right exit; backed-up steel balls depress a yellow pressure switch wired to the input trapdoor while excess balls crest a wooden overflow weir out the lower-right relief throat to earn a **Gold Seal**.

### Fixed Chassis & Perimeter Ports Kit Sheet
![Fixed Chassis and Perimeter Ports Kit Sheet](concept-03-chassis-kit.jpg)

The four proportional chassis silhouettes (`POCKET 6×6`, `BENCH 10×6`, `CHIMNEY 6×12`, `GRAND 12×10`) above the standardized perimeter port fittings (Damper Entry Throat, Ballistic Catcher Funnel, Spring Launch Muzzle, Through-Axle Drive Hub, Optical Lens Aperture, Power/Signal/Rope Grommet Block) and the **Brass (Steady)** vs. **Gold (Stall-Safe)** certification medallions.

---

## 3. Two-Scale Core Loop

### Micro Layer — Inside the Cabinet (Workbench)
- Double-clicking any cabinet opens its brass latches onto a focused pegboard interior bounded by a thick oak frame.
- **Free Prototyping:** Tinkering inside the workbench uses infinite unlocked parts so experimentation never feels punishing.
- Perimeter ports snap to discrete slots along the four oak walls, defining the physical contract between the inside contraption and the outer factory wall.

### Macro Layer — The Workshop Pegboard Wall
- **Height = Potential Energy:** Gravity pulls downward across the entire wall. Moving items downhill is free; lifting materials upward requires player-built vertical lifter cabinets (counterweight hoists, trampoline bounce towers, pneumatic updraft chimneys, belt ladders).
- **Flush Mounting vs. Open-Air Plumbing:** Aligning matching exit/entry throats on two adjacent cabinets lets items roll straight across with zero gap. Leaving open pegboard space lets you route ramps, shared conveyors, drive belts, optical power trunks, and ballistic arcs.
- **Oak Roofs as Debris Armor:** Sealed cabinets physically shield their internals from stray items overflowing from upper tiers—runaway balls clatter off cabinet roofs while exposed external ramps and laser beams remain vulnerable.
- **Floor Reclamation Gutter:** A sloped brass trough along the bottom edge of the workshop wall catches spilled items so players can route stray parts into a floor-level elevator and universal re-sorter.
- **Paid Deployment & Retrofitting:** Stamping copies of a certified cabinet onto the macro wall costs real manufactured workshop stock proportional to its chassis and internal parts. Refining a blueprint and hitting **Retrofit All Copies** upgrades every deployed instance, refunding saved parts and freeing wall space.

---

## 4. Fixed Chassis & Standardized Perimeter Ports

### The Four Chassis Archetypes

| Chassis | Grid Size | Natural Mechanical Role |
| :--- | :---: | :--- |
| **Pocket Box** | `6×6` | High-density "golf" modules: passive magnetic/air splitters, optical clock choppers, compact gearboxes, spring launchers, check valves |
| **Bench Box** | `10×6` | Horizontal processes: conveyor dwell-time kilns, seesaw batch hoppers, buffered sorters with internal spillover chutes |
| **Chimney Box** | `6×12` | Vertical energy machines: bucket elevators, trampoline bounce towers, pneumatic lifts, drop-hammer crushers needing fall height |
| **Grand Cabinet** | `12×10` | Heavy multi-input assemblies: synchronized 2-input press-fit assemblers, combined crusher-and-sieve machines, multi-gerbil torque engines |

### Perimeter Port Fittings

| Port Type | Interface | Notes |
| :--- | :--- | :--- |
| **Damper Entry Throat** | Standard item intake | Built-in curved brass baffle normalizes incoming drop speed within its rated envelope so macro feeds match bench tests |
| **Ballistic Catcher Funnel** | High-speed item intake | Wide padded terracotta-and-brass mouth built to catch parabolic throws across open factory air |
| **Exit / Launch Muzzle** | Item discharge | Standard gravity roll-out throat, or angled spring launch muzzle for ballistic macro routing |
| **Through-Axle Drive Hub** | Mechanical torque (`RPM` + `Nm`) | Muted-teal collar with brass gear/belt hub; transmits rotation into or out of a cabinet |
| **Optical Lens Aperture** | Light / laser beam | Beveled glass porthole passing solar or laser beams through the oak wall |
| **Binding Posts & Rope Grommet** | Gold power, teal signal, flax rope | Electrical power/logic terminals and mechanical pull-cord eyelets |

---

## 5. Certification, Backpressure & Glass-Front Hydration

### Bench Certification & Two-Tier Seals
Before sealing a cabinet blueprint, the player pulls the **Certify Lever** (`4×`–`8×` turbo simulation):

1. **Steady-State Run → Brass Seal (`STEADY`):**
   - Feeds realistic burst rates, spacing jitter, and mixed item orders into the inputs with open outputs.
   - Measures and stamps a **Brass Spec Plate** on the cabinet: **Max Certified Rate (`items/min`)**, **Transit Latency (`s`)**, **Yield / Scrap %**, **Torque Draw (`Nm`)**, and **Material Stamp Cost**.
   - Marked **Unbuffered** if it skips or fails the stall test—still deployable, provided outputs stay clear.
2. **Blocked-Output Stress Test → Gold Seal (`STALL-SAFE`):**
   - Midway through the run, a striped brass shutter slams closed over each output throat for 15 seconds while inputs keep arriving.
   - To pass, the internal contraption must survive without jamming: either diverting excess stock out a side **Spillover Throat** via a weir baffle, or tripping a **mechanical/signal cutoff** (pressure switch + input trapdoor, seesaw clutch, or external Full signal) until the shutter reopens.

### Simulation Bridge: Certified Curve ↔ Live Rapier2D Hydration
To support hundreds of cabinets at 60 FPS without losing authentic physics chaos:
- **Inside Operating Envelope** (input rate $\le$ certified max, shaft RPM in spec, outputs unblocked, zoomed out): A sealed cabinet executes its deterministic **Certified Transfer Model** derived directly from its bench run (preserving exact latency, yield, and exit velocities).
- **On Any Envelope Breach or Close Zoom** (output throat physically clogged on the external ramp, feed rate exceeds rating, drive-shaft torque sags, or camera zooms in): The cabinet seamlessly **hydrates live Rapier2D physics** pre-seeded with its in-transit items, lights its **amber overload pilot jewel**, and visibly simulates the real pileup, seesaw stall, or spillover behind the glass front.

---

## 6. Physical Property Matrix & Open-Air Transformation Verbs

Every material is a real rigid body whose physical properties drive sorting, transport, and processing—no UI filter splitters and no black-box assemblers.

### Item Physical Dimensions
- **Mass** (`Light` / `Medium` / `Heavy`) — seesaw thresholds, spring trapdoors, fan deflection, impact energy.
- **Bounce / Restitution** (`Dead` / `Moderate` / `Super-Bouncy`) — anvil separation, trampoline climbing, spill risk.
- **Shape** (`Sphere` / `Lumpy` / `Flat Disk` / `Sticky Slug`) — rolling vs. sliding; sticky clay stalls on shallow ramps and demands belts or steep chutes.
- **Size** (`Small` / `Standard`) — slotted grizzly sieves separate small crystals and gravel from full-size spheres.
- **Magnetism** (`None` / `Ferrous` / `Active Magnet`) — permanent magnets bend ferrous stock; **Active Magnets** attract nearby iron and clump together unless singulated!
- **Optics & Thermal** (`Opaque` / `Translucent` / `Heat-Sensitive`) — translucent crystals pass lasers cleanly; heat-sensitive materials cure, glow, or char under focal beams.

### The 5 Physics Recipe Verbs

1. **Impact Cracking:** Kinetic strike above energy threshold $E_{\text{crack}}$ (cam drop-hammer, boxing glove, or chimney drop onto anvil).
   - `Raw Geode` $\rightarrow$ `1× Raw Crystal` *(small, bouncy, translucent)* + `2× Slag Gravel` *(small, dead, opaque)*
2. **Thermal Dwell (Curing / Firing / Melting):** Hold an item inside a focused light or flame zone for $[t_{\min}, t_{\max}]$; under-dwelling leaves it raw, backing up chars or shatters it.
   - `Rubber Husk` *(dead)* $\xrightarrow{1.5\text{–}3.0\text{s}}$ `Cured Rubber Ball` *(super-bouncy)*
   - `Clay Slug` *(sticky)* $\xrightarrow{2.0\text{–}4.0\text{s}}$ `Ceramic Bead` *(smooth, low-friction, heatproof)*
   - `Raw Crystal` $\xrightarrow{\text{Laser Focus}}$ `Optical Lens` *(clear glass disk)*
3. **Hot-Forging (Thermal + Timed Strike):** Heat ferrous stock until glowing warm amber (**4-second cooling window**), then strike on an anvil before it cools.
   - `Iron Nugget` $\xrightarrow{\text{Heat}}$ `Hot Iron (4s)` $\xrightarrow{\text{Strike}}$ `Stamped Gear Blank`
4. **Press-Fit Assembly (2-Item Sync + Ram):** Seat two items touching in a cradle and punch them together with a Boxing Glove or Drop-Hammer.
   - `Stamped Gear` + `Cured Rubber` $\rightarrow$ `Drive Assembly`
   - `Stamped Gear` + `Optical Lens` $\rightarrow$ `Clockwork Core`
   - `Ceramic Shell` + `Charge` $\rightarrow$ `Workshop Rocket`
5. **Induction Charging:** Pass ferrous stock through a powered coil.
   - `Iron Nugget` $\xrightarrow{\text{Coil + Power}}$ `Magnetized Core` *(actively magnetic)*

---

## 7. Three Physical Infrastructure Networks

1. **Mechanical Torque (`RPM` + `Nm`):**
   - Drivers: Gravity Counterweight Wheel (`1–2 Nm`), Gerbil Wheel (`2 Nm`, consumes `1 Feed Pellet / 20s`), Windmill (`2–4 Nm`), Electric Motor (`8 Nm`, reversible).
   - Loads: Conveyor (`1 Nm`), Cam Hammer (`2 Nm`), Generator (`3 Nm`), Jack-in-the-Box (`1.5 Nm`).
   - **Real RPM Sag:** When load exceeds supply, shaft RPM drops proportionally (`actualRPM = targetRPM × supply / load`)—stretching kiln dwell times and shortening ballistic arcs. **Brass Flywheels** smooth spiky loads; **1:2 / 2:1 Gears** trade speed for torque.
2. **Electrical & Optical Power:**
   - Belt-driven **Generators** and beam-lit **Solar Panels** feed Gold Power Leads to Electromagnets, Lamps, Lasers, Motors, and Induction Coils.
   - **Optical Power Trunks** beam energy across open pegboard via mirrors into cabinet Lens Apertures (vulnerable to physical beam interruption from runaway debris).
3. **Signals & Pull-Cords:**
   - **Teal Signal Wires** link Pressure Switches, Light Sensors, and Cabinet Full Sensors to Input Gates, Trapdoors, Clutches, and Boxing Gloves.
   - **Flax Pull-Cords** transmit physical tension over pulleys from counterweight buckets to release latches and pull-cord lamps.

---

## 8. The 5-Tier Tech Tree

Progression is driven by **Workshop Delivery Milestones** (steady deliveries to wall Delivery Chutes) and **manufacturing physical stock** to stamp new cabinets.

| Tier | Theme & New Feedstock | Chassis & Parts Unlocked | Signature Chains | Core Engineering Tension |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0** | **Gravity & Brass**<br>*Mixed Iron + Rubber Husks* | **`10×6` Bench Box**<br>Planks, Seesaws, Chutes, Baffles, Buckets, Pulleys, Floor Reclamation Gutter | Passive mass sorting via counterweighted seesaws | Zero power—pure gravity and balance |
| **Tier 1** | **Crushing & Critter Torque**<br>*Raw Geodes + Feed Pellets* | **`6×12` Chimney Box**<br>Magnet, Fan, Slotted Sieve, Gerbil Wheel, Through-Axles, Conveyors, 1:1 Gears, Cam Drop-Hammer | Geode Cracking (`Crystal + 2× Slag`) & first vertical Lifter Chimneys | **Byproduct disposal:** `2× Slag` per Crystal jams crushers unless separated & routed |
| **Tier 2** | **Heat, Optics & Gold Seals**<br>*Raw Clay Slugs* | **`6×6` Pocket Box**<br>Lamp, Magnifying Glass, Mirrors, Lens Ports, Light Sensor, Pressure Switch, Input Gate, Escapement, Spillover Weir | Focal Kilns (`Cured Rubber`, `Ceramic Bead`) & **Hot-Forging** (`Iron → Hot Iron → Gear`) | **Dwell-time & 4s cooling window:** Backed-up kilns char stock $\rightarrow$ Gold-Seal stall safety & down-boxing into `6×6` |
| **Tier 3** | **Electricity, Presses & Ballistics**<br>*Higher-rate ceiling spawners* | **`12×10` Grand Cabinet**<br>Generator, Solar Panel, Electric Motor, Laser, Electromagnet, 2:1 Gears, Flywheel, Boxing Glove Press, Trampoline, Ballistic Catcher & Muzzle | Laser Lens Polishing & 2-input Press Assembly (`Gear + Lens → Clockwork Core`) | **1:1 Sync & Torque Spikes:** Paired escapements + optical AND-gates prevent cradle jams; flywheels stabilize shafts |
| **Tier 4** | **Magnetics, Rockets & Expansion**<br>*Brick-walled outer sectors* | Induction Coil, Balloon Air Nozzle & Pop Pins, Fuse Spool, Rocket Press, Mega-Wall Expansion | `Magnetized Core`, `Chronometer Module`, `Workshop Rocket` | **Self-clumping Magnetized Cores** break ordinary buffers; firing Rockets blasts open high-altitude ceiling spawners |

### Signature Emergent Mechanics
- **Waste-Slag Gravity Power:** Drop unwanted `2× Slag` byproduct down a tall `6×12` bucket-wheel chimney to turn waste mass into free mechanical torque.
- **Ballistic Hot-Forging:** Beat the 4-second cooling timer by launching glowing `Hot Iron` from a Kiln's Spring Muzzle across open air directly onto a Forge Chimney's anvil.
- **Self-Ejecting Rubber Kilns:** Because `Rubber Husks` turn super-bouncy the moment they cure, placing them on a tilted vibrating anvil under heat lets finished balls literally bounce themselves over the exit lip without any sensor.
- **High-Altitude Expansion:** Demolishing brick walls in outer sectors unlocks higher ceiling spawners—literally granting more gravitational potential energy per minute.

---

## 9. Iteration Backlog & Open Questions

Topics to refine next as we iterate on this plan:

1. **Grid & Port Coordinate Spec:** Exact peg dimensions for each chassis (`6×6`, `10×6`, `6×12`, `12×10`), wall thickness, internal playable peg count, and discrete port slot spacing so flush-mounting is 100% deterministic.
2. **Retrofit Semantics:** When a player edits a blueprint and clicks *Retrofit All Copies*, what happens if a port moved by 1–2 pegs on already-placed cabinets on the macro wall? (Auto-highlight mismatched copies vs. lock port slots during in-place retrofit vs. allow creating `v2` alongside `v1`?)
3. **Vertical-Slice Prototype Scope:** Scoping a playable Tier 0–2 slice on top of *The Indirect Method*'s existing Rapier2D WASM + Canvas 2D engine (`Iron`, `Geode`, `Rubber`; `Crack` + `Heat`; `6×6` / `10×6` / `6×12`; live Workbench Certification + Macro Wall with 4–6 cabinets).
4. **Early TIM Whimsy:** Whether classic *Indirect Method* movers (**Cats & Mice**, **Balloons**, **Jack-in-the-Box**) should enter earlier (Tier 1–2) as quirky alternatives to belts and elevators rather than waiting for Tier 3–4.
5. **Workshop UX Ergonomics:** Live "ghost-until-bolted" placement on the running macro wall, 15-second ring-buffer rewind for diagnosing off-screen jams, and shaded dispersion-envelope trajectory trails.
