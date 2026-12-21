# Phase 15 · Optional visitors and constellation

Phase 16 is ready for local review. The browser loads the optional client from City controls → Visitors. Joining live lights and opening the constellation are separate choices. No production service is enabled.

## Local review

Use Node 22.24 or a compatible newer release. Node 22 reports an experimental SQLite warning. From the portfolio root, choose a fresh directory outside the checkout and run the following commands.

```sh
npm ci --prefix backend --ignore-scripts
npm test --prefix backend
review=$(mktemp -d)
bash scripts/check-site.sh "$review/site"
STAR_DB="$review/stars.sqlite" node backend/preview.js "$review/site"
```

Open [the preview](http://127.0.0.1:4192/) in two visible windows. Join both, fly away from Home in one and look back toward the gateway. The other participant appears as a mint light. Turn lights off in one window and check the count in the other. Open Constellation, place a star, then refresh the chart in the other window. The chart maps a patch of sky above the northern horizon. Restart with the same database to keep the stars.

With Chrome and Playwright installed, run `node tests/visitors-browser.mjs` in another terminal. Use disposable review data because the test adds one star. The preview serves only the supplied directory and enables writes. Keep the database outside that directory. Omitting STAR_DB in preview uses memory only.

## Production boundary

Run a single instance of `node backend/server.js` outside the web root under a dedicated unprivileged account. Set `PUBLIC_ORIGIN` to the exact HTTPS origin without a trailing slash and `STAR_DB` to a private persistent SQLite path. The service listens on 127.0.0.1 and defaults to port 4191. Writes are disabled unless `STAR_WRITES=1`. Restart to change the setting. Publishing the static package alone leaves the service unavailable.

Proxy only `/visitors/metro-v1` with WebSocket upgrade and `/visitors/stars` with GET and POST. Preserve Origin and Idempotency-Key. Disable caching and avoid logging request headers and payloads. Bump the socket path on both ends for incompatible maps. The service caps the room at 64 clients and accepts 128-byte messages. A cell is 64 world units. The constellation holds 256 permanent stars with a global budget of ten new stars per minute. Readers refresh on opening the chart, manual refresh, reconnect while open or a sequence gap on placement.

Before exposing writes, configure per-source throttling at the trusted proxy, review logs and privacy wording, and test backup and restore. A global budget alone allows one source to exhaust the constellation. Keep receipts out of long-lived backups by exporting just the stars table. Verify the actual public origin, WebSocket upgrade, timeout and restart behavior in staging. Roll back by disabling writes or removing the two proxy routes. Static travel remains independent.

## Visitor lights

- Keep the feature off until the visitor opts in. Load the client after the tour becomes usable. Use a same-origin socket so the static host can leave the endpoint disabled. A missing endpoint, an empty room or a network outage leaves the current city intact.
- Assign a random, short-lived connection ID on the server. Use one room per city version so incompatible maps never share coordinates. Send a coarse world cell at most twice a second while moving. Send a heartbeat every 10 seconds when stationary. Never send Scout text, URLs, camera orientation, account names or browsing history.
- Keep the latest position per connection in memory. Send a full snapshot on join, then changes with increasing sequence numbers. Reject stale sequence numbers and reset on a new snapshot. Draw other visitors as small instanced lights and suppress interpolation for reduced motion. A lone visitor sees no other lights.
- Remove the connection on close or after 30 seconds without a heartbeat. Discard the local list on disconnect, hide or opt-out. Stop reconnects when hidden, offline or opted out. While enabled retry with jitter and a delay increasing from one to 30 seconds. Refresh the snapshot on return. Do not replay old movements.

## Persistent stars

Use a separate opt-in action. Fetch a bounded list on opening the constellation. Each star is a server-selected point in a fixed region, stored as a unique slot and an insertion sequence. No public text or connection identifier belongs in this table. Keep the rest of the sky black.

1. Send one random request ID per deliberate star placement. Disable the button while the request is pending. Never queue offline writes.
2. In one transaction, reuse a recent matching receipt or allocate an available slot, persist the star and record a short-lived receipt. Enforce unique slot and request constraints. Return the committed sequence and slot. Retry the same ID only after an uncertain response. Expire receipts after 24 hours.
3. Draw after confirmation. Refresh on reconnect and on sequence gaps. A full constellation becomes read-only until the owner decides on expansion. A failed write leaves the previous stars visible.

## Operations and Phase 16 acceptance

Keep position traffic and persistent writes independent. Validate origin, frame size, permitted fields, finite coordinates and world bounds on the server. Bound connections, messages, visible lights, writes and response sizes. Use short-lived rate counters, expire them automatically and avoid logging payloads. Provide a write shutoff independent of reads. Review host logs, retention, capacity, backups and privacy wording before launch.

| Test | Expected outcome |
| --- | --- |
| No service, no WebGL or no consent | Existing public routes, project pages and contact remain usable. No background retries without consent. |
| Two clients, different tabs | Each sees only the other light. Movement updates without growing the instance count. |
| Close, kill, suspend, reconnect | Immediate removal on close, expiry within the heartbeat window otherwise. A new session replaces stale state. |
| Drop the response after commit, then retry | Both clients see one star. Restarting the service preserves it and clears all visitor lights. |
| Invalid frame, oversize input, saturated room or store | Reject or limit the operation. Existing visitors can keep flying. |
| Reduced motion, small phone, slow network | No required animation, no blocking startup. Compare frame history before enabling by default. |
