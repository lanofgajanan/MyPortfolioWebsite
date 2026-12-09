# Gajanan Lohar’s portfolio

Explore my projects, records, and contact details on a scroll-driven tour of Legacy City, built with Three.js and the [Cyberspace city generator](https://github.com/lanofgajanan/Cyberspace).

The main route orbits About Me, Projects, Games in Progress, Writing, Records, and Contact. Select the district name to take the local path, or scroll to the next district. Inside Projects the camera visits Cyberspace, Evil Duck, Aegis, WellCheck, and Ab Kya? in sequence. Scroll up past the start or down past the end of a district to return to its overlook.

Click a wall page or press Enter at a reading stop to open selectable text and links. The camera pauses while the reader is open. Scroll or swipe past an edge of the reader to resume the tour in that direction. Escape or a click outside the reader closes it at the current stop.

## Run locally

Clone the city tour branch and start its Python 3 preview server.

```sh
git clone --branch Update-and-under-devlopment https://github.com/lanofgajanan/MyPortfolioWebsite.git
cd MyPortfolioWebsite
python3 scripts/preview.py
```

Open the URL printed in the terminal and keep the server running while you explore. By default, the operating system assigns a free port. On Windows, you can run `py -3 scripts/preview.py`.

The preview honors the `PORT` environment variable when present. Pass `--port 4179` to choose a fixed port or `--port 0` to request a free one explicitly. The server binds to loopback by default. For a temporary preview on another device, pass `--host 0.0.0.0` and open the machine’s LAN IP and printed port from that device.

The preview generates asset URLs from file contents, so a normal refresh picks up edits. The optional [systemd user service](scripts/portfolio-preview.service) uses a fixed port so its bookmark stays at [localhost:4179](http://localhost:4179/).

## Host on your server

The site is static and can be served directly by Caddy, Nginx, or another static file server. Deploy it at the root of a domain or subdomain because the assets use paths like `/city/`.

On a Linux server with Caddy installed, run these commands from the portfolio checkout to publish the site files.

```sh
sudo install -d -m 755 /srv/portfolio
sudo cp -R index.html 404.html robots.txt sitemap.xml city aegis /srv/portfolio/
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

## Opening animation

The terminal boot plays once per browser tab. Scroll, touch the screen, or press a key to skip ahead. Reduced-motion mode opens directly on the city. Edit the welcome message in [welcome.html](city/content/welcome.html) and adjust the terminal command, typing speed, loading pause, panel timing, and text timings in the `motion` section of [tour-config.js](city/tour-config.js).

The welcome outline and district lettering adapt the [React Bits StrokeText](https://reactbits.dev/text-animations/stroke-text) and [DecryptedText](https://reactbits.dev/text-animations/decrypted-text) effects to the tour’s HTML. The opening and reader transitions use a local [Anime.js](https://animejs.com/) bundle.

## Tune the tour

Edit [city/tour-config.js](city/tour-config.js), then refresh. Flights from one street width through the city radius use the About Me → Projects scroll distance and assisted duration. Distance is measured along the authored 3D waypoints between stops. Outside this range, district entry takes 10.5 seconds by default. Outside the shared range, Projects uses a 15-second entry and distance-based assisted flights between pages. Tune those overrides in the Projects district’s `pacing` settings. Forward scrolling speeds up the approach, and scrolling back takes manual control. Adjust `scroll.entryGlideMs` for the entry duration and `scroll.entryMaxSpeed` for the extra playback speed. Increase `scroll.glideMs` to slow the assisted flight between pages. Increase `scroll.travelDistance` to require more manual scrolling for the same flight. The config also controls reading pauses, the welcome orbit, camera framing, traffic, city layout, scene colors and fog, and reader styles. Use `routePlan.wallOverrides` to adjust an imported wall’s width, height placement, or camera position. Recorded waypoints stay in the replay JSON files.

| To change | Edit |
| --- | --- |
| Welcome heading and subtitle | [welcome.html](city/content/welcome.html) |
| District names, prompts and reader controls | [interface.html](city/content/interface.html) |
| Standalone pages | [Aegis project site](city/content/aegis-site.html) and [404 page](city/content/not-found.html). Keep each `data-copy` key and edit the content inside its element. |
| Wall text, images, and links | One HTML fragment per wall in [city/content](city/content/). Keep a heading for the tour label. Edit the markup, add inline styles or a local `<style>` block, then refresh. Both the wall and its interactive reader use this fragment. Shared defaults live in [page.css](city/content/page.css). |
| Recorded About Me camera path | [about.json](city/about.json) |
| District orbit centers, heights, and radii | `routePlan.districts` in [tour-config.js](city/tour-config.js) |
| District routes and wall IDs | [districts.json](city/routes/districts.json) |
| Order of stops, branches, and returns | `routePlan` in [tour-config.js](city/tour-config.js) |

## Check camera changes

Run the route checks with Node.js 22. They verify that branches meet at the same camera pose and that the wall pages fit the configured window at five viewport ratios.

```sh
node tests/tour-paths.mjs
```
