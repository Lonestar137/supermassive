# Supermassive — The Ascent

**Campaign promise:** eat or be eaten. Each victory ends with an amber remnant.
Pull the camera back and the remnant is already circling something much bigger.
The player has grown; the frame of reference has changed.

**Survival promise:** chase the highest score. Keep its original two-body
simulation, flybys, time bonuses and Nova multiplier. Leave strategy for
the player to discover. Campaign encounters do not spill into Survival.

**Chaos promise:** be the last black hole left. Win consecutive systems
as stabilizing forces fall away and the three bodies interact freely.

## Design rules

- One input. Hold to accelerate, release to coast. Campaign and Survival
  run clockwise; Chaos can reverse direction.
  Player mass changes boost response time, capped at a 0.32-second time
  constant before upgrades. Aim for a minute or two per encounter.
- The mint Campaign core gains 0.065 mass per second of active play on top
  of whatever it catches. Denying it matter buys time, but holding a narrow
  lead still requires feeding. The red Campaign satellite grows only by
  feeding. In Chaos, each opponent gains 0.065 mass per second. If they
  merge, the surviving core continues at the single-opponent rate.
- Introduce one idea at a time. Give a short cue and a legible first
  opportunity before asking players to combine skills. No blocking tutorial.
- Amber is always you; mint is the primary rival; pink is a Nova. Use a
  differently colored horizon and an explicit mass for a secondary rival.
  Only actual horizon contact decides a merger. Larger wins; ties lose.
- A Nova gives you one pass. Its timer starts at the radar edge and allows
  0.25 seconds past the predicted intercept, with a minimum window of 0.85
  seconds. Spin and bloom build during the last second. A trapped Nova
  finishes spiraling in. Expiration or escape starts a 0.45-second collapse
  before the flash and shockwave.
- Use real systems as inspiration, not a claim of astrophysical accuracy.
  Authored tracks keep the game readable; gravity bends the incoming matter.
  A projected stellar crossing is a harvesting opportunity, not a collision.
  Stars never refill. Their radius and pull on matter decrease with remaining
  mass, and a depleted star disappears along with its orbital track.
  Every black hole in range draws from the same supply, including on
  flybys and escort passes. Only the player benefits from Solar Reach.
- Track the player's growth through the change of scale. Keep the numerical
  simulation and Flux ledger in local units. Show the solar-mass equivalent
  of one unit for the current system. A new level starts from its own preset,
  not a copy of the last run's exact mass.
- The camera and music have independent clocks. The world waits for the
  pullback to finish. Reduced motion uses a short handoff. Never interrupt
  a playing song to start a new level's suggested music.

## Chapter 1 — playable

The level picker exposes every system for practice. Use the same indices
for records across revisions. After a victory, advance using the results
button. A loss retries that system. Completing the sixth ends the chapter.

| System | Focus | Visual identity | Suggested opening track |
| --- | --- | --- | --- |
| 1. Genesis | Boost, coast, intercept | Green phosphor | The Long Fall |
| 2. The Companion | Intercept a shared plasma supply | Blue corona | Signal Through Ice |
| 3. The Asteroid Graveyard | Read tidal debris | Copper | Periapsis |
| 4. The Galactic Center | Anticipate close passes | Violet | Light Takes Years |
| 5. Three-Body Problem | Choose when to engage | Crimson | Roche Limit |
| 6. The Accretion Disk | Catch dense knots | Gold | When the Stars Go Out |

The Tidal Forces playlist starts Survival with The Night Side and Chaos with
Tidal Lock. The mixer plays all nine recordings in album order, including
A Sun in Reverse. A saved song choice takes precedence over suggestions.
The browser streams one MP3 at a time. Use a server with HTTP byte-range
support for seeking during local tests.

### 1. Genesis

Teach interception with dense, regularly spaced streams aimed at a repeating
sequence of reachable angles. Keep comets small. Let the first few waves
pass before introducing pink Novas. There are no stellar distractions.
The final test is reaching the primary horizon with more mass, not merely
taking the lead mid-orbit.

### 2. The Companion

Inspired by Cygnus X-1 and its blue supergiant companion. A persistent blue
star follows a 20-second ellipse, speeding through the inner system and
lingering far outside it. Both holes draw from the same 8.5 units of mass.
Intercept the inbound star to deny the core a meal. Amber and mint streams
show who is feeding. Mass lost on one pass stays lost on every later pass.
The orbit repeats at the same cadence regardless of upgrades.

### 3. The Asteroid Graveyard

Inspired by tidal disruption. Introduce bright orange, unusually massive
comets. Their gravity perturbs the pair, then the bodies split into fans
of individual collectable grains near the orbit. The player should read the
incoming direction and time the crossing. Ordinary stars still pass behind
the radar. Never pay out for both the parent and its fragments.

### 4. The Galactic Center

Inspired by S2 and the other stars around Sagittarius A*. Four stars
travel on eccentric tracks with different periods and orientations.
They speed up at closest approach. Their softened gravity bends matter.
The player has to anticipate the next crossing instead of chasing a star
that is already leaving.
Outer arcs can leave the screen. Stagger the close approaches to give each
star a readable window. Use matching track colors to telegraph returns.

| Orbiting star | Starting mass | Peak player mass/s | Initial reach beyond horizons | Radius at half mass |
| --- | ---: | ---: | ---: | ---: |
| Red giant | 3.5 | 1.1 | 183 | 59% |
| Yellow star | 6 | 1.5 | 135 | 75% |
| Blue giant (level 2) | 8.5 | 1.65 | 157 | 79% |
| White dwarf | 10 | 4.6 | 79 | 84% |
| Neutron star | 13 | 10.5 | 47 | 91% |

Reach here includes the star's radius, excluding the player's radius and
upgrades. Transfer falls off with distance. The red giant loses its broad
envelope quickly; a violet ring identifies a compact neutron star whose
short windows reward precise interception. These are gameplay ratios.

### Campaign upgrade — Neutron Escort

Each rank starts the next orbit with one additional neutron star circling
the player. Ranks cost 250, 500 and 750 Flux. Each escort feeds the player
0.03 mass per second from a finite 4-unit supply without awarding score.
The old Stellar Drift ranks are refunded once at their original cost.

### 5. Three-Body Problem

A red satellite orbits the mint core. It begins on a wider path, then
crosses the player's lane. It attracts and consumes grains, comets and
Novas. All three holes compete for the same finite stellar mass. Red
plasma streams feed the satellite, mint feeds the core, and amber feeds
the player. Its rim changes to amber when the player can absorb it. Absorbing
the satellite grants its mass and points but **does not win the level**.
Contact while smaller or tied ends the run. The player can also avoid it
and beat the primary directly. Bring back a yellow star, a neutron star and periodic tidal
breakups so earlier skills give the player options.

## Chapter 2 — new environments

### 6. The Accretion Disk — playable

Two bright streams spiral inward through a stable clockwise orbit. The
disk continually replenishes at its outer edge. Grains detach and enter
free flight near either horizon or when struck by a Nova shockwave. Follow
the denser sections without missing the incoming clouds. This encounter
uses its own `disk` record so it cannot overwrite an old Crossroads score.

## Chaos — playable

The golden galaxy destination opens Crossroads. Each victory adds one
to the streak and pulls back to reveal a more massive pair of opponents
(mass increases through system 11). Later systems randomize between
Crossroads, Triangle, Close Binary and four more formations:

- Retrograde runs counterclockwise against the rotating binary.
- S-star uses Kepler timing for fast close passes and slow wide turns.
- Kozai–Lidov projects a 26-second exchange between eccentricity and
  inclination onto the radar. This is a 2D approximation of the cycle.
- Heartbeat expands and contracts the binary separation every 13 seconds.

Losing or restarting begins a new streak. Track best streak and highest
single-system score separately. Keep the shared Flux balance, but use
Chaos-specific upgrades for pull, prediction, guidance, acceleration,
particle intake and comet resistance. Each system awards mass-based Flux,
6 at the end of the system and 10 more for a victory.

All three bodies have independent velocities. Crossroads starts at the crossing of a
guided figure eight. Orbital assistance fades with time, growth and comet
disturbances. Hold to accelerate and release to coast. As the guide fades,
thrust follows the actual velocity rather than the prescribed path.

One amber line forecasts the player's next 200 world units or four seconds
at the current input, whichever comes first. Dots are
half a second apart. Predictions stop at first contact or ejection, extrapolate known
comets in straight lines and do not anticipate new matter or mass changes.
The forecast is a guide, not a guarantee.

Softened gravity, a slower timescale for the two opponents, speed limits,
early cushioning near the screen edge and drag favor readable encounters
over astrophysical fidelity. The radar stays on the center of mass.
All three pairs can collide. Combine mass and momentum at first contact;
if the opponents merge, face their combined mass. If the player absorbs
one, the survivor becomes the mint core. Continue integrating the last
two bodies until contact or ejection. Ties lose. Pay out only at the end of the run.

The outer radar ring (285 world units) marks the ejection limit. It turns
red on approach. Crossing it eliminates a body without transferring mass
or awarding catch points. Lose if ejected; win if the last rival is ejected.
Keep the escaping body's velocity and integrate its flight under gravity.
Over 1.8 seconds its gravitational influence tapers to zero, smoothly
recentering the radar on the survivors. The remaining pair stays playable
throughout. Reduced motion fades the departing body earlier. A terminal
exit locks in its reward at crossing while the bodies coast into results.
If a merger cancels angular momentum, boost adds a minimum turn rate
that ramps up to 1.728 radians per second. It preserves the pair's radial
motion and leaves faster natural rotation alone.

Start at 11 player, 22 mint and 20 red without requiring Campaign upgrades.
Compare new saves and upgraded runs across randomized starting positions.

## Later encounters — concepts for refinement

| Level | Working title | New decision |
| --- | --- | --- |
| 7 | The Lighthouse | Time a pass between the sweeping beams of a pulsar. |
| 8 | The Swarm | Pick off smaller holes before they feed on each other. |
| 9 | The Slingshot | Anticipate a massive interloper's pull and let it deliver a cloud. |
| 10 | The Twin Titans | Grow in the changing lanes between two orbiting primaries. |
| 11 | M87* | Predict when a giant jet will sweep a feeding lane clear. |
| 12 | The Nursery | Approach unstable stars in time to harvest explosive ejecta. |
| 13 | The Dark Cluster | Intercept weak rivals before their mergers produce a dominant one. |
| 14 | The Quasar | Adapt to a disk whose direction and density change in violent bursts. |
| 15 | TON 618 | Combine earlier lessons at ultramassive scale, with former systems reduced to specks. |

## Playtest questions

- Can a fresh player discover that releasing boost matters on the first level?
  Compare coasting, constant boost, rhythmic input and aimed interceptions.
- Are the first plasma stream, breakup and satellite crossing visible before
  the player has to react? Check a narrow phone as well as a desktop.
- Can a skilled player reach the next system with no upgrades? How much
  easier do maximum ranks make it? Record time, win margin, source of mass,
  number of encounters, cause of death and Flux per run.
- Does the final rival create a choice or a forced collision? Tune its
  approach, feeding rate and starting mass before changing controls.
- Consider a future continuous scale readout based on the actual remnant,
  a chapter map and a final pullback revealing the next chapter. Keep
  retries, direct level selection and old saves deterministic.
