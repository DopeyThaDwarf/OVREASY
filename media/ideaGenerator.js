(function (root, factory)
    {
        const api = factory();

        if (typeof module === "object" && module.exports)
            {
                module.exports = api;
            }
        else
            {
                root.OVREasyIdeaGenerator = api;
            }
    })(typeof globalThis !== "undefined" ? globalThis : this, function ()
    {
        const catalog = [
            {id: "seed-cannon-cover", title: "Seed Cannon that grows temporary cover", category: "Weapons", flavor: "Tactical", details: "A low-damage seed embeds in terrain and rapidly grows a temporary tree or mushroom that blocks movement and later shots for a few turns."},
            {id: "magnet-mine", title: "Magnet Mine that bends nearby projectiles", category: "Weapons", flavor: "Wild", details: "A mine sticks to terrain and gently curves later projectile paths toward itself until it expires or is destroyed."},
            {id: "decoy-egg-grenade", title: "Decoy Egg grenade", category: "Weapons", flavor: "Tricky", details: "Throw a fake egg that mimics idle movement and briefly confuses target indicators without dealing direct damage."},
            {id: "swap-ray", title: "Position Swap Ray", category: "Weapons", flavor: "Wild", details: "A difficult direct-hit weapon that swaps the firing egg and target egg positions instead of causing ordinary damage."},
            {id: "yolk-slinger", title: "Yolk Slinger sticky mortar", category: "Weapons", flavor: "Control", details: "Launch a sticky glob that slows movement across its splash area and marks any direct-hit egg for one turn."},
            {id: "shell-shockwave", title: "Shell Shockwave close-range blast", category: "Weapons", flavor: "Defensive", details: "Release a short radial blast that deals modest damage but strongly pushes eggs, loose props, and nearby projectiles away."},
            {id: "scramble-cluster", title: "Scramble Cluster shell", category: "Weapons", flavor: "Chaotic", details: "Fire a shell that breaks into several low-damage fragments at the apex, with a readable preview of the split timing."},
            {id: "poacher-boomerang", title: "Poacher Boomerang", category: "Weapons", flavor: "Skill", details: "Throw a curving blade that can hit on its outbound or return path and rewards careful positioning behind cover."},
            {id: "sunny-side-laser", title: "Sunny-Side solar laser", category: "Weapons", flavor: "Precision", details: "Charge a narrow instant beam whose damage rises while the aim remains steady, exposing the shooter during the charge."},
            {id: "nest-net-launcher", title: "Nest Net launcher", category: "Weapons", flavor: "Control", details: "Pin an egg near its impact point until it spends movement to break free or an explosion destroys the net."},
            {id: "pepper-cloud", title: "Pepper Cloud canister", category: "Weapons", flavor: "Disruption", details: "Create a brief cloud that makes aim indicators wobble inside it while leaving the actual authoritative trajectory unchanged."},
            {id: "skipping-stone", title: "Skipping Stone cannon", category: "Weapons", flavor: "Skill", details: "Fire a flat projectile that gains a small damage bonus for each terrain ricochet before reaching its target."},
            {id: "frying-pan-parry", title: "Frying Pan projectile parry", category: "Weapons", flavor: "Defensive", details: "Spend the turn placing a short-lived directional guard that reflects one incoming projectile at reduced speed."},
            {id: "rotten-egg", title: "Rotten Egg delayed gas bomb", category: "Weapons", flavor: "Area", details: "Plant a visible timed bomb that creates a damaging gas pocket, encouraging both players to reposition before it hatches."},
            {id: "confetti-cannon", title: "Confetti Cannon fake-out", category: "Weapons", flavor: "Tricky", details: "Fire harmless decoy trails mixed with one real low-damage projectile so the defender must read the launch pattern."},
            {id: "anchor-shot", title: "Anchor Shot grappling weapon", category: "Weapons", flavor: "Traversal", details: "Attach to terrain and pull the firing egg toward the impact point, trading the attack for an aggressive reposition."},
            {id: "burrowing-drill", title: "Burrowing Drill projectile", category: "Projectiles", flavor: "Destructive", details: "A drill travels through a short stretch of terrain before surfacing, rewarding players who predict underground paths."},
            {id: "wind-lanes", title: "Visible wind lanes that bend shots", category: "Projectiles", flavor: "Tactical", details: "Localized animated air currents alter projectile trajectories, creating readable trick-shot routes instead of applying one global wind value."},
            {id: "tracer-ribbons", title: "Persistent tracer ribbons for remarkable shots", category: "Projectiles", flavor: "Polish", details: "Exceptional long-distance or multi-bounce shots leave a temporary colored ribbon so both players can appreciate the trajectory."},
            {id: "midair-pickups", title: "Midair pickups that modify a projectile", category: "Projectiles", flavor: "Arcade", details: "Floating pickups can split, accelerate, enlarge, or reverse a projectile when struck during flight."},
            {id: "projectile-portal-pair", title: "Paired projectile portals", category: "Projectiles", flavor: "Puzzle", details: "Place a visible entrance and exit that preserve projectile speed and direction, enabling planned cross-map shots without teleporting players."},
            {id: "projectile-orbit", title: "Short-lived orbital projectile", category: "Projectiles", flavor: "Skill", details: "A shot curves around the first nearby solid obstacle before releasing along its tangent, rewarding accurate setup rather than random homing."},
            {id: "projectile-fuse-control", title: "Midflight fuse timing control", category: "Projectiles", flavor: "Skill", details: "Allow one authoritative detonation input after launch, with minimum and maximum fuse windows that prevent instant or indefinite explosions."},
            {id: "projectile-surface-skim", title: "Surface-skimming projectile behavior", category: "Projectiles", flavor: "Trick Shot", details: "A specialized projectile follows terrain curvature briefly before losing adhesion, making hills and bowls part of the aiming puzzle."},
            {id: "projectile-draft-wake", title: "Projectile draft wakes", category: "Projectiles", flavor: "Systems", details: "Large slow shots leave a short visible wake that slightly redirects tiny projectiles fired through it on a later turn."},
            {id: "projectile-catch-release", title: "Catch-and-release projectile field", category: "Projectiles", flavor: "Defensive", details: "A field safely captures one incoming projectile and lets its owner relaunch a weaker version on the next turn."},
            {id: "ricochet-medals", title: "Ricochet trick-shot medals", category: "Combat", flavor: "Skill", details: "Award a small non-damage score bonus and match callout for intentional bank shots, long arcs, and environmental combo hits."},
            {id: "shell-crack-state", title: "Egg shell cracks that reflect health", category: "Combat", flavor: "Readable", details: "Add progressive shell cracks and yolk-colored damage marks so health is visible on the character without relying only on the HUD."},
            {id: "last-egg-shield", title: "Last Egg comeback shield", category: "Combat", flavor: "Balance", details: "When far behind, an egg earns one clearly telegraphed shield that softens a single hit without canceling it completely."},
            {id: "precision-streak", title: "Precision streak meter", category: "Combat", flavor: "Skill", details: "Consecutive direct hits build a cosmetic streak and modest XP bonus that resets on a miss, without increasing damage."},
            {id: "armor-facing", title: "Directional shell armor plates", category: "Combat", flavor: "Tactical", details: "A limited pickup protects one clearly marked side of an egg, encouraging flanking arcs while leaving splash damage useful."},
            {id: "near-miss-pressure", title: "Near-miss pressure reward", category: "Combat", flavor: "Comeback", details: "A close miss grants a tiny temporary aim-readout benefit on the next turn, rewarding correction without dealing free damage."},
            {id: "terrain-combo-damage", title: "Environmental combo hit recognition", category: "Combat", flavor: "Skill", details: "Recognize when an explosion moves a prop or collapses terrain into an opponent and explain the authoritative damage chain in the recap."},
            {id: "ammo-salvage", title: "Risky ammunition salvage", category: "Combat", flavor: "Resource", details: "Place low-value ammo pickups in exposed central positions so limited weapons create movement decisions instead of simple scarcity."},
            {id: "simultaneous-ko-rule", title: "Clear simultaneous knockout rule", category: "Combat", flavor: "Rules", details: "Define and communicate how delayed explosions, gas, falls, and self-damage resolve when both eggs reach zero in the same shot sequence."},
            {id: "charge-interrupt", title: "Charge weapon interruption windows", category: "Combat", flavor: "Counterplay", details: "Make powerful charging effects visible and allow specific low-damage reactions to reduce charge without stealing the entire turn."},
            {id: "soft-body-wobble", title: "Physics-driven egg wobble reactions", category: "Physics", flavor: "Polish", details: "Use spring-based visual wobble layered over authoritative movement so impacts feel physical without making controls unpredictable."},
            {id: "rolling-cover", title: "Pushable rolling cover props", category: "Physics", flavor: "Tactical", details: "Heavy barrels, stones, or logs can be nudged by explosions and repositioned as temporary cover."},
            {id: "tether-shot", title: "Temporary physics tether between eggs", category: "Physics", flavor: "Wild", details: "A special hit creates a short-lived elastic tether that changes movement choices while preserving server-authoritative positions."},
            {id: "slope-traction", title: "Readable slope traction states", category: "Physics", flavor: "Movement", details: "Use material and slope angle to determine stable, slipping, and sliding movement, with animation and dust showing the current state."},
            {id: "explosion-prop-impulse", title: "Mass-aware explosion impulses", category: "Physics", flavor: "Systems", details: "Scale authoritative knockback by object mass and distance so eggs, stones, barrels, and tiny debris react consistently."},
            {id: "projectile-spin", title: "Spin-sensitive bounce physics", category: "Physics", flavor: "Skill", details: "Let selected projectiles carry visible spin that predictably changes their first terrain bounce without affecting ordinary weapons."},
            {id: "breakable-joints", title: "Breakable environment joints", category: "Physics", flavor: "Destructive", details: "Connect bridges, signs, and hanging props with damageable joints whose strain and break thresholds are server-controlled."},
            {id: "moving-platform-inheritance", title: "Stable moving-platform velocity inheritance", category: "Physics", flavor: "Movement", details: "Ensure eggs and launched projectiles inherit platform motion consistently, with tests for stepping off, jumping, and firing."},
            {id: "water-buoyancy", title: "Simple authoritative buoyancy zones", category: "Physics", flavor: "Traversal", details: "Define water volumes that apply predictable upward force and drag to eggs, props, and supported projectile types."},
            {id: "goop-tide", title: "Rising and falling goop tide", category: "Terrain", flavor: "Hazard", details: "The Goop Cave periodically changes its safe low ground, creating a readable environmental rhythm between turns."},
            {id: "collapsing-bridge", title: "Damageable bridge shortcuts", category: "Terrain", flavor: "Destructive", details: "Maps include bridge routes that can be weakened, crossed, or deliberately collapsed to reshape movement options."},
            {id: "spring-mushrooms", title: "Spring mushrooms as launch pads", category: "Terrain", flavor: "Traversal", details: "Forest mushrooms launch eggs or bounce projectiles with a predictable strength indicated by their size and animation."},
            {id: "weather-rounds", title: "Server-selected weather rounds", category: "Terrain", flavor: "Variety", details: "Rain, fog, or gusty weather changes visibility and selected projectile behavior while remaining identical for both clients."},
            {id: "terrain-material-resistance", title: "Material-based terrain resistance", category: "Terrain", flavor: "Destructive", details: "Make soil, wood, stone, metal, and crystal react differently to damage while keeping resistance readable through art and impact effects."},
            {id: "crater-stability", title: "Stable crater and overhang rules", category: "Terrain", flavor: "Destructive", details: "Define when unsupported terrain remains, crumbles, or collapses so destruction is predictable and synchronized for both players."},
            {id: "regrowing-terrain", title: "Slowly regrowing organic terrain", category: "Terrain", flavor: "Living World", details: "Allow vines, mushrooms, or roots to reclaim small damaged areas between rounds with clear growth previews."},
            {id: "terrain-landmark-damage", title: "Damageable map landmarks", category: "Terrain", flavor: "Spectacle", details: "Give selected towers, trees, signs, and statues staged damage states that alter cover without erasing map readability."},
            {id: "sand-displacement", title: "Sliding sand terrain pockets", category: "Terrain", flavor: "Hazard", details: "Let a few marked dune sections settle after explosions, moving eggs gently and reshaping shallow firing positions."},
            {id: "ice-melt-freeze", title: "Ice melt and refreeze cycle", category: "Terrain", flavor: "Systems", details: "Heat and cold weapons alter designated ice surfaces through discrete server-owned states rather than unconstrained simulation."},
            {id: "map-breakfast-table", title: "Breakfast Table battleground", category: "Maps", flavor: "Kitchen", details: "Fight across plates, toast ramps, cereal bowls, and a syrup spill, with silverware creating readable ricochet lanes and elevated firing positions."},
            {id: "map-fridge-interior", title: "Midnight Fridge arena", category: "Maps", flavor: "Kitchen", details: "Battle between shelves, cartons, and cold mist inside an open refrigerator where transparent containers create unusual sightlines."},
            {id: "map-chicken-coop", title: "Chicken Coop siege", category: "Maps", flavor: "Farm", details: "Use nesting boxes, ramps, feed troughs, and swinging doors in a compact vertical map built around short-range confrontations."},
            {id: "map-barn-rafters", title: "Barn Rafter showdown", category: "Maps", flavor: "Farm", details: "Start on opposing haylofts above a barn floor, with beams for bank shots and destructible hay bales that open safer routes below."},
            {id: "map-castle-kitchen", title: "Castle Kitchen banquet", category: "Maps", flavor: "Medieval", details: "Duel across a long feast table beneath hanging pans, with serving platters as cover and a fireplace hazard at one end."},
            {id: "map-clockwork-roost", title: "Clockwork Roost", category: "Maps", flavor: "Mechanical", details: "Rotating gears, timed platforms, and pendulum lanes create a deterministic movement puzzle without changing while a projectile is in flight."},
            {id: "map-volcano-nest", title: "Volcano Nest caldera", category: "Maps", flavor: "Hazard", details: "A circular crater map surrounds a central nest while periodic lava vents telegraph temporary denial zones between turns."},
            {id: "map-frozen-lake", title: "Cracked Frozen Lake", category: "Maps", flavor: "Winter", details: "Low cover and slippery movement make positioning risky while damaged ice sections reveal water hazards and alternate shot angles."},
            {id: "map-snowglobe", title: "Snowglobe Shelf", category: "Maps", flavor: "Winter", details: "Fight inside a glass globe with curved visual boundaries, miniature houses, and occasional shaken-snow visibility rounds."},
            {id: "map-pirate-galley", title: "Pirate Galley broadside", category: "Maps", flavor: "Nautical", details: "Two tilted deck sections face across a broken hull, with cannons, ropes, and cargo forming traversal and ricochet routes."},
            {id: "map-lighthouse", title: "Storm Lighthouse spiral", category: "Maps", flavor: "Nautical", details: "A tall spiral path wraps around a lighthouse, rewarding vertical artillery shots while the rotating beam briefly reveals aim silhouettes."},
            {id: "map-coral-reef", title: "Bubble Reef ruins", category: "Maps", flavor: "Underwater", details: "Coral arches, giant shells, and buoyant bubbles create soft cover and upward projectile currents in a bright underwater arena."},
            {id: "map-moon-base", title: "Moon Base hatchery", category: "Maps", flavor: "Space", details: "Low-gravity exterior craters connect pressurized modules, producing long arcs outside and tight close-range routes indoors."},
            {id: "map-space-station", title: "Orbital Breakfast Station", category: "Maps", flavor: "Space", details: "Fight along a rotating habitat ring where windows frame the arena and periodic gravity orientation changes happen only between rounds."},
            {id: "map-asteroid-carton", title: "Asteroid Egg Carton", category: "Maps", flavor: "Space", details: "Each egg starts in a crater-like carton cup on a fractured asteroid, with narrow ridges and destructible bridges connecting positions."},
            {id: "map-wizard-library", title: "Wizard Library shelves", category: "Maps", flavor: "Fantasy", details: "Oversized books form terraces, ladders connect levels, and enchanted bookmarks act as temporary moving platforms."},
            {id: "map-dragon-nest", title: "Sleeping Dragon Nest", category: "Maps", flavor: "Fantasy", details: "Gold piles shift under explosions and risky central cover sits beside a sleeping dragon whose warning animation discourages repeated impacts."},
            {id: "map-cloud-kingdom", title: "Cloud Kingdom causeway", category: "Maps", flavor: "Fantasy", details: "Floating islands linked by cloud bridges emphasize knockback, recovery tools, and long readable arcs above a soft fall-reset boundary."},
            {id: "map-toybox", title: "Toybox Tangle", category: "Maps", flavor: "Playroom", details: "Building blocks, toy tracks, and a jack-in-the-box create colorful cover with clear silhouettes and several destructible shortcuts."},
            {id: "map-pinball", title: "Egg Pinball machine", category: "Maps", flavor: "Arcade", details: "Bumpers, rails, ramps, and flippers create a ricochet-focused arena whose active elements pause during aiming and resolve predictably."},
            {id: "map-carnival", title: "After-Hours Carnival", category: "Maps", flavor: "Arcade", details: "Booths and ride machinery create separated lanes while lit targets trigger harmless map reactions and trick-shot bonuses."},
            {id: "map-circuit-board", title: "Circuit Board city", category: "Maps", flavor: "Digital", details: "Components become buildings, traces become glowing roads, and cooling fans create visible periodic wind lanes."},
            {id: "map-desk-workshop", title: "Developer Desk disaster", category: "Maps", flavor: "Workshop", details: "Keyboards, mugs, cables, and stacked notebooks form a familiar multi-level arena with monitor light changing the match mood."},
            {id: "map-construction-site", title: "Miniature Construction Site", category: "Maps", flavor: "Industrial", details: "Scaffolding, pipes, concrete forms, and a controllable crane create vertical routes and repositionable cover."},
            {id: "map-junkyard", title: "Junkyard Crusher lane", category: "Maps", flavor: "Industrial", details: "Scrap piles and car shells surround a central crusher that telegraphs its cycle and changes one route between turns."},
            {id: "map-subway", title: "Abandoned Eggspress station", category: "Maps", flavor: "Urban", details: "Platforms face across rail trenches, maintenance tunnels enable flanks, and scheduled empty trains briefly block cross-map fire."},
            {id: "map-rooftops", title: "Rainy Rooftop relay", category: "Maps", flavor: "Urban", details: "Fire across signs, vents, water towers, and narrow skybridges with wet surfaces visually communicating reduced traction."},
            {id: "map-greenhouse", title: "Overgrown Greenhouse", category: "Maps", flavor: "Garden", details: "Glass panes, planter terraces, irrigation pipes, and giant leaves create layered cover that gradually changes under damage."},
            {id: "map-ant-hill", title: "Ant Hill underpass", category: "Maps", flavor: "Underground", details: "Surface craters connect to visible tunnel chambers, allowing artillery shots to collapse selected ceilings and open new paths."},
            {id: "map-crystal-cavern", title: "Resonant Crystal Cavern", category: "Maps", flavor: "Underground", details: "Large crystals create bright ricochet planes and ring with distinct pitches to make off-screen impacts easier to locate."},
            {id: "map-haunted-attic", title: "Haunted Attic", category: "Maps", flavor: "Spooky", details: "Trunks, sheets, beams, and a grandfather clock form a moody arena where ghostly movement is visual flavor rather than hidden random physics."},
            {id: "map-museum", title: "Natural History Museum", category: "Maps", flavor: "Exhibit", details: "Dinosaur bones span a central hall while display cases, balconies, and exhibit plinths create readable long- and short-range routes."},
            {id: "map-sushi-belt", title: "Sushi Conveyor scramble", category: "Maps", flavor: "Restaurant", details: "Two counter islands flank a moving conveyor whose plates reposition small pieces of cover predictably between turns."},
            {id: "map-bakery", title: "Bakery Proofing Room", category: "Maps", flavor: "Restaurant", details: "Dough bowls, flour sacks, cooling racks, and oven vents form soft cover with warm air currents near the map edges."},
            {id: "map-treehouse", title: "Twilight Treehouse", category: "Maps", flavor: "Forest", details: "Platforms spiral around a giant trunk with rope bridges, branch cover, and a lower forest-floor recovery route."},
            {id: "map-beaver-dam", title: "Beaver Dam spillway", category: "Maps", flavor: "Forest", details: "Log walls divide two high banks while controlled water channels push loose props and create destructible crossing points."},
            {id: "map-desert-oasis", title: "Desert Oasis mirage", category: "Maps", flavor: "Desert", details: "Dunes, ruins, palms, and a central pool produce broad arcs, sparse cover, and clearly cosmetic mirage effects that never falsify hitboxes."},
            {id: "map-pyramid", title: "Pyramid Sun Chamber", category: "Maps", flavor: "Desert", details: "Tiered stairs and interior chambers surround a sunlit central shaft, mixing high-angle exterior fire with tight tunnel engagements."},
            {id: "map-garbage-truck", title: "Garbage Truck getaway", category: "Maps", flavor: "Moving", details: "Battle in the back of a moving truck where secured trash props form cover and the scrolling city remains a visual backdrop."},
            {id: "map-airship", title: "Royal Eggship deck", category: "Maps", flavor: "Moving", details: "An airship deck uses balloons, cabins, propellers, and rigging for vertical combat with wind direction communicated by flags."},
            {id: "rematch-vote", title: "One-click rematch vote", category: "Multiplayer", flavor: "Essential", details: "After Game Over, both players can vote for an immediate rematch while keeping the room and optionally rotating the map."},
            {id: "spectator-shot-vote", title: "Spectator trick-shot predictions", category: "Multiplayer", flavor: "Social", details: "Spectators predict hit, miss, or environmental impact before a shot and earn harmless audience points."},
            {id: "between-turn-emotes", title: "Between-turn egg emotes", category: "Multiplayer", flavor: "Social", details: "Players can trigger a small set of readable egg expressions while waiting, with server rate limits to prevent spam."},
            {id: "friendly-rivalries", title: "Private rivalry statistics", category: "Multiplayer", flavor: "Social", details: "Track wins, closest shots, favorite weapons, and rematches between consenting friends without creating a global ranking."},
            {id: "map-veto-vote", title: "Two-player map veto before rematch", category: "Multiplayer", flavor: "Lobby", details: "Offer a short map shortlist after each match and let both players remove one choice before the server selects the next arena."},
            {id: "room-rules-preset", title: "Shareable room-rules presets", category: "Multiplayer", flavor: "Lobby", details: "Let hosts choose named presets for turn time, ammo, map rotation, and friendly modifiers, then show the full rules before Ready."},
            {id: "shot-of-match", title: "Server-selected shot of the match", category: "Multiplayer", flavor: "Social", details: "Score authoritative shot events for distance, ricochets, and outcome, then replay the best candidate after both players finish."},
            {id: "practice-ghost-room", title: "Asynchronous practice ghost room", category: "Multiplayer", flavor: "Practice", details: "Load a friend's recorded positions and shots as a non-authoritative practice challenge without pretending the other player is live."},
            {id: "map-specific-medals", title: "Map-specific mastery medals", category: "Multiplayer", flavor: "Progression", details: "Award cosmetic records for landmark ricochets, longest valid hits, and environmental plays on each arena without changing weapon power."},
            {id: "shot-notebook", title: "Personal shot notebook", category: "UI & UX", flavor: "Useful", details: "Let players save angle, power, weapon, and a short note after memorable shots for later practice."},
            {id: "previous-arc-ghost", title: "Previous-shot trajectory ghost", category: "UI & UX", flavor: "Readable", details: "Show a faint optional arc from the local player's previous attempt so they can make informed angle and power corrections."},
            {id: "weapon-favorites", title: "Favorite weapon quick ring", category: "UI & UX", flavor: "Fast", details: "Allow players to pin a few weapons to a compact radial or hotkey-friendly selector while retaining the full picker."},
            {id: "colorblind-impact-shapes", title: "Shape-coded impact accessibility", category: "UI & UX", flavor: "Accessible", details: "Pair impact colors with distinct rings, sparks, and icons so weapon effects remain legible across color-vision differences."},
            {id: "turn-planning-pins", title: "Private planning pins during aim", category: "UI & UX", flavor: "Tactical", details: "Let the active player place temporary local-only markers on terrain while considering a shot; markers vanish when the turn ends."},
            {id: "menu-party-readiness", title: "Main-menu party readiness panel", category: "UI & UX", flavor: "Menu", details: "Keep room code, connection state, player slots, map choice, and ready status in one compact panel with an unmistakable primary action."},
            {id: "menu-continue-last-room", title: "Reconnect to last room from the main menu", category: "UI & UX", flavor: "Menu", details: "When a recent room token exists, show a small Reconnect action with the opponent and map context instead of forcing room-code re-entry."},
            {id: "menu-weapon-preview", title: "Main-menu weapon practice preview", category: "UI & UX", flavor: "Menu", details: "Let players inspect a rotating weapon and its trajectory role from the menu without turning the first screen into a tutorial wall."},
            {id: "hud-turn-hierarchy", title: "Stronger in-game turn-state hierarchy", category: "UI & UX", flavor: "HUD", details: "Make whose turn, remaining time, selected weapon, and fire readiness the strongest HUD signals; demote secondary telemetry until it is relevant."},
            {id: "hud-danger-direction", title: "Directional off-screen danger indicator", category: "UI & UX", flavor: "HUD", details: "Point toward an incoming projectile or off-screen explosion with distance and threat timing while avoiding permanent screen-edge clutter."},
            {id: "hud-damage-recap", title: "Compact post-impact damage recap", category: "UI & UX", flavor: "HUD", details: "After resolution, briefly show direct, splash, terrain, and knockback results near the health display, then collapse automatically."},
            {id: "hud-responsive-density", title: "Responsive HUD density modes", category: "UI & UX", flavor: "Accessible", details: "Define compact and expanded arrangements for narrow windows so weapon labels, health, turn state, and controls never overlap."},
            {id: "hud-network-health", title: "Quiet network-health HUD state", category: "UI & UX", flavor: "HUD", details: "Keep healthy networking invisible, then show reconnecting, stale-state, or high-latency status beside turn ownership when action is required."},
            {id: "menu-input-parity", title: "Keyboard and controller menu parity", category: "UI & UX", flavor: "Accessible", details: "Give every menu and weapon-picker action a visible focus state, predictable order, and equivalent keyboard/controller path."},
            {id: "map-browser-preview", title: "Playable map browser previews", category: "UI & UX", flavor: "Menu", details: "Show an honest wide preview, player spawns, size, hazards, and range profile for each arena before selection."},
            {id: "random-map-constraints", title: "Random map preference controls", category: "UI & UX", flavor: "Menu", details: "Let players include or exclude hazard-heavy, compact, vertical, and moving maps while keeping a one-click Random choice."},
            {id: "hud-context-collapse", title: "Context-aware HUD control collapse", category: "UI & UX", flavor: "HUD", details: "Show aim controls only during aiming, resolution details during impacts, and rematch actions at game over while preserving stable screen anchors."},
            {id: "first-match-checklist", title: "First-match readiness checklist", category: "UI & UX", flavor: "Onboarding", details: "Before the first online match, quietly verify name, controls, audio, room state, and map selection in the same menu flow."},
            {id: "adaptive-impact-music", title: "Impact-synced music accents", category: "Audio & VFX", flavor: "Polish", details: "Layer short musical accents on direct hits, near misses, and dramatic terrain damage without interrupting the main soundtrack."},
            {id: "weapon-audio-distance", title: "Distance-aware weapon echoes", category: "Audio & VFX", flavor: "Immersive", details: "Give large maps distinct near, distant, and cavern echo treatments while keeping critical shot sounds recognizable."},
            {id: "egg-victory-poses", title: "Weapon-specific egg victory poses", category: "Audio & VFX", flavor: "Fun", details: "At Game Over, the winning egg performs a short pose based on the finishing weapon while the result UI stays interactive."},
            {id: "map-audio-identities", title: "Distinct ambient identity for every map", category: "Audio & VFX", flavor: "Maps", details: "Give each arena a restrained ambient bed and a few positional landmark sounds while keeping weapon and turn cues dominant."},
            {id: "terrain-impact-materials", title: "Material-specific terrain impact effects", category: "Audio & VFX", flavor: "Readable", details: "Use consistent dust, chips, sparks, splashes, and sounds for wood, stone, metal, glass, water, and soft ground across maps."},
            {id: "map-intro-camera", title: "Brief map-establishing camera sweep", category: "Audio & VFX", flavor: "Maps", details: "Introduce both spawns and one important landmark in a short skippable camera move before controls become active."},
            {id: "distant-map-reactions", title: "Distant environment reactions to large hits", category: "Audio & VFX", flavor: "Polish", details: "Let birds scatter, lights flicker, dust fall, or props rattle after major impacts without changing authoritative gameplay."},
            {id: "low-health-soundscape", title: "Subtle low-health soundscape layer", category: "Audio & VFX", flavor: "Feedback", details: "Add restrained shell creaks and heartbeat-like percussion at critical health with accessibility and volume controls."},
            {id: "weapon-sandbox", title: "In-editor weapon tuning sandbox", category: "Infrastructure", flavor: "Developer", details: "Create an isolated scene for adjusting projectile speed, gravity, spread, damage radius, and effects without playing a full match."},
            {id: "map-readiness-check", title: "Automated map readiness checklist", category: "Infrastructure", flavor: "Developer", details: "Validate spawn points, collider coverage, weapon clearance, fall boundaries, and required assets before a map can enter rotation."}
            ,{id: "extract-controller-helpers", title: "Extract repeated controller lifecycle helpers", category: "Infrastructure", flavor: "Code Cleanup", details: "Compare init, cleanup, listener registration, and entity lookup blocks across controllers; extract only exact repeated behavior with matching ownership."}
            ,{id: "centralize-game-contracts", title: "Centralize client-server event contracts", category: "Infrastructure", flavor: "Workspace", details: "Move shared Socket.IO event names and payload expectations into a small shared module to reduce drift between server and network controller code."}
            ,{id: "client-server-folders", title: "Organize source into client, server, and shared folders", category: "Infrastructure", flavor: "Workspace", details: "Plan a gradual folder boundary that separates browser controllers, authoritative server logic, and shared contracts without breaking current script loading."}
            ,{id: "projectile-fixture-tests", title: "Create deterministic projectile fixture tests", category: "Infrastructure", flavor: "Testing", details: "Test representative angle, power, gravity, collision, and damage inputs with seeded or fixed values before adding more weapon-specific behavior."}
            ,{id: "turn-state-transition-tests", title: "Test authoritative turn-state transitions", category: "Infrastructure", flavor: "Testing", details: "Cover join, ready, fire, resolve, disconnect, reconnect, game-over, and rematch transitions as explicit server state-machine cases."}
            ,{id: "hud-viewport-snapshots", title: "Capture HUD viewport regression snapshots", category: "Infrastructure", flavor: "Testing", details: "Render the main menu and in-game HUD at narrow, standard, and wide viewports to catch overlap, clipping, and unreadable state changes."}
            ,{id: "css-token-audit", title: "Consolidate repeated HUD and menu style tokens", category: "Infrastructure", flavor: "Code Cleanup", details: "Inventory recurring spacing, border, color, and typography values, then promote only genuinely shared values into named CSS custom properties."}
            ,{id: "comments-for-why", title: "Replace navigation comments with ownership notes", category: "Infrastructure", flavor: "Code Cleanup", details: "Add short comments only where authority, timing, or browser/server constraints are surprising; rely on function names and module sections for ordinary navigation."}
            ,{id: "dead-code-review", title: "Review unreachable and unused controller paths", category: "Infrastructure", flavor: "Code Cleanup", details: "Use references and runtime coverage to identify stale functions or listeners, then remove them only after confirming no HTML or A-Frame string registration depends on them."}
            ,{id: "workspace-task-commands", title: "Add focused workspace tasks for checks and server startup", category: "Infrastructure", flavor: "Workspace", details: "Expose repeatable commands for extension tests, server startup, and future gameplay checks so contributors use the same entry points."}
        ];

        const ideaTypes = [
            {id: "all", label: "All ideas", categories: null},
            {id: "weapons", label: "Weapons", categories: ["Weapons"]},
            {id: "projectiles", label: "Projectiles", categories: ["Projectiles"]},
            {id: "maps", label: "Maps", categories: ["Maps"]},
            {id: "ui-hud", label: "UI, Menu & HUD", categories: ["UI & UX"]},
            {id: "workspace-code", label: "Workspace & Code", categories: ["Infrastructure"]},
            {id: "combat-world", label: "Combat, Physics & Terrain", categories: ["Combat", "Physics", "Terrain"]},
            {id: "multiplayer", label: "Multiplayer", categories: ["Multiplayer"]},
            {id: "audio-vfx", label: "Audio & VFX", categories: ["Audio & VFX"]}
        ];

        const ignoredWords = new Set(["a", "an", "and", "for", "of", "that", "the", "to", "with"]);

        function titleTokens(value)
            {
                return new Set(String(value || "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, " ")
                    .trim()
                    .split(/\s+/)
                    .filter(token => token && !ignoredWords.has(token)));
            }

        function similarity(left, right)
            {
                const leftTokens = titleTokens(left);
                const rightTokens = titleTokens(right);

                if (!leftTokens.size || !rightTokens.size)
                    {
                        return 0;
                    }

                const intersection = [...leftTokens].filter(token => rightTokens.has(token)).length;
                const union = new Set([...leftTokens, ...rightTokens]).size;
                return intersection / union;
            }

        function isAlreadyKnown(candidate, ideas)
            {
                return ideas.some(idea => idea.sourceId === candidate.id
                    || similarity(candidate.title, idea.title) >= 0.6);
            }

        function categoriesForType(typeId)
            {
                return ideaTypes.find(type => type.id === typeId)?.categories || null;
            }

        function availableIdeas(ideas = [], excludedIds = [], typeId = "all")
            {
                const excluded = new Set(excludedIds);
                const categories = categoriesForType(typeId);
                return catalog.filter(candidate => (!categories || categories.includes(candidate.category))
                    && !excluded.has(candidate.id)
                    && !isAlreadyKnown(candidate, ideas));
            }

        function generateIdea(ideas = [], excludedIds = [], random = Math.random, typeId = "all")
            {
                const available = availableIdeas(ideas, excludedIds, typeId);

                if (!available.length)
                    {
                        return null;
                    }

                const index = Math.min(available.length - 1, Math.floor(random() * available.length));
                return available[index];
            }

        function rollCycle(ideas = [], seenIds = [], typeId = "all", random = Math.random, previousId = null)
            {
                let available = availableIdeas(ideas, seenIds, typeId);
                let startedNewCycle = false;

                if (!available.length)
                    {
                        available = availableIdeas(ideas, [], typeId);

                        if (!available.length)
                            {
                                return {idea: null, seenIds: [], startedNewCycle: false};
                            }

                        startedNewCycle = true;

                        if (available.length > 1 && previousId)
                            {
                                available = available.filter(candidate => candidate.id !== previousId);
                            }

                        seenIds = [];
                    }

                const index = Math.min(available.length - 1, Math.floor(random() * available.length));
                const idea = available[index];
                return {idea, seenIds: [...seenIds, idea.id], startedNewCycle};
            }

        return {catalog, ideaTypes, similarity, isAlreadyKnown, availableIdeas, generateIdea, rollCycle};
    });