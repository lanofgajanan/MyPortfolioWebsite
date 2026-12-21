# Portfolio code map

Start with a symbol search. For example, `rg -n 'function (exhibitions|aim|enter|project|pick)' city/metro/exhibits.js`. Source takes priority over these pointers.

## Phases 13E and 13F

- [exhibits.js](city/metro/exhibits.js) batches stepped links, service bays and accent strips into the existing tower meshes. `crossing` converts neighboring landings into local coordinates. `wallView` eases the camera angle toward front-on for phones. [Route tests](tests/drone-paths.mjs) check the steps and camera envelope. Shared articles in [content](city/content/) use Megacity hashes. [Legacy’s loader](city/tour-content.js) points those links to the site root.
- [routes.js](city/metro/routes.js) distinguishes `#ride/shaft/records` from the ordinary shaft ride. [main.js](city/metro/main.js) returns to the credential by button or Escape and resolves the link to the article without WebGL. [Browser checks](tests/metro-browser.mjs) cover picking, history, touch and fallback.

## Phase 13D

- [facilities.js](city/metro/facilities.js) builds the four open exhibits, station copy and controls. Each model reuses one instanced mesh created on entry or within 1.5 km. Landscape phones extend the display in front of the columns. [Placement](decisions.md#facilities-after-13c)
- [routes.js](city/metro/routes.js) reserves `#project/<id>/visit` for these four. [main.js](city/metro/main.js) handles entry, station stepping, return and article fallback. [exhibits.js](city/metro/exhibits.js) registers pick targets and uses the same projection path as the research console.
- [Model checks](tests/facilities.mjs) cover five sizes. [Browser checks](tests/metro-browser.mjs) exercise entry, touch, keyboard, free flight, project return and fallback.

## Phase 13C

| Concern | Where to look |
| --- | --- |
| Architecture and picking | [exhibits.js](city/metro/exhibits.js) anchors the existing five floors. [research.js](city/metro/research.js) adds the open survey deck below the first wall. Local +Z faces visitors. Entrance, column signs, tabletop and console resolve to the same lab address. |
| Data | [main.js](city/metro/main.js) supplies a factory for the existing network, growth and passenger line. The deck builds its model once on approach or entry. It hides the model outside 1 km. No additional generator, renderer or engine export. |
| Instrument | `miniature` batches relief, roads and footprints, instances sampled blocks, and uses a local shader. `surveyDeck.view` aims the flight and sizes the console. `exhibitions.project` projects selectable controls onto the console after travel. `fold` restores its printed sign in flight. [Design and limits](decisions.md#research-facility) |
| Travel and controls | [routes.js](city/metro/routes.js) reserves `#project/cyberspace/lab` separately from floors. [main.js](city/metro/main.js) routes arrows, swipe, wheel, skip, project return and fallback. `researchControls` connects local layer separation and wire strength to the model, with access to the existing inspector and shader lab. |
| Verification | `node tests/research.mjs` checks real generated data, layer visibility, bounds, reuse and guided clearance against deck steel. [Integrated checks](#verification) |

## Guided camera

[Scout](city/metro/companion.js) blends its position and fins in camera space after the flight pose updates. Perspective zoom cancels out of its apparent size. The paused view keeps drawing until the blend settles. [Motion checks](tests/scout-flight.mjs)

[Home showcase](city/metro/showcase.js) runs only at the settled Gateway with normal motion. The camera starts over Corpo Plaza and descends toward the garden. The 16 shots are connected by flights, including the ferry return to Home. Each shot has a separate dwell and travel time. The outgoing Ride stays active during the pull-up. The camera then follows a low arc for nearby subjects or rises above the skyline for longer trips. It samples the incoming target every frame during descent. The shared scene accepts a preview clock so a journey can animate without opening its controls. Directed train shots use a separate timetable sample. Fly inherits the current view and district flights launch from the original Home pose. [Loop checks](tests/home-showcase.mjs)

[main.js](city/metro/main.js) calls `flightPath.visit`, advances a paused Anime.js timeline and swaps the caption for Skip flight during district shots. [flight.js](city/metro/flight.js) owns the camera, lens and alternate takes. It uses distance-sampled Bézier approaches for interruptions, walls, roof crossings and satellite view.

[drone.js](city/metro/drone.js) defines the nine tour sequences in seconds, world metres and degrees. `droneShot` reverses adjacent journeys or joins the destination's last bend for direct selections. It unwraps heading and limits Hermite slopes at the keys. The inspector samples the first forward takes with `tourGuide`. [Design](decisions.md#reading-and-navigation) · [Route clearance and framing](tests/drone-paths.mjs) · [Handoffs](tests/metro-paths.mjs)

## Other routes

- Ride destinations live in [routes.js](city/metro/routes.js). A ride with `returnTo` exposes the same destination through Return, Escape, the playback panel and no-WebGL fallback. Ordinary rides retain their district. The [inspector](city/metro/inspector.js) converts 16 existing engine survey poses to orbit controls. [Frame history](city/metro/performance.js) is bounded in memory and sampled after rendering. [Review tools](README.md#check-and-refresh-megacity)
- [Snapshot filtering](scripts/grid-snapshot.mjs) keeps public repository fields, dates and prior plot numbers. [Tests](tests/grid.mjs) exercise deterministic ordering, private data exclusion, growth and expiry. City controls loads [the visitor client](city/metro/visitors.js) on demand. The [loopback service](backend/server.js) owns temporary positions and persistent stars. Only the browser client ships in the static package. [Protocol and limits](presence-design.md)

- [Scout](city/metro/companion.js) and the header open [conversation.js](city/metro/conversation.js). [scout.js](city/metro/scout.js) scores question words with multinomial naive Bayes. Update its vocabulary and replies alongside the source articles. [Scope](decisions.md#later-and-limits) · [Topic tests](tests/scout.mjs) · [Chrome checks](tests/scout-browser.mjs)

- [grid.js](city/metro/grid.js) owns GitHub parcels, activity graphics and directory content. [exhibits.js](city/metro/exhibits.js) registers the scaled signs and pick targets. [routes.js](city/metro/routes.js) maps `#repo/<name>` to a tower. [main.js](city/metro/main.js) resolves names against the public snapshot, with directory fallback. [flight.js](city/metro/flight.js) rises above the roofs between plots.

- [index.html](index.html) hosts the viewport, navigation and tool controls. [metro.css](city/metro/metro.css) and [exhibits.css](city/metro/exhibits.css) style the tour and reading surfaces. In `city/metro/`, map.js, grid.js, companion.js, workbench.js and titles.js own their respective features.
- [Content](city/content/) → `fragment`, `read`, `enrich` in main.js. First project floors use fragments. Other floors reuse [case studies](city/metro/projects/) generated by [project-pages.mjs](scripts/project-pages.mjs). Change the source and regenerate. `homelab.html` contains three articles. Keep the independent 404, policies and résumé accessible.
- [Legacy City](city/legacy.html) uses `city/tour*.js`, `city/config/` and the original gallery. [CITY_MAP_PLAN.md](CITY_MAP_PLAN.md) covers earlier map authoring. Keep both available.
- [sync-city.mjs](scripts/sync-city.mjs) bundles from ../Cyberspace with esbuild and verifies matching Three.js. Never hand-edit `city/metro/engine/`. Refresh engine and worker together only for engine or export changes. [refresh-grid.mjs](scripts/refresh-grid.mjs) and the [workflow](.github/workflows/grid.yml) update observed public activity. The workflow can push. Keep it separate from local verification.

## Verification

- Targeted checks include `node tests/metro-paths.mjs` and `node tests/tour-paths.mjs`.
- Run `python3 scripts/preview.py --port 4180` from the root. With Playwright resolvable and Chrome installed, run `node tests/metro-browser.mjs`. Optional `PREVIEW_URL` and `SHOT_DIR` select origin and output. Also check motion manually since this suite uses reduced motion.
- `python3 -B scripts/package-site.py /tmp/portfolio-review-13c` needs a fresh destination outside the repo. It stages static files without publishing. See [README](README.md) for prerequisites.
