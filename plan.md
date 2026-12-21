# Megacity portfolio

[Current handoff](progress.md) · [Phase 13D](#phase-13d) · [Design decisions](decisions.md) · [Code map](architecture.md)

## Design direction

The visitor arrives at the edge of the garden district. Set the name and the two main actions on the left and give the towers the right side of the frame. Aim through the gap between the towers. Keep the camera low enough to see the different levels. During a guided flight, clear the view and offer Skip flight. Show the destination caption on arrival.

| Color | Use |
| --- | --- |
| Void #03070a | Sky and shaded text area |
| Glass #102530 | Reader |
| Paper #eff9f8 | Title and map path |
| Signal #97f2e0 | Position and focus |
| Copper #ffac66 | Current stop and moving lights |

Use the portfolio's Barlow and IBM Plex Mono for text and instruments, with a tightly set heavy system sans for measured titles. Keep buttons in sentence case. On phones, leave the skyline above the copy with the route rail in its own column.

```
     G/L                           rides   flight   settings
   ─
  ━━    Gajanan                       /|       /|
   ─    Lohar                        / |   /| / |
   ─    Explore   Projects          /  |  / |/  |
        Email                    ~~~~~route~~~~~~
```

A centered title would cover the tower entrance. The offset layout keeps it visible, and the position marker follows the actual street survey. Use an in-engine first frame for loading and WebGL fallback. Preserve the previous recorded tour as a separate exhibit.

## Review

Test direct project links, history, local contact actions, the gallery, reader recovery, travel, flight, transit, city inspection and graphics at desktop and mobile sizes. Keep shared visitor features optional for static hosting. Use the Cyberspace decision register for scope.

## Portfolio integration · Local review

The portfolio now loads the Megacity renderer and worker together. Legacy City remains accessible from the exhibit stop and the controls menu. Use the [local preview instructions](README.md#run-locally) to try the tour.

| Area | Where to check | Expected behavior |
| --- | --- | --- |
| Entrance and travel | Home, left rail, Satellite view, Fly | Nine stops, [guided drone flights](#guided-drone-flights), a position marker, free flight and a return to the current stop |
| Scout | Click the guide or choose Scout in the header | Ask a question, follow up, turn on speech or choose a destination. [Review Scout](#scout) |
| Transit | Rides → Follow C27 | Ten rides in the menu. A single marked container changes carriers as its timeline advances. |
| How the city works | Top right >_ → City inspector | Choose a viewpoint, separate layers, show the tour path and waypoints, or enter `help`. Closing restores the layers and the previous motion setting. |
| Shader lab | Top right >_ → Shader lab | Five sliders affect a separate tower preview. Closing it releases that renderer. |
| Projects | Projects or /city/metro/projects/ | Five case studies, direct links and an illustrated Evil Duck board with simulated lights |
| GitHub | /#district/github | Each public repository keeps its plot. Activity comes from a limited public snapshot. |
| Contact | Freelance enquiries | Email and résumé links stay usable without WebGL. |
| Recovery | /404.html and the reader | The boundary still links home. Individual missing entries leave other content available. |

### Scout

**Built for review · 21 December 2026** · [Conversation](architecture.md#other-routes) · [Flight](architecture.md#guided-camera) · [Scope](decisions.md#later-and-limits)

- Ask “What is WellCheck?” and then “Tell me more”. Scout matches questions locally to authored replies. Try “Where am I?” on a project floor or in free flight. Only choosing a shortcut moves the camera.
- Fly Home → About me → Projects. Scout eases forward on departure, folds its wings and returns to the side on arrival. Camera zoom keeps its apparent size stable. Skip a flight or change destinations midway to check for jumps.
- [Topic tests](tests/scout.mjs) and [flight tests](tests/scout-flight.mjs) passed, including slow frames and reduced motion. Chrome covered animated desktop and phone layouts. The [conversation checks](tests/scout-browser.mjs) simulated speech playback and cancellation.
- **Still to check on a physical phone** · Review takeoff and landing at the device’s frame rate. Enable Voice, listen to a reply and close the conversation mid-sentence to confirm playback stops.

### Guided drone flights

**Built for local review · 21 December 2026.** Nine shots form the tour loop. Travelling backwards turns each shot into a pull-out. Direct selections take a shorter aerial route into the destination’s final turn. Repeating a route alternates between two takes. [Camera direction](decisions.md#reading-and-navigation) · [Anime.js and Three.js implementation](architecture.md#guided-camera)

- Choose **Explore the city** at [Home](http://localhost:4180/). Follow the Garden boulevard between the towers, bank around the west tower and rise above the roofs to reveal About me.
- Choose **Next stop** from [About me](http://localhost:4180/#district/about-me) to skim the trade road and swing around the exhibition cylinder. From [Contact](http://localhost:4180/#district/contact), return Home to see the east tower arc.
- Try skipping, taking over with Fly and switching on reduced motion during a crossing.

Both takes of all 72 directed routes passed desktop and phone simulations. Chrome checks covered playback, skip, touch, free-flight takeover and reduced motion. **Open review** · Check pacing and frame rate on a physical phone, especially during street passes. [Current handoff](progress.md)

### Checks before publishing

- Run `node tests/drone-paths.mjs`, `node tests/scout-flight.mjs`, `node tests/metro-paths.mjs` and `node tests/tour-paths.mjs`. Run the [Chrome checks](tests/metro-browser.mjs) and review the [guided flights](#guided-drone-flights) with motion enabled.
- Review the résumé, case-study text, contact details and the public repository list. The board is illustrative. Replace placeholder project visuals when owner-supplied artwork and WellCheck screenshots are ready.
- Validate the static package with `scripts/package-site.py`. Check permissions and the first run of the public activity workflow if enabled on the hosting branch.

### Outside this phase

The city soundtrack, shared visitors, a full visual city editor and image comparison against approved screenshot references remain separate work.

### Local verification · 18 December 2026

The 98-file static build passed the Chrome checks, including touch navigation to the eastern archive, carousel title visibility in landscape, C27 playback with ambient motion paused, inspector restoration, partial reader failure, the standalone workbench, Legacy City and access to projects and contact without WebGL. The tests used an emulated touch viewport, reduced motion and local fallback fonts. Both route suites passed at five viewport ratios. The source city passed the generator validator and 19 test scripts.

No release was published. Physical phone performance and the scheduled GitHub job remain unverified.

## Phase 13 · The portfolio becomes the city

The current direction supersedes the first integration's modal reader and project picker. Leave Legacy City available as an exhibit and keep static pages for sharing and accessibility.

### Design

Use the existing void, paper, mint and copper palette with dark blue steel (#102530). Set the prose in Barlow, the large facade names in bold system sans and the location and machinery markings in IBM Plex Mono. A readable face sits between exposed service shafts and a catwalk. Keep the skyline in view and the camera still while reading. On a phone, approach the text more closely and reflow it within the same wall.

```
             rooftop landmark name
     lift    ┌──────────────────────┐     city
     shaft   │ Heading              │     lights
             │ Selectable copy      │
             │ Working links        │
          ═══╧══ maintenance deck ══╧══
                 travel controls
```

### Order of work

1. **13A** Put readable, clickable walls in the city. Combine cinematic approaches and stable alignment. Include the homelab story in About me with its connection to Aegis.
2. **13B** Replace the project popup with a rotating exhibition cylinder that leads to five facilities. Keep it discoverable in free flight.
3. **13C** Review the built [Cyberspace research facility](#phase-13c) and its miniature city before starting 13D.
4. **13D** Review the [four project exhibits](#phase-13d). **13E–F** Review the [hillside and public walls](#phases-13e-and-13f). Only build accessible interiors where they convey something useful.
5. **13G–H** Connect skippable transit to the [existing drone flights](#guided-drone-flights). Review phone layouts and accessibility across routes, then address real-device performance in a dedicated pass.
6. Finish the [Scout device checks](#scout) and remaining refinements. Keep the city soundtrack last.

Keep hidden discoveries and the citywide technical evolution journey for later. Keep server specifications out of the public story. Confirm unknown personal details before adding them.

### 13A and 13B · Ready for a fly-through

- Home → Projects approaches the rotating exhibition at the Foundry. Rotate with arrows, swipe or the wheel, then visit the facing display. Each of the five project towers has an introduction and four case-study floors. Static case studies and the original gallery in Legacy City remain accessible.
- Home → About me → Homelab starts at `/#about-me/homelab`. The first wall covers the Pavilion and services, the second covers networking, and the third links the Oracle Cloud move to Aegis. Only the age of the laptop is shown. No hardware capacity, cloud instance size or network credentials appear in this story.
- Camera movement can be skipped. Approaching in free flight prints copy on the physical signs. Click one to align the camera, select text and activate links. The shader lab and settings still use their own controls.
- Local checks covered the Chrome tour with reduced motion, pointer selection with motion on, touch emulation, missing content, fallback without WebGL, Legacy City and direct floor addresses. The static package contains 101 files. Physical devices and a published deployment were outside this pass.

**13A/B review points** · Check the cylinder, reading distance and chapter pacing. The current facades share structural modules. The functioning exhibition monorail, unique interiors and guided transit connections are still ahead.


### Phase 13C

**Built for review** · [Handoff and checks](progress.md) · A visitor can follow the project route from the rotating cylinder into a recognizable Cyberspace research facility, inspect a miniature of the city they just crossed and leave by the guided route or free flight. Keep article text on physical surfaces. [Creative direction](decisions.md#research-facility) · [Relevant code](architecture.md#phase-13c)

- Build an open, navigable interior at the existing landmark. Give the visitor an obvious entrance, stable reading angles, skippable camera travel and a clear return. Preserve the five existing project links and exhibition selection.
- Explain how geography, streets, plots, railway, districts and rendering combine. Give visitors control over the reconstruction. Reuse the current city's data. Clearly distinguish illustrative layers from measured geometry. Keep the miniature bounded, with no recursive city generation or duplicate full renderer.
- Connect the existing inspector and shader experiments where meaningful. Preserve their current access, avoid changing the outer city's settings and keep expensive work off the opening path. A smaller replica of the facility itself is optional.
- Verify links, entry, exit, repeat visits, camera clearance, free-flight discovery, keyboard, touch, reduced motion, content fallback and the existing tour. Check a narrow phone and landscape. Run relevant automated checks and stage the static package. Provide a local interactive link, useful camera stops, a before/after comparison and remaining caveats. Pause for review before 13D.

Keep the standalone city generator, hidden exploration and technical evolution timeline deferred. Audio remains last.


### Phase 13D

[Review links](progress.md) · [Placement](decisions.md#facilities-after-13c) · [Code map](architecture.md#phase-13d)

Each remaining project has a three-stop exhibit reached from its introduction or by picking it in free flight. Try the lights and thermal warning, compare home server connections, follow a check-in and change perspective on the street. Return with Project and continue up the five original floors or go back to the exhibition.

Review whether the open exhibits tell enough of each story before adding interiors. The electronics corridor, underground rooms and dedicated Second Street location remain design ideas.

### Phases 13E and 13F

[Local review](progress.md) · [Code map](architecture.md#phases-13e-and-13f) · [Scope](decisions.md#hillside-and-records)

Follow Origins through the three homelab floors to Education and Workshop. Fly backward to see the connected hillside. Lab Notes links writing to the projects. From Records, take the Fracture lift and return to the credential. Check the relay mast at Contact and both résumé formats.

The 13H browser checks cover the current build. Repeat after 13G adds transit. The full destination and device matrix remains open.

### Remaining roadmap review

[Shared phase order](../Cyberspace/docs/master-roadmap.md#phase-order) · [Limits](decisions.md#later-phase-limits) · [Checks](README.md#check-and-refresh-megacity)

Review the Workshop monorail detour and Records journeys. Compare the GitHub activity directory with public release links. In City inspector use Receiving yard, Glass crews, Tea counter, Buried avenue and Last road. Check framing before leaving the inspector for Fly. Save a device report for the dedicated phone pass. The design for live visitors is ready to evaluate separately before building services.
