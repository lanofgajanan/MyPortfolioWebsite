# Gajanan Lohar’s portfolio

Explore my projects, records, and contact details on a scroll-driven tour of Legacy City, built with Three.js and the [Cyberspace city generator](https://github.com/lanofgajanan/Cyberspace).

The tour opens with an orbit over downtown. Scroll to fly into About Me, then follow the main route through Projects, Records, and Contact. At a district entrance, press Enter or click its button to explore, or keep scrolling to pass it. Projects contains nested tours for Cyberspace, EvilDuck, and Aegis. Finishing a branch returns you to its entrance.

Click a wall page or use its **Read** button to open selectable text and links. The camera pauses while the card is open. Choose **Back to tour**, press Escape, or click the background to resume.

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

Edit [city/tour-config.js](city/tour-config.js), then refresh. Increase `scroll.glideMs` to slow the assisted flight between pages. Increase `scroll.travelDistance` to require more manual scrolling for the same flight. The config also controls reading pauses, the welcome orbit, camera framing, traffic, city layout, scene colors and fog, control labels, and reader styles. Use `routePlan.wallOverrides` to adjust an imported wall’s width, height placement, or camera position. Recorded waypoints stay in the replay JSON files.

| To change | Edit |
| --- | --- |
| Wall text, images, and links | `cards` in [tour-config.js](city/tour-config.js) |
| Recorded About Me camera path | [about.json](city/about.json) |
| Overhead waypoints | [overhead.json](city/routes/overhead.json) |
| District routes and wall IDs | [districts.json](city/routes/districts.json) |
| Order of stops, branches, and returns | `routePlan` in [tour-config.js](city/tour-config.js) |

## Check camera changes

Run the route checks with Node.js 22. They verify that branches meet at the same camera pose and that the wall pages fit the configured window at five viewport ratios.

```sh
node tests/tour-paths.mjs
```
