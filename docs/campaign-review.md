# The Indirect Method · Campaign review

## Rebalanced campaign

The [campaign order](../src/levels/campaignLevels.ts) still maps 55 campaign puzzles and five optional challenges to their original save IDs. Completions and personal bests follow the ID. A saved build is restored only if the board and inventory still match.

Every reference solution uses the entire tray. Players can still discover a shorter solution. The game checks what the machine does, so placing unused parts in a corner has no effect. An act starts with a new idea and combines it with earlier ones. This sometimes means fewer pieces at the start of an act or when timing becomes the main challenge.

| Levels | Tray size | What the player learns |
| --- | --- | --- |
| 01–05 Gravity & Motion | 2–3 | Join ramps, catch the end of a domino chain, bounce over a barrier and bank a seesaw launch. |
| 06–10 Power & Forces | 2 | Drive a conveyor, reverse a balloon’s course, bridge a magnetic crossing and connect two separate drops. |
| 11–15 Triggers & Precision | 2–3 | Combine reflections, switches and mechanical releases in one machine. |
| 16–20 Workshop Machines | 3–4 | Reverse drives and time a cut in a moving rope. |
| 21–25 Master Inventor | 3–6 | Split paths, share one power source and synchronize two loads. |
| 26–30 Ropes & Gravity | 3–6 | Build a pendulum, rig a hoist and manipulate both ends of a seesaw. |
| 31–35 Mechanical Mischief | 3–6 | Turn repeated impacts into a precisely directed punch or gear reversal. |
| 36–40 Power & Timing | 4–6 | Supply power and control its timing independently. |
| 41–45 Sparks & Smoke | 4–6 | Aim light, time ignition, protect other objects and chain rocket launches. |
| 46–50 Animal Antics | 3–7 | Link an animal’s movement to a release and coordinate two chases. |
| 51–55 Clockwork Chaos | 4–7 | Combine a hoist, reflected light, a motor and a spring-loaded launch. |
| 56–60 Optional challenges | 6–8 | Adjust part lengths and coordinate several machines on one board. |

## How to check a change

- Run `pnpm test`. Each untouched board must stay unsolved for 30 seconds. Each reference solution must fit on the normal grid, win before the reset deadline within 12 seconds, and still work in reverse build order with player-generated IDs. Removing any one part or player connection must break that build. Removing a pulley also tests the shorter rope path.
- Keep the placements forgiving. The tests move each piece independently through a three-by-three grid centered on the reference position. At least six positions must work for most parts, eight for magnets and three for meshing gears. Separate checks try adjacent angles.
- Run `pnpm test --mode puzzle-shortcuts` for the slower physics search. It tries single pieces on an 80-unit grid, both alone and with available reference connections. It also removes a piece, retains usable links and tries a one-step move, rotation or flip on each remaining part. These checks sample possible shortcuts. They cannot establish a global minimum, especially with free rotation, resizing and alternative wiring.
- Check that the goal text explains each condition. A route follows the same ball, bucket, domino or mouse through distinct objects in order. Only player planks count toward a plank step. A drive needs an active belt from the named source to the named load. Both goals use events from the simulation and accept different placements.

## Acts 1–3

**First Roll** teaches two connected slopes. **Domino Effect** uses one plank at each end of the chain. **Spring Fling** routes the ball under one barrier and over the next. **Seesaw Launch** puts the bell behind the arc of a direct shot. **Curved Descent** turns a vertical drop into a horizontal roll. The steel ball leaves the chute fast enough to cross two staggered planks.

**Belt Drive** combines a powered ride and a landing. **Up & Away** sends the balloon around a shelf and back with a second fan. In **Magnetic Shift**, the magnet helps the steel ball clear a low wall after it leaves the chute. A plank catches it on the far side. In **Trapdoor Release** and **Counterweight**, one ramp starts the release and the second catches the other ball. The player chooses a wire in the first puzzle and a routed rope in the second.

**Laser Gate** introduces a single reflection. **Light Bounce** adds staggered walls and a one-second hold. **Chain Reaction** uses a domino switch to reverse a conveyor. **Magnetic Sort** separates two balls and tracks the rubber ball’s landing. **The Grand Machine** links the high switch to a laser. The sensor opens a trapdoor so a falling ball can load the bucket and pull the bell.

## Act 4 — Workshop Machines

The [five machine puzzles](../src/levels/machineLevels.ts) count toward campaign progress. The first three introduce windmills, gears and scissors. The last two focus on timing and combining mechanisms.

| Level | What to try |
|---|---|
| 16 Catch the Wind | Belt a windmill to the conveyor. Catch the drop below the wall in a chute and carry the ball across the gap to a plank. |
| 17 Missing Teeth | Reverse the conveyor and place a seesaw so the steel ball launches the lighter one. |
| 18 Snip & Spring | Drop steel on the red handles to free the seesaw, then bounce the rolling ball over a wall. |
| 19 Perfect Timing | Place the blades across the hoist, time a balloon’s ascent so the falling bucket hits the seesaw, and build a backstop to catch the launched ball. |
| 20 Full Circle | Wire the switch to the fan, cut the bucket loose and send the rubber ball back to the bell. |

The tests check that either gear can go in first on 17 and that four nearby balloon placements work on 19. On 20 the output belt must stay on the same roller while the machine waits for the switch and after the windmill starts.

## Act 5 — Master Inventor

The [five Master Inventor puzzles](../src/levels/masterLevels.ts) combine mechanisms introduced in earlier acts. Each reference solution uses every part in its tray. Other solutions still count.

| Level | Decision for the player |
| --- | --- |
| 21 Light Work | Aim the laser, connect the magnet and guide the balls into separate marked baskets. Both must stay filled together. |
| 22 Pop Goes the Motor | Use two fans to steer a balloon under the conveyor, then power the return trip. |
| 23 Double Duty | Use one fan to steer the rubber ball and drive a reversing gear pair that loads a counterweight. |
| 24 Return Flight | Roll steel into the handles during the swing and angle a spring to bounce the bucket back into the ball on the shelf. |
| 25 The Works | Free the seesaw to start the domino row, wire the fan, complete the gear train and launch the returning ball under the shelf. |

The tests check each player connection independently, allow at least five nearby fan positions on Double Duty and verify that The Works can be assembled in reverse order.

## Act 6 — Ropes & Gravity

The [five rope puzzles](../src/levels/gravityLevels.ts) begin with balloon lift and a rebound in Light Touch. Wake-Up Call needs a hanging bucket to swing into the gerbil wheel. In Freight Lift the steel ball must roll over two planks before its weight can lift the other bucket. Point Taken combines a cut, a balloon pop and a spring launch. In Under Tension, the player hoists one end of a seesaw while freeing the other, sending the rubber ball into a wheel that drives a gear.

## Act 7 — Mechanical Mischief

The [five mischief puzzles](../src/levels/mischiefLevels.ts) build up to a chain of impacts. Third Time Up needs successive bounces to reach the scissors. In Second Wind a released balloon presses the bellows. Right Hook turns a rolling steel ball into a punch that swings a bucket into the wheel. Special Delivery sends a domino from a plank into the wheel with a punch. In One-Two Punch the wheel drives a reversing gear train whose side gear pops the release balloon.

The tests remove each reference piece and link in turn and verify that one-gear belt shortcuts cannot unlock or reverse One-Two Punch.

## Act 8 — Power & Timing

The [power puzzles](../src/levels/powerLevels.ts) separate electricity from control. In First Light a generator powers the laser that lights the sensor. Burn After Reading uses a fuse to free the seesaw and needs a motor-driven conveyor for the crossing. Cross Fire combines a timed bucket release with a wind-powered laser. Hot Start uses one generator for both the laser and the conveyor motor.

In Catch the Draft the player rigs both the wheel-generator power train and a two-second fuse (`width: 160`) so the fan catches a rising balloon at bell height. A quarter second earlier or later misses the bell. The tests check both misses.

## Act 9 — Sparks & Smoke

The [sparks puzzles](../src/levels/sparksLevels.ts) introduce sustained goals, protected parts and exits through a particular edge of the frame.

| Level | Decision for the player |
|---|---|
| 41 In Focus | Switch on the flashlight by impact, turn its beam with two mirrors and focus heat on the wick for a full second. |
| 42 Skywriter | Roll the steel ball into the flashlight button, focus light onto a stretched fuse and steer the rocket out the top edge. |
| 43 Afterburn | Switch on the flashlight and focus the reflected light onto an angled fuse, break two brick walls and light both candles in flight. |
| 44 Birthday Surprise | Tether two balloons clear of pins while waking a powered fan that keeps all three candles out for three seconds. |
| 45 Smoke Signals | Burn a fuse to launch the first rocket. The falling steel ball hits a switch that starts the second ignition. Pop both balloons. |

## Act 10 — Animal Antics

The [animal puzzles](../src/levels/animalLevels.ts) combine chases with switches, signals, rockets and optics.

| Level | Decision for the player |
| --- | --- |
| 46 Hide & Squeak | Choose where to place the cat and bridge a two-stage drop to the mouse hole. |
| 47 Gone Fishing | Lure the cat across a switch, wire the release and reverse the motor-driven conveyor to deliver the steel ball. |
| 48 Room Service | Bridge the mouse chase to signal a release, then use wind power to run the conveyor motor. |
| 49 Catapult | Distract the cat, breach the brick wall by rocket and bounce the mouse onto a high landing plank. |
| 50 House Guests | Chain an upstairs chase into a generator-powered optical relay that opens the downstairs run. |

## Act 11 — Clockwork Chaos

The [clockwork puzzles](../src/levels/clockworkLevels.ts) add one placement at a time until Air Mail, then add a power connection in Midnight Special.

| Level | Decision for the player |
| --- | --- |
| 51 Wind It Back | Roll the rubber ball into the wheel, fill the two-gear gap and wind the box to launch the steel ball left over the wall. |
| 52 Pull for Light | Ramp steel into a pulley hoist to light the bulb, bend its beam around a baffle with two mirrors and focus on the wick. |
| 53 Sun Mill | Route laser light around a screen to power the fan, catch its breeze to reverse the gear-driven conveyor and bridge the drop. |
| 54 Air Mail | Wind the box by windmill to toss steel into the bulb hoist, then turn and focus the bulb onto a stretched rocket fuse. |
| 55 Midnight Special | Hoist the bulb on, snake light around the screen to the solar panel, reverse the motor train to launch the mouse and distract the cat. |

Preinstalled belts reserve their driver hubs. This keeps the gear gaps meaningful in Wind It Back and Sun Mill. A low divider in Midnight Special keeps the bucket from swinging under the falling steel ball.

## Optional challenges

The [five challenges](../src/levels/challengeLevels.ts) have their own progress count. Solving Midnight Special unlocks the first challenge, and each win opens the next. Their trays allow plank, conveyor and fuse length adjustment. The final reference build uses eight pieces and five player connections.

| Level | Decision for the player |
| --- | --- |
| 56 Split-Second Exchange | Reverse the conveyor on the left. Burn the tether on the right and bounce the rubber ball off the spring. Keep both baskets filled for one second. |
| 57 Blackout Workshop | Use the falling steel ball to start the generator. Reflect the laser onto the solar panel to power the conveyor, then extend the ramp to load the bucket. |
| 58 Fragile Cargo | Tether both balloons below the pins. Use one breeze to put out two candles and spin the windmill that powers the laser. Focus the beam on the rocket fuse. |
| 59 Cat Burglar | Extend the upstairs bridge so the first mouse can release the counterweight. Reflect the bulb’s light onto the solar panel and distract the cat before launching the second mouse. |
| 60 The Indirect Masterpiece | Get the mouse home to start the generator. Drive the jack-in-the-box with the windmill, use the second weight to turn on the bulb and focus the light to launch the rocket through the roof. |

A bell with a ball emblem needs a strike from that ball. A bucket emblem means the bell needs a pull on its rope. Unmarked bells accept wires, ropes and direct hits. The tests verify that every reference part and connection is indispensable, that unstretched tray lumber or fuses fail where resizing is required, and that pre-belted drivers cannot bypass gear trains.

## Original review before rebalancing

The remaining sections record the earlier layouts and numbering for comparison. The three proposed parts are now available in Workshop Machines and the sandbox.

**Recommendation.** Keep the 15-board campaign for the first release. Fix two interaction problems, revise the boards where players can miss the main idea, then try five optional challenges with the current parts. Prototype one new part after that.

## What the runs showed

- All 31 existing tests passed. Each of the 15 reference builds won within 12 simulated seconds. No untouched board won in a separate 30-second run.
- I completed every level in local Chromium using the tray, normal grid snapping, keyboard rotation and the game's own controls. **14 of 15 took just one placed part** in those runs. Level 6 also required a belt connection. Level 1 took two planks. These are demonstrated solutions, not a proof of minimum part counts.
- Only eight part types appear in the campaign trays. Planks, springs, steel balls, chutes, motors, fans, magnets and mirrors are the only parts players get to place. The reference builds ask the player to create just one connection across the campaign, the belt in Level 6. The game already supports many more decisions.
- This is a mechanics review. Human solve times, first-attempt success and how players interpret the hints still need playtesting. A short simulation can take considerable thought to set up.

## Board-by-board assessment

| Level | Assessment | Recommended change |
| --- | --- | --- |
| 01 First Roll | Slightly steep opener | Offer a faint first-ramp guide or a short rotation cue. Keep the two-plank version if new players can discover rotation quickly. |
| 02 Domino Effect | Good early payoff | Keep the forgiving bridge. The row makes one small intervention feel consequential. |
| 03 Spring Fling | Good introduction | Keep. All nine nearby pad positions at the reference angle worked. |
| 04 Seesaw Launch | Bypasses the lesson | A steel ball dropped above the bell wins in 0.32 s. Give the bell a visible hood with an opening below, or mark it for the terracotta ball and enforce that target visibly. Keep alternative launch methods valid. |
| 05 Curved Descent | Fiddly intended route, easy bypass | Re-space the shelf and chute. Verify an ordinary drop, rotate and play sequence. A lone plank currently solves it. Consider a fixed chute and let players design the approach and exit. |
| 06 Belt Drive | Appropriate as a tool lesson | Fix the missing action bar first. Keep placement generous, then ask for belt direction in a later puzzle. |
| 07 Chain Reaction | Busy without enough cause and effect | Make a domino land on a switch that starts the conveyor. Save the balloon and pin for a separate challenge. Replace the exact-angle hint with a cue about landing on the belt. |
| 08 Up & Away | Good change of pace | Keep the single fan. The overhang makes a clear prediction possible before pressing Play. |
| 09 Magnetic Shift | Sensitive to placement | Broaden the chute entrance or preview the magnet's reach. Keep the plank shortcut as a reward for experimentation. |
| 10 Counterweight | Good demonstration | Keep the visible pull and gate. In a follow-up let players connect a bucket to a gate themselves. |
| 11 Light Bounce | Strong puzzle with an elegant shortcut | Put it after the one-mirror puzzle. A single oblique reflection can clear the wall. Preserve that discovery. |
| 12 Trapdoor Release | Useful, easy for this late | Introduce the switch before the multi-stage boards. In a harder version leave the wire for the player to connect. |
| 13 Magnetic Sort | Repeats 09 and 12 | Start both balls on a shared route so the player can see the magnet separate them. Both magnet boards currently admit plank-only solutions. |
| 14 Laser Gate | Easier than 11 | Teach the one-reflection turn here first. Remove the spare mirror during onboarding. |
| 15 The Grand Machine | Strong idea, weak finale test | Shield the bell from an accidental falling hit. Verify the full chain as a reference solution. Keep direct strikes and clever wiring valid wherever the physical layout permits them. |

## Reproduction notes for the designer

These notes contain solutions. Coordinates use the game's 1280 × 720 board. The normal snap is 20 units.

- **05** — The reference plank overlaps the fixed shelf and returns to the tray. In a one-grid-step neighborhood around both reference positions at the same angles, 51 of 81 final layouts passed the overlap check and four won. With the chute placed first and the plank dropped horizontally before rotation, 26 layouts passed both placement checks and none won. I confirmed a nearby playable route in Chromium with the chute at (280, 360) and the plank at (400, 460), then rotated the plank to +15°.
- **06** — After three separate motor drops the Belt button was missing each time. Opening the hint made it appear. The contextual bar reads a drag ref during rendering. Pointer release clears the ref without necessarily scheduling a render. Make drag completion reactive and verify both tap and drag paths with no hint or keyboard shortcut.
- **07** — Removing the balloon and pin, or the steel ball and dominoes, independently left the reference win time at 2.77 s. The +15° hint fails at the reference position where +30° works. Some other +15° placements work.
- **09 and 13** — Moving just the magnet across a 3 × 3 patch centered on the reference position produced three wins in 09 and seven in 13. This measures local sensitivity at a fixed angle, not player success rates.
- **15** — The reference spring alone wins at 6.43 s. The steel ball strikes the bell without activating the switch, sensor or bucket. With the spring at −30° and the reference mirror, the complete chain wins at 3.22 s. The existing rope test already exercises this route. Make it the campaign reference and retain a separate test for creative wins. A switch wired directly to the bell is another viable shortcut.

## Original parts roadmap

The [original game's manual](https://gamegear.net/media/canonical/console/3do/manual/incredible-machine-the-usa__141592.pdf#page=14) describes windmills, gears and rope-cutting scissors. For this workshop, a small **windmill** is the strongest first addition. It could take airflow from the existing fan and drive a belt. A player could split the same airflow between moving a balloon and powering a conveyor.

Try **meshing gears** later if multiple boards give direction reversal a purpose beyond flipping a motor. Save **scissors** until the sandbox supports hanging loads or tethers that visibly go slack when cut. Require a few distinct puzzle ideas before adding a new tray item.
