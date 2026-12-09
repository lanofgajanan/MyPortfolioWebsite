# Gajanan Lohar’s portfolio

Explore my projects, records, and contact details on a scroll-driven tour of Legacy City, built with Three.js and the [Cyberspace city generator](https://github.com/lanofgajanan/Cyberspace).

The main route orbits About Me, Projects, Games in Progress, Writing, Records, and Contact. Select the district name to take the local path, or scroll to the next district. Inside Projects the camera visits Cyberspace, Evil Duck, Aegis, WellCheck, and Ab Kya? in sequence. Scroll up past the start or down past the end of a district to return to its overlook.

Click a wall page or press Enter at a reading stop to open selectable text and links. The camera pauses while the reader is open. Scroll or swipe past an edge of the reader to resume the tour in that direction. Escape or a click outside the reader closes it at the current stop.

## Run locally

Clone the city tour branch, start its Python 3 preview server, and open [localhost:4179](http://localhost:4179/).

```sh
git clone --branch Update-and-under-devlopment https://github.com/lanofgajanan/MyPortfolioWebsite.git
cd MyPortfolioWebsite
python3 scripts/preview.py
```

Keep the terminal open while exploring. On Windows, you can run `py -3 scripts/preview.py`.

If port 4179 is already in use, check whether the portfolio is open at [localhost:4179](http://localhost:4179/). For a separate preview, run `python3 scripts/preview.py --port 0` and open the URL printed in the terminal. Port 0 lets the operating system pick a free port.

The preview generates asset URLs from file contents, so a normal refresh picks up edits. On the development machine, the portfolio-preview user service already serves this address. Its [unit file](scripts/portfolio-preview.service) specifies the checkout path.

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
