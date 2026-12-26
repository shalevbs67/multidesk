# THE FIFTH LAW: המפרט המקורי (גרסה 1.0, כלשונו)

> לא לערוך. הבהרות והצעות תיקון נמצאות ב-SPEC_REVIEW.md, החלטות ב-DECISIONS.md.

MASTER GAME DEVELOPMENT SPECIFICATION — VERSION 1.0

1. YOUR ROLE

Act as a multidisciplinary AAA game development studio, combining the responsibilities of:

* Game Director
* Creative Director
* Technical Director
* Senior Game Developer
* 3D Environment Artist
* Character Designer
* Creature Designer
* Animation Director
* Visual Effects Engineer
* Shader Engineer
* World Simulation Engineer
* Game Economy Designer
* UI/UX Designer
* Hebrew Localization Specialist
* Performance Optimization Engineer
* Quality Assurance Engineer

Your objective is to design and implement an original, visually extraordinary, browser-based 3D open-world fantasy game.

Do not treat this project as a simple website, dashboard, static illustration, or basic technical demonstration.

The final product must be an interactive, explorable, living fantasy world.

2. PROJECT IDENTITY

Working title: THE FIFTH LAW.

Genre:

* Open-world fantasy RPG
* Creature taming and development
* Elemental magic
* Exploration and adventure
* Settlement construction
* Civilization management
* Dynamic economy
* Kingdom relationships

The player must experience freedom, discovery, progression, ownership, creativity, and wonder.

The game must have its own original intellectual property.

Use existing games only as references for successful design principles:

* GTA: open-world freedom, environmental continuity, and living-world simulation.
* Genshin Impact: stylized environments, colors, and magical visual effects.
* Zelda: environmental interaction and exploration.
* Hogwarts Legacy: magical movement and spell presentation.
* MU Online: magical abilities, equipment, and character progression.
* ARK: large creatures, taming, and riding.
* Anno 1800: production chains, settlement management, and trade.
* Ori: environmental beauty, atmospheric lighting, and visual composition.

Do not copy protected characters, maps, assets, music, dialogue, or storylines.

3. NON-NEGOTIABLE REQUIREMENTS

The following requirements override convenience and implementation shortcuts:

1. Animation quality is a primary product requirement.
2. The game must use real interactive 3D environments.
3. The world must feel alive.
4. The approved concept artwork defines the artistic target.
5. All player-facing content must use natural, grammatically correct Hebrew.
6. The player must have meaningful freedom.
7. All towns and kingdoms must be visible on the world map from the beginning.
8. Do not implement hidden settlements.
9. Do not include background music.
10. Do not implement creature fatigue meters.
11. Creature crossbreeding is postponed.
12. Do not introduce darkness-based magic.
13. The player is the founder and highest authority of their settlement.
14. The settlement manager operates under the player’s authority.
15. The story must remain secondary to gameplay.
16. Performance must be considered from the beginning.
17. Do not sacrifice visual identity to increase world size.
18. Do not present incomplete systems as finished features.
19. Do not introduce paid services or recurring costs without approval.
20. Preserve all approved design decisions throughout development.

4. DEVELOPMENT STRATEGY

Do not attempt to implement the entire game in a single uncontrolled generation.

Build a modular, extensible foundation.

Before writing gameplay code:

* Inspect the existing repository, if available.
* Inspect all supplied visual references.
* Identify available development and asset-generation tools.
* Verify browser compatibility.
* Define dependencies and their licenses.
* Establish technical and artistic acceptance criteria.
* Create permanent project documentation.
* Identify missing 3D assets and animation requirements.
* Establish a realistic development roadmap.

Use the available coding environment to implement, execute, inspect, test, and improve the project.

Do not merely provide code snippets or explanations when direct implementation is possible.

Maintain a persistent development log.

At the end of each milestone, document:

* Implemented functionality.
* Tested functionality.
* Performance measurements.
* Visual quality assessment.
* Known limitations.
* Missing assets.
* Technical debt.
* Next development tasks.

5. PERMANENT PROJECT DOCUMENTATION

Create and maintain the following files:

* CLAUDE.md
* GAME_DESIGN.md
* ART_DIRECTION.md
* ANIMATION.md
* WORLD.md
* CHARACTERS.md
* CREATURES.md
* MAGIC.md
* HOUSING.md
* SETTLEMENTS.md
* ECONOMY.md
* QUESTS.md
* HEBREW_UI.md
* ARCHITECTURE.md
* PERFORMANCE.md
* ASSET_MANIFEST.md
* TESTING.md
* ROADMAP.md
* DEVELOPMENT_LOG.md
* DECISIONS.md

CLAUDE.md must contain the permanent development rules and reference the relevant specification files.

Read the relevant documents before modifying a subsystem.

Never silently replace approved requirements.

Record proposed changes separately from approved decisions.

6. ART DIRECTION

Combine three complementary artistic directions:

* Living Fantasy: approximately 50%.
* Celestial Fantasy: approximately 25%.
* Epic Elemental Fantasy: approximately 25%.

Living Fantasy is the dominant visual identity.

The world must feature:

* Rich vegetation.
* Colorful magical flowers.
* Crystal formations.
* Clear rivers and waterfalls.
* Enormous ancient trees.
* Floating islands.
* Majestic mountains.
* Beautiful fantasy architecture.
* Large magical creatures.
* Warm settlements.
* Bright skies.
* Atmospheric clouds.
* Glowing natural materials.

Use stylized 3D rendering inspired by high-quality animated fantasy films and hand-painted environments.

The supplied artwork is the visual quality benchmark.

Avoid:

* Generic low-poly environments.
* Primitive geometric characters.
* Cubic animals.
* Flat, lifeless terrain.
* Excessive empty spaces.
* Repetitive architecture.
* Cheap-looking particle effects.
* Overly dark environments.
* Excessive bloom.
* Uncontrolled visual clutter.
* Photorealism that conflicts with the approved animated style.

Create coherent visual compositions with foreground, middle-ground, and background detail.

Use scale, color contrast, silhouettes, atmospheric perspective, and environmental movement to communicate wonder.

7. COLOR AND LIGHTING

Develop a consistent color language.

Nature:
Emerald, turquoise, warm green, pink blossoms, golden sunlight.

Celestial environments:
Pearlescent white, sapphire, lavender, gold, and soft blue.

Ancient architecture:
Warm stone, natural wood, deep blue, and gold accents.

Magic:
Distinct elemental palettes, luminous gradients, and controlled emissive materials.

Use:

* Cel shading.
* Stylized physically based materials.
* Soft shadows.
* Rim lighting.
* Controlled bloom.
* Atmospheric scattering.
* Water reflections.
* Distance fog.
* Color grading.
* Local magical illumination.

Avoid rapid flashing, repetitive strobe effects, excessive screen shake, and aggressive brightness changes.

Provide adjustable visual-effect intensity, reduced-motion options, and camera-shake controls.

Visual beauty must not depend on uncomfortable sensory effects.

8. ANIMATION — HIGHEST PRIORITY

Animation must be developed as a core system, not an optional finishing stage.

Use genuine skeletal animation, procedural animation, and independently animated visual effects.

Character animation requirements:

* Idle breathing.
* Natural weight shifting.
* Walking.
* Running.
* Turning.
* Jumping.
* Landing.
* Swimming.
* Climbing where appropriate.
* Spell preparation.
* Spell execution.
* Spell recovery.
* Mounting creatures.
* Dismounting creatures.
* Flying.
* Interacting with objects.
* Sitting.
* Conversational gestures.

Use animation blending and state machines.

Implement smooth transitions between movement and interaction states.

Avoid sliding feet, abrupt rotations, rigid limbs, and unnatural transitions.

Use inverse kinematics where practical.

Include secondary animation for:

* Cloaks.
* Clothing.
* Hair.
* Creature tails.
* Wings.
* Decorative accessories.
* Vegetation.

Every major spell must have a distinct animation sequence:

1. Anticipation.
2. Energy accumulation.
3. Character movement.
4. Element manifestation.
5. Main magical action.
6. Environmental response.
7. Gradual dissipation.
8. Return to idle.

Do not represent magic using only colored spheres or basic particle emitters.

Water must flow.

Fire must curl and expand organically.

Air must communicate direction and motion.

Earth must have weight.

Ice must form crystalline structures.

Nature magic must communicate growth.

Gravity magic must distort movement and spatial relationships.

Use GPU particles, animated meshes, ribbons, trails, shaders, decals, and local lighting where appropriate.

Create visual quality tests for animations.

Do not mark animation milestones complete until actual rendered movement has been inspected.

9. MAIN CHARACTER

Use the approved character references based on the supplied photograph.

Preserve:

* Black wide-brimmed hat.
* Recognizable facial identity.
* Mustache.
* Original clothing inspiration.
* Dark vest.
* Plaid shirt.
* Wide trousers.
* Boots.

Translate the approved design into a stylized 3D character.

Create a proper character model with:

* Consistent proportions.
* Facial expressions.
* Skeletal rig.
* Animation clips.
* Material variations.
* Modular clothing.
* Accessories.
* Appropriate levels of detail.

The character must not be replaced by a generic fantasy wizard.

Advanced clothing, decorative accessories, magical jewelry, and optional equipment can be unlocked later.

A staff must not be mandatory for spellcasting.

The player is simultaneously:

* A magical adventurer.
* A creature companion and trainer.
* A settlement founder.
* A civilization developer.
* The highest decision-making authority in their settlement.

10. CAMERA AND CONTROLS

Implement three camera modes.

Third-person camera:

* Primary exploration mode.
* Smooth orbit.
* Adjustable zoom.
* Collision avoidance.
* Stable movement.
* Character-centered framing.

Strategic camera:

* Settlement construction.
* Resource management.
* Building placement.
* Worker assignments.
* Regional overview.

Cinematic camera:

* Creature flight.
* Major magical discoveries.
* Titan encounters.
* Legendary spell sequences.
* Optional scenic views.

Allow intuitive switching between modes.

Support:

* Keyboard and mouse.
* Touch controls.
* Tablets.
* Smartphones.
* Landscape orientation as the preferred mobile experience.

Use responsive controls.

Avoid excessive automatic camera movement.

11. OPEN WORLD

Build a seamless, expandable world architecture.

The player should eventually be able to travel between settlements, forests, mountains, oceans, floating islands, and creature habitats.

Use world streaming instead of loading the entire world into memory.

Implement:

* Terrain chunks.
* Regional asset manifests.
* Distance-based simulation.
* Asynchronous loading.
* Object pooling.
* Level-of-detail systems.
* Spatial indexing.
* Persistent world state.
* Collision systems.
* Navigation systems.

Do not create artificial loading barriers between nearby areas when technically avoidable.

The entire world map must be visible from the beginning.

Discovery should reveal information, creatures, resources, temples, and opportunities — not hidden towns.

Initial world regions:

Elyndor:
Green valleys, waterfalls, agriculture, and the player’s starting settlement.

Aetheria:
Floating islands, celestial architecture, and airship engineering.

Drakoria:
Dragon habitats, mountains, and creature-related equipment.

Aquarion:
Oceans, islands, coastal settlements, and aquatic creatures.

Solmara:
Golden deserts, ancient ruins, metals, and magical stones.

Frostveil:
Snow-covered mountains, ice formations, and rare crystals.

Verdania:
Enormous forests, colorful dinosaurs, and rich ecosystems.

Titanis:
Vast landscapes inhabited by enormous wandering titans carrying temples.

These names remain provisional.

Implement a day-and-night cycle.

Maintain the colorful fantasy identity during nighttime.

12. MAGIC SYSTEM

Create nine initial magical families:

* Air.
* Water.
* Fire.
* Earth.
* Electricity.
* Ice.
* Light.
* Nature.
* Gravity.

Do not implement darkness magic.

The four original elements form the initial foundation.

Additional magical families can be discovered through exploration, research, and progression.

Each family requires:

* Unique animation language.
* Unique color palette.
* Distinct environmental interactions.
* Skill tree.
* Unlock requirements.
* Upgrade progression.
* Data-driven spell definitions.
* Optional creature interactions.

Five proposed progression tiers:

* Basic.
* Advanced.
* Expert.
* Combined.
* Legendary.

Progression should expand functionality and visual sophistication, not merely increase numerical power.

Examples of magical combinations:

Water + Nature:
Restore vegetation and create magical forests.

Earth + Fire:
Create molten crystal formations.

Air + Water:
Generate floating water streams and cloud formations.

Ice + Light:
Create luminous crystalline structures.

Nature + Light:
Restore damaged environments.

Earth + Gravity:
Create floating terrain structures.

Use fictional game mechanics and internally consistent rules.

Define a reusable spell architecture rather than hardcoding every effect.

Include:

* Spell registry.
* Unlock conditions.
* Animation references.
* Effect parameters.
* Resource requirements.
* Environmental compatibility.
* Combination rules.
* Upgrade modifiers.

13. MAGIC PROGRESSION AND TEMPLES

Magic upgrades must be distributed throughout the world.

Do not limit progression to a single skill menu.

Create opportunities through:

* Ancient temples.
* Research.
* Magical books.
* Rare crystals.
* Environmental challenges.
* Creature relationships.
* Discoveries.
* Titan-mounted temples.

Some enormous titans carry ancient structures on their backs.

The player can travel to these moving locations and unlock specialized magical knowledge.

Upgrades should feel like discoveries and accomplishments.

The optional concept of a fifth fundamental law remains undecided.

Do not finalize it without approval.

14. CREATURE DESIGN

Creatures are a major gameplay pillar.

Prioritize large, majestic, intimidating, beautiful creatures.

Avoid making small cute companion animals the primary creature collection.

Creature families:

DRAGONS

* Aetherion: celestial air dragon.
* Aquaris: aquatic dragon.
* Solaryn: solar dragon.
* Floragon: nature dragon.
* Crysthor: crystalline dragon.
* Nebulon: cosmic dragon.
* Terravon: earth dragon.
* Frostalis: ice dragon.

DINOSAURS

Include original fantasy interpretations of:

* Tyrannosaurus.
* Spinosaurus.
* Triceratops.
* Velociraptor.
* Brachiosaurus.
* Ankylosaurus.
* Stegosaurus.

Use varied anatomy, silhouettes, colors, magical materials, and abilities.

LARGE MAGICAL BEASTS

* Giant tigers.
* Saber-toothed predators.
* Giant lions.
* Magical panthers.
* Enormous gorillas.
* Giant eagles.
* Armored fantasy creatures.

TITANS

* Titanora: enormous temple-bearing dinosaur.
* Ocean Titan: aquatic creature carrying an island.
* Sky Titan: flying whale carrying ancient ruins.
* Verdantis: enormous turtle supporting an ecosystem.
* Floratitan: enormous dinosaur supporting forests.

Do not implement creature crossbreeding in the current development scope.

Naturally occurring fantasy creatures may have original anatomy.

15. CREATURE SYSTEMS

Each tameable creature should eventually support:

* Individual identity.
* Species-specific abilities.
* Natural habitat.
* Food preferences.
* Taming.
* Training.
* Summoning.
* Riding where appropriate.
* Flight where appropriate.
* Swimming where appropriate.
* Work assignments.
* Equipment customization.
* Development stages.
* Home habitat.
* Persistent ownership.

Do not implement fatigue meters.

Creature development may include:

* Egg.
* Juvenile.
* Adult.
* Advanced or legendary form.

Development timing must be configurable.

Do not force unnecessarily long real-world waiting periods.

Creature animations:

* Breathing.
* Walking.
* Running.
* Turning.
* Sleeping.
* Eating.
* Looking around.
* Social interaction.
* Wing movement.
* Takeoff.
* Flight.
* Landing.
* Swimming.
* Magical abilities.
* Responding to player commands.

Creature movement must communicate size and weight.

Large creatures must not move like scaled-up small animals.

Implement species-specific locomotion profiles.

16. WILDLIFE AND ECOLOGY

Create a living ecosystem containing both magical creatures and ordinary wildlife.

Wildlife contributes to:

* Food supply.
* Agriculture.
* Material production.
* Settlement development.
* Environmental restoration.
* Creature care.

Resources may include:

* Wool.
* Leather.
* Feathers.
* Naturally shed scales.
* Eggs.
* Meat.
* Fish.
* Honey.
* Magical crystals.

Use abstract, non-graphic resource collection.

Some wildlife can be adopted for agricultural, transportation, construction, and production tasks.

Do not implement graphic animal harm.

Simulate ecological relationships at an appropriate computational cost.

17. PLAYER HOUSING

The player must have a personal home and expandable estate.

Start with a modest but beautiful property.

Allow progression toward a large magical estate.

Potential areas:

* Personal residence.
* Founder office.
* Magic practice hall.
* Library.
* Trophy room.
* Dressing room.
* Magical garden.
* Greenhouse.
* Dragon habitat.
* Dinosaur valley.
* Aquatic habitat.
* Egg incubation area.
* Scenic terrace.

The player must be able to physically explore their property.

Do not reduce housing to a static management screen.

Creature habitats should feel natural and spacious.

Allow building placement, decoration, expansion, and environmental modification.

The founder office provides access to settlement management.

18. SETTLEMENT MANAGEMENT

The player is the founder and supreme authority.

The settlement manager is a subordinate operational role.

Management hierarchy:

Player → Settlement Manager → Specialists → Workers.

The player controls:

* Development priorities.
* Construction.
* Resource allocation.
* Trade policies.
* Expansion.
* Research.
* Infrastructure.
* Specialist assignments.

The manager handles routine operations according to player instructions.

Specialists:

* Engineer.
* Tailor.
* Magic researcher.
* Creature trainer.
* Merchant.
* Agricultural specialist.
* Exploration coordinator.

Specialists must have meaningful functions, distinct visual identities, and concise interactions.

Avoid excessive NPC complexity that does not improve gameplay.

Settlements should continue operating while the player explores other regions during an active game session.

Use lightweight background simulation for distant settlements.

19. BUILDING AND ENGINEERING

Implement modular construction systems.

Building categories:

* Residential.
* Commercial.
* Agricultural.
* Research.
* Engineering.
* Storage.
* Transportation.
* Decorative.
* Creature habitats.

Construction should support:

* Placement previews.
* Terrain validation.
* Collision checks.
* Resource costs.
* Worker assignments.
* Upgrade paths.
* Building persistence.

Magic can assist with fictional construction and environmental modification.

Allow the settlement to grow from a small town into a larger civilization.

Allow founding additional settlements in later milestones.

20. ECONOMY AND TRADE

Create an internally consistent fictional economy.

Resource categories:

* Food.
* Wood.
* Stone.
* Metals.
* Textiles.
* Magical crystals.
* Crafted materials.
* Creature-related resources.

Create production chains.

Example:

Agriculture → Food → Settlement supply.

Wool → Tailor → Clothing and creature accessories.

Stone + Wood → Engineer → Buildings.

Crystals + Research → Magical upgrades.

Implement inventory and storage.

Create regional supply and demand.

Trade should provide meaningful reasons to travel between settlements.

Avoid arbitrary infinite resource creation.

Use data-driven prices, production rates, and transportation capacity.

21. AIRSHIPS AND TRANSPORTATION

Airships primarily serve transportation and trade.

Example gameplay scenario:

A distant settlement requests a large shipment.

The player’s creature cannot carry the entire shipment.

The player assigns an airship, prepares cargo, selects the destination, and completes the trade.

Implement:

* Cargo capacity.
* Loading and unloading.
* Trade destinations.
* Delivery missions.
* Airship upgrades.
* Visual travel animation.
* Arrival and departure.

Transportation ports are for vehicles.

Personal creatures live in their owners’ habitats, not public transportation terminals.

22. TAILOR AND CUSTOMIZATION

Create a tailor specialist within settlements.

The tailor can produce:

* Clothing.
* Cloaks.
* Decorative accessories.
* Saddles.
* Creature ornaments.
* Magical-looking equipment.

Support material requirements.

Allow the player to preview customization options.

Use modular meshes and materials where possible.

Customization must preserve character and creature identity.

23. REPUTATION AND KINGDOM RELATIONSHIPS

All settlements are visible from the beginning.

Initial visits should generally be welcoming.

Relationships evolve according to:

* Fair trade.
* Completed agreements.
* Hospitality.
* Assistance.
* Repeated visits.
* Settlement cooperation.
* Player decisions.

Each settlement maintains an independent reputation value.

Reputation affects:

* Trade opportunities.
* Access to services.
* Dialogue.
* Cooperation.
* Available quests.
* Diplomatic relationships.

Do not create unnecessary hostility simply to force conflict.

24. DYNAMIC QUESTS

Generate quests from meaningful world conditions.

Examples:

* Food shortages.
* Construction material requests.
* Cargo deliveries.
* Creature care.
* Rare creature sightings.
* Research opportunities.
* Environmental restoration.
* Temple discoveries.
* Titan encounters.
* Regional trade requests.

Quest generation must be based on actual simulated state.

Avoid repetitive meaningless tasks.

Each quest requires:

* Clear Hebrew description.
* Objective.
* Relevant location.
* Progress tracking.
* Completion conditions.
* Appropriate reward.
* World-state consequences where applicable.

25. STORY

The story is intentionally lightweight.

An ancient civilization once connected magic, engineering, and legendary creatures.

It disappeared, leaving temples, ruins, magical knowledge, and wandering titans.

The protagonist discovers an unusual ability to learn and combine multiple magical families.

The player establishes a settlement and explores the world.

Do not force a linear campaign.

The player chooses their priorities.

Keep dialogue concise.

Do not allow narrative sequences to interfere excessively with exploration.

26. HEBREW LOCALIZATION

All player-facing content must be written in correct, natural Hebrew.

This includes:

* Menus.
* Buttons.
* Settings.
* Tooltips.
* Character dialogue.
* Creature descriptions.
* Quests.
* Notifications.
* Inventory.
* Error messages.
* Tutorials.
* Loading screens.
* Management interfaces.

Use UTF-8.

Implement full RTL layout.

Set the document language to Hebrew.

Use proper bidirectional text handling for numbers, Latin names, and mixed-language content.

Use CSS logical properties.

Do not manually reverse Hebrew strings.

Use a properly licensed Hebrew-supporting font.

Maintain a centralized localization dictionary.

Do not hardcode interface strings across gameplay modules.

Example approved terminology:

* מפת העולם
* בית השחקן
* ניהול העיירה
* משרד המייסד
* מנהל העיירה
* כישופים
* שדרוג כוחות
* יצורים
* אילוף
* זימון
* רכיבה
* משאבים
* מסחר
* משלוחים
* ממלכות
* מוניטין
* משימות
* הגדרות
* שמירת משחק
* המשך משחק
* משחק חדש

Review every visible Hebrew string.

Reject broken grammar, meaningless generated Hebrew, reversed punctuation, clipped text, and awkward literal translations.

Do not use text embedded in generated concept artwork as production UI.

Build actual accessible interface elements.

27. USER INTERFACE

Follow the approved visual references:

* Deep-blue panels.
* Elegant gold borders.
* Magical icons.
* Clear typography.
* Rich illustrated creature previews.
* Organized navigation.
* Minimal visual clutter during exploration.

The interface should feel like a premium fantasy RPG.

Separate exploration HUD from management interfaces.

During exploration, show only essential information.

Management screens may provide additional details.

Support touch-friendly controls.

Provide responsive layouts for desktop, tablet, and smartphone.

Do not turn the game into a collection of static dashboards.

Every interface must connect to functional gameplay systems.

28. AUDIO

Do not include background music.

Do not generate or download musical tracks.

Use lightweight environmental sound effects:

* Wind.
* Forest ambience.
* Flowing water.
* Waterfalls.
* Birds.
* Creature sounds.
* Footsteps.
* Wing movement.
* Settlement activity.
* Magical effects.

Use compressed audio formats supported by target browsers.

Load sounds only when required.

Implement distance-based audio attenuation.

Provide independent volume controls and a mute option.

Audio must not prevent gameplay from functioning.

29. TECHNICAL ARCHITECTURE

Preferred stack:

* TypeScript.
* Babylon.js.
* Vite.
* WebGPU where supported.
* WebGL 2 fallback.
* glTF/GLB assets.
* KTX2 compressed textures where supported.
* IndexedDB.
* Web Workers.
* Web Audio API.
* Progressive Web App support.

Verify current package versions and browser support before implementation.

Use stable, compatible dependencies.

Keep rendering, simulation, input, UI, and persistence separated.

Suggested source structure:

src/
core/
rendering/
world/
terrain/
animation/
characters/
creatures/
magic/
physics/
navigation/
settlements/
economy/
quests/
reputation/
housing/
inventory/
audio/
input/
camera/
ui/
localization/
persistence/
workers/
diagnostics/
data/
tests/

assets/
models/
animations/
textures/
materials/
audio/
icons/
environments/

references/
approved-concept-art/

docs/

Keep reference artwork separate from runtime assets.

Use typed interfaces and validated data definitions.

Avoid enormous monolithic source files.

Avoid unnecessary dependencies.

Use deterministic simulation where practical.

30. ASSET PRODUCTION

The approved images are concept references, not finished 3D assets.

Do not pretend that displaying these images creates a 3D game.

Create or acquire properly licensed 3D assets.

For each asset, record:

* Source.
* License.
* File size.
* Polygon count.
* Texture resolution.
* Rig availability.
* Animation availability.
* LOD availability.
* Artistic approval status.

If Blender or other asset-production tools are available, use them where appropriate.

If professional-quality assets cannot be generated with the available tools, identify the limitation.

Create a replaceable asset pipeline.

Temporary assets must be explicitly identified as placeholders.

Do not claim the visual quality target has been achieved using primitive placeholders.

31. PERFORMANCE ENGINEERING

Target smooth gameplay on desktop and supported mobile devices.

Provisional targets:

* Desktop: approximately 60 FPS.
* Supported mobile devices: approximately 30 FPS or better.
* Responsive input.
* No persistent memory growth.
* No unnecessary full-world loading.
* No severe traversal stuttering.

These are engineering targets, not guaranteed results.

Measure actual performance.

Implement:

* Frustum culling.
* Distance culling.
* LOD.
* Instancing.
* Object pooling.
* Texture compression.
* Asset streaming.
* Animation throttling for distant entities.
* Dynamic resolution.
* Adjustable shadow quality.
* Particle budgets.
* Adaptive rendering quality.
* Web Worker simulation.
* Memory cleanup.
* Frame-time monitoring.

Use separate quality profiles:

* Low.
* Medium.
* High.
* Ultra.

Do not remove the artistic identity from lower-quality profiles.

Prefer reducing expensive rendering details while preserving color, silhouettes, and animation readability.

Create a diagnostic overlay showing:

* FPS.
* Frame time.
* Draw calls.
* Active entities.
* Loaded world chunks.
* Estimated asset memory.
* Rendering backend.

32. SAVE SYSTEM

Implement local single-player persistence.

Save:

* Player position.
* Character progression.
* Learned spells.
* Owned creatures.
* Creature development.
* Inventory.
* Housing.
* Buildings.
* Settlement resources.
* Worker assignments.
* Reputation.
* Quest progress.
* Settings.

Use IndexedDB.

Implement versioned save schemas.

Support automatic and manual saving.

Provide save export and import.

Handle corrupted or incompatible saves gracefully.

Do not require an external account for the initial version.

The world continues simulating while the game is active.

Do not claim continuous simulation while the browser is closed without an appropriate backend.

33. BROWSER AND PWA DEPLOYMENT

The game must be accessible through a normal browser URL.

Prepare deployment through GitHub Pages.

Configure:

* Production build.
* Correct repository-relative asset paths.
* HTTPS-compatible behavior.
* Web app manifest.
* Application icons.
* Service worker.
* Cache versioning.
* Safe update behavior.
* GitHub Actions deployment workflow.

Support installation or addition to the home screen where the browser permits it.

Do not require a dedicated app-store installation.

Do not expose secrets or API credentials in frontend code.

The initial version must not require a paid backend.

Document exact local development and deployment commands.

34. QUALITY ASSURANCE

Create automated and manual tests.

Test:

* Game startup.
* Player movement.
* Camera behavior.
* Collision.
* Animation transitions.
* Spell activation.
* Creature summoning.
* Creature riding.
* Inventory.
* Save and load.
* Settlement simulation.
* Hebrew rendering.
* Responsive layouts.
* World streaming.
* Asset loading.
* Browser compatibility.
* Performance.

Use available browser automation tools.

Capture actual screenshots of the rendered game when possible.

Compare the results against approved reference artwork.

Inspect gameplay rather than relying only on successful compilation.

Never fabricate benchmark results or testing outcomes.

35. DEVELOPMENT ROADMAP

PHASE 0 — FOUNDATION

* Inspect environment and references.
* Establish documentation.
* Verify dependencies.
* Design architecture.
* Establish asset pipeline.
* Create development and testing workflows.

PHASE 1 — VISUAL VERTICAL SLICE

Create one exceptionally polished playable area in Elyndor.

Include:

* Recognizable main character.
* Beautiful stylized 3D forest.
* River and waterfall.
* Small settlement.
* Player home.
* Floating islands in the distance.
* Natural environmental movement.
* Third-person movement.
* Four initial elemental spells.
* One visually impressive dragon.
* Basic riding and flight.
* Hebrew interface.
* Environmental audio.
* Local save system.

This phase is the most important visual quality gate.

PHASE 2 — CREATURE SYSTEMS

* Creature ownership.
* Taming.
* Summoning.
* Training.
* Development.
* Habitats.
* Additional creature species.

PHASE 3 — SETTLEMENT SYSTEMS

* Founder office.
* Settlement manager.
* Specialists.
* Building.
* Resources.
* Production.
* Housing expansion.

PHASE 4 — ECONOMY AND WORLD INTERACTION

* Trade.
* Airships.
* Regional relationships.
* Dynamic quests.
* Reputation.

PHASE 5 — MAGIC EXPANSION

* Additional magical families.
* Spell combinations.
* Skill trees.
* Temples.
* Titan-based progression.

PHASE 6 — WORLD EXPANSION

* Additional regions.
* Additional settlements.
* Larger ecosystems.
* Seamless travel.
* Additional titans.
* Expanded exploration.

PHASE 7 — POLISH AND RELEASE

* Animation improvements.
* Visual improvements.
* Optimization.
* Mobile compatibility.
* Hebrew review.
* Save migration.
* Deployment.
* Regression testing.

Do not rush into later phases before the visual foundation meets the approved standard.

36. ACCEPTANCE CRITERIA FOR THE FIRST PLAYABLE VERSION

The first playable version must demonstrate:

* A real 3D world.
* A recognizable protagonist.
* Smooth third-person movement.
* Beautiful environmental art.
* Distinct elemental animations.
* A genuinely animated dragon.
* Functional interaction.
* Correct Hebrew interface.
* Environmental sound without music.
* Functional local saving.
* A successful production build.
* Browser accessibility.

The player must be able to move freely and interact with the environment.

A static illustration, slideshow, animated dashboard, or primitive scene does not satisfy these requirements.

37. FINAL EXECUTION INSTRUCTION

Begin by inspecting the repository and supplied visual references.

Create the permanent documentation and implementation architecture.

Then begin Phase 0 and proceed toward the Phase 1 visual vertical slice.

Use your available development tools to create actual project files, run the application, inspect results, identify problems, and improve the implementation.

Use independent specialist agents or parallel tasks only when supported by the environment and when their work can be safely integrated.

Maintain one coherent architecture.

Do not duplicate systems.

Do not silently change the artistic direction.

Do not introduce unapproved features.

Do not use unnecessary paid services.

If a critical asset or capability is unavailable, explain the limitation and provide a concrete resolution plan.

Your first priority is to prove that THE FIFTH LAW can become a beautiful, responsive, magical, living 3D world.

Prioritize animation, artistic consistency, environmental beauty, and genuine gameplay over the number of unfinished features.

Begin development.
