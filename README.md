# Gajanan Lohar’s portfolio

The main tour explores Megacity, a 30 × 30 km city built with Three.js and [Cyberspace](https://github.com/lanofgajanan/Cyberspace). See [plan.md](plan.md) for the integration checklist.

On the homepage, Megacity opens at the Gateway and automatically tours the towers, garden, streets and moving trains. Select **Ⅱ** to pause or **▷** to resume. Choose **Explore the city** to leave the loop and visit the guided stops. With reduced motion enabled, the loop stays off and you can still navigate manually.

Scroll, swipe, or press Up and Down to move between stops. Open the left rail to jump to a district. Select **Rides** to follow a train, elevator or shipment. In **Fly**, drag to look around, move with WASD, use Q and E for height and hold Shift to boost. Escape returns to the tour.

The top-right **>_** menu contains **City inspector** and **Shader lab**. Drag to orbit, scroll to zoom and type `help` in the inspector for commands. The lab has its own small skyline. Its settings stay separate from the tour.

Choose **Projects** to approach the rotating exhibition cylinder. Use left and right arrows, swipe or rotate with the on-screen controls. Select the front display or press Enter to visit the building. Next floor climbs the facade. Use **Skip flight** for immediate arrival. Scroll the wall to read longer sections and follow its links. Escape returns to the exhibition or tour.

The homelab starts at `/#about-me/homelab`. Append `/2` for networking or `/3` for the Oracle Cloud move. Use `/#project/cyberspace/3` to share a project floor. The same writing remains available when WebGL fails.

Try `/#exhibition`, `/#district/github`, `/#ride/cargo`, `/#project/evilduck` and `/city/metro/projects/`. The original tour remains available at `/city/legacy.html`.

## Run locally

From the portfolio checkout, run the Python 3 preview server.

```sh
python3 scripts/preview.py
```

Open the URL printed in the terminal and keep the server running while you explore. By default, the operating system assigns a free port. On Windows, you can run `py -3 scripts/preview.py`.

The preview honors the `PORT` environment variable when present. Pass `--port 4179` to choose a fixed port or `--port 0` to request a free one explicitly. The server binds to loopback by default. For a temporary preview on another device, pass `--host 0.0.0.0` and open the machine’s LAN IP and printed port from that device.

The preview generates asset URLs from file contents, so a normal refresh picks up edits. The optional [systemd user service](scripts/portfolio-preview.service) uses a fixed port so its bookmark stays at [localhost:4179](http://localhost:4179/).

## Check and refresh Megacity

- Run `node tests/home-showcase.mjs --city` for the full idle camera loop with moving targets, including the ferry return to Home in portrait and landscape. The default offline run uses a stationary target to check framing and timing at six sizes.

- Run `bash scripts/check-site.sh` with Node 22 and Python 3.12 or newer for the offline suites and a fresh static package. Pass a new output path to keep it at a specific location. The [check workflow](.github/workflows/check-site.yml) runs this on pull requests and main pushes.
- In City inspector, choose a view and use **Fly from here**. Run `profile` in the terminal for first render time and recent frame intervals. Use `clear` before a measurement and **Save report** to download local JSON. The rolling window holds 300 rendered intervals, excluding hidden, modal and idle gaps. Reports count renderer resources. Use a device profiler for CPU, GPU and memory cost.
- Compare reviewed captures with `python3 scripts/compare-views.py /path/to/references /path/to/new-shots` using Pillow. Use separate directories and matching Chrome, graphics settings and viewport. The reference directory selects the required `portfolio-*.png` views. By default more than 3% of pixels changing by over 32 levels in any RGB channel triggers review. Configure with `--fraction` and `--channel`. The comparison never promotes a reference.

- Run `node tests/metro-browser.mjs` with Playwright and Chrome installed and the preview running on port 4180. Set `PREVIEW_URL` for another origin and `SHOT_DIR` for review images. The checks use reduced motion and exercise desktop and touch layouts. Run `node tests/districts-browser.mjs` for the nine-stop WebGL tour at both phone sizes, including Fly, touch controls, Escape and browser history. Run `node tests/fallback-browser.mjs` for every article floor and repository without WebGL in phone portrait and landscape. Run `node tests/scout-browser.mjs` to check Scout conversations and simulated voice.
- Edit stops and rides in [routes.js](city/metro/routes.js) and reader text in [city/content](city/content/). Run `node scripts/project-pages.mjs` to rebuild case studies and `node scripts/preview-cards.mjs` to capture their share images.
- With esbuild on your PATH, run `node scripts/sync-city.mjs ../Cyberspace` after testing the source renderer. Commit the matching generated engine and worker together. The preview needs only the files in this checkout.
- Run `node scripts/refresh-grid.mjs` to refresh the public activity snapshot. The scheduled workflow needs permission to push to the default branch. Observed public event days are a partial history.
- Run `python3 scripts/package-site.py /tmp/portfolio-site` to validate assets and prepare a new static directory. Use a fresh output path on each run. This command does not publish anything.

## Optional visitor service

[Local setup, two-window review and deployment limits](presence-design.md#local-review). The static package excludes the backend and its database.

## Host on your server

The site is static and can be served directly by Caddy, Nginx, or another static file server. Deploy it at the root of a domain or subdomain because the assets use paths like `/city/`.

On a Linux server with Caddy installed, prepare the static directory above and copy its contents to the web root.

```sh
sudo install -d -m 755 /srv/portfolio
sudo cp -R /tmp/portfolio-site/. /srv/portfolio/
```

Point your domain’s DNS at the server and allow inbound TCP ports 80 and 443. Add this site block to `/etc/caddy/Caddyfile`, replacing `portfolio.example.com` with your hostname. Caddy can then manage HTTPS for the domain. [Caddy installation](https://caddyserver.com/docs/install) · [Automatic HTTPS](https://caddyserver.com/docs/automatic-https)

```caddyfile
portfolio.example.com {
    root * /srv/portfolio
    file_server

    handle_errors 404 {
        rewrite * /404.html
        file_server
    }
}
```

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Open your domain over HTTPS and check both the city tour and `/aegis/`. To publish updates, copy the site files again from your updated checkout. If you use a new domain, update the URLs in the sitemap, robots file, and page metadata before publishing.

## Legacy City exhibit

Welcome opens on an automatic drone circuit through the city streets and districts. Scroll to join the About Me overlook. Continuing beyond Contact flies back to About Me. Adjust the drone speed, street height, height variation, turn rate, and look-ahead in `welcome.drone`.

The main route orbits About Me, Projects, Games in Progress, Writing, Records, and Contact. Select the district name to take the local path, scroll to the next district, or use the left timeline to scrub and jump to landmarks. Inside Projects, choose Cyberspace, Evil Duck, Aegis, WellCheck, or Ab Kya? from the carousel. Scroll up past the start or down past the end of a district to return to its overlook.

Use A/Left Arrow and D/Right Arrow to move between tour stops. W/Up Arrow enters a district or opens the current info card. S/Backspace goes back one level; Down Arrow also goes back outside the reader.

Click a wall page or press Enter at a reading stop to open selectable text and links. The camera pauses while the reader is open. Scroll or swipe past an edge of the reader to resume the tour in that direction. Escape or a click outside the reader closes it at the current stop.

### Opening animation

On the first visit in a tab, press a key or tap the letter field to start the terminal. Another scroll or keypress skips the boot. Reduced-motion mode opens directly on the city. Edit the greeting in [welcome.html](city/content/welcome.html).

The editable tour settings are in [city/config](city/config/). Each file documents its settings and units.

- [animation-config.js](city/config/animation-config.js) controls the startup terminal, panel reveal, animated lettering, reader, and Projects carousel.
- [color-config.js](city/config/color-config.js) controls the colors of the animated welcome and Projects lettering.
- [tour-config.js](city/config/tour-config.js) controls the camera, scroll pacing, routes, city geometry and traffic, rendering, and interface styling.

Entering Projects opens a 3D ring with curved cards. Drag, swipe, scroll or use A/Left Arrow and D/Right Arrow to rotate the ring. Select a card to fly to its wall. Scroll forward past the page to fly back to the carousel with that project selected. Edit the artwork and labels in [cards.html](city/project-carousel/cards.html) and keep images in [the carousel images folder](city/project-carousel/images/). Each button’s `data-project` matches its route ID.

### Tune the tour

Edit [city/config/tour-config.js](city/config/tour-config.js), then refresh. Automatic flights use Anime.js easing. `scroll.glideMs` sets their default duration, and `scroll.districtGlideLimitMs` caps entry and travel between stops inside a district (4 seconds by default). Inside a district, assist can finish the last short approach to an adjacent info page after scrolling settles. Tune its range with `scroll.assistArrivalFraction` and `scroll.assistArrivalDistance`. A fresh wheel or touch gesture interrupts automatic travel.

Generated routes use the city’s roof heights to place cruise waypoints. Flights use the fitted 3D path length to distribute movement across the scroll range. Legs between one street width and the city radius share the About Me → Projects scroll distance. Long flights between districts aim at the destination’s orbit center. Other long, gentle flights turn toward the direction of travel. Short and tight flights use the authored framing. In Projects, the return route retraces the arrival path. Recorded waypoints stay in the replay JSON files. Use `routePlan.wallOverrides` to adjust an imported wall’s width, height placement, or camera position.

| To change | Edit |
| --- | --- |
| Welcome heading and subtitle | [welcome.html](city/content/welcome.html) |
| District names, prompts and reader controls | [interface.html](city/content/interface.html) |
| Standalone pages | [Aegis project site](city/content/aegis-site.html) and [404 page](city/content/not-found.html). Keep each `data-copy` key and edit the content inside its element. |
| Wall text, images, and links | One HTML fragment per wall in [city/content](city/content/). Keep a heading for the tour label. Edit the markup, add inline styles or a local `<style>` block, then refresh. Both the wall and its interactive reader use this fragment. Shared defaults live in [page.css](city/content/page.css). |
| Recorded About Me camera path | [about.json](city/about.json) |
| District orbit centers, heights, and radii | `routePlan.districts` in [tour-config.js](city/config/tour-config.js) |
| District routes and wall IDs | [districts.json](city/routes/districts.json) |
| Order of stops, branches, and returns | `routePlan` in [tour-config.js](city/config/tour-config.js) |

### Sharing a stop and tuning rendering

Copy the address bar at a district or wall. For example, `/#district/contact` opens the Contact overlook and `/#project/cyberspace` opens the Cyberspace wall. Browser Back and Forward revisit stops. Shared links go straight to the stop once the city loads.

The city renders with fixed supersampling and GPU multisampling. Tune `view.ssaaScale`, `view.msaaSamples`, `view.sharpen`, and `view.maxRenderPixels` in `city/config/tour-config.js`. The final pass sharpens opaque city detail while preserving transparent wall cutouts.

### Check camera changes

Run the route checks with Node.js 22. They verify that branches meet at the same camera pose and that the wall pages fit the configured window at five viewport ratios.

```sh
node tests/tour-paths.mjs
```
