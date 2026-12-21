# Phase 15 · Optional visitors and constellation

Design for review. The current static site makes no presence requests. Phase 16 would require a service, storage and a privacy review before enabling either feature.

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
