# Megacity portfolio

[Current handoff](progress.md) · [Phase 13C](#phase-13c) · [Design decisions](decisions.md) · [Code map](architecture.md)

## Design direction

The visitor arrives at the edge of the garden district. Set the name and the two main actions on the left and give the towers the right side of the frame. Aim through the gap between the towers. Keep the camera low enough to see the different levels. When the visitor moves, the entrance folds into a stop caption.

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
| Entrance and travel | Home, left rail, Satellite view, Fly | Nine stops, a position marker, free flight and a return to the current stop |
| Transit | Rides → Follow C27 | Ten rides in the menu. A single marked container changes carriers as its timeline advances. |
| How the city works | Top right >_ → City inspector | Choose a viewpoint, separate layers, show the tour path and waypoints, or enter `help`. Closing restores the layers and the previous motion setting. |
| Shader lab | Top right >_ → Shader lab | Five sliders affect a separate tower preview. Closing it releases that renderer. |
| Projects | Projects or /city/metro/projects/ | Five case studies, direct links and an illustrated Evil Duck board with simulated lights |
| GitHub | /#district/github | Each public repository keeps its plot. Activity comes from a limited public snapshot. |
| Contact | Freelance enquiries | Email and résumé links stay usable without WebGL. |
| Recovery | /404.html and the reader | The boundary still links home. Individual missing entries leave other content available. |

### Checks before publishing

- Run `node tests/metro-paths.mjs`, `node tests/tour-paths.mjs` and the Chrome checks in [metro-browser.mjs](tests/metro-browser.mjs). Review screenshots on a phone as well as in the emulator.
- Review the résumé, case-study text, contact details and the public repository list. The board is illustrative. Replace placeholder project visuals when owner-supplied artwork and WellCheck screenshots are ready.
- Validate the static package with `scripts/package-site.py`. Check permissions and the first run of the public activity workflow if enabled on the hosting branch.

### Outside this phase

Audio, shared visitors, a full visual city editor and image comparison against approved screenshot references remain separate work. The companion has its initial behavioral animation and project shortcut. Further interactions can be refined after testing the tour.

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
3. **13C** Review the first complete facility. Develop the Cyberspace lab with a miniature city and demonstrations of the generator.
4. **13D–F** Develop custom facilities for the other projects, personal history, education, writing, credentials and contact. Only build accessible interiors where they convey something useful.
5. **13G–H** Blend skippable transit and direct camera journeys. Review phone layouts, accessibility and performance across routes.
6. Improve the companion, complete remaining refinements, then do audio last.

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
