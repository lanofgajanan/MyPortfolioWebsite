# Cyberspace city map and path authoring

The first milestone is a repeatable editor test. Open Legacy City, find the walls visible from About Me waypoints 7 and 9, and generate a second, scroll-previewable route that frames those same walls. Compare it with the original recording before adopting it on the homepage.

## 1. Give places permanent addresses

Cyberspace currently renders buildings as boxes in an instanced mesh. A tower can have a base, an upper floor and an antenna. The generator knows when it creates one building, so register its identity there and associate its renderable pieces with it. Expose usable exterior faces for selection.

- Namespace each building under its city and layout. Give authored buildings persistent keys and generated buildings deterministic keys derived from a stable lot and building slot. Keep display names and district membership editable independently.
- Give each wall an ID containing the full building ID, the structural piece and its local face. An illustrative ID is `legacy/1337/buildings/lot-a/tower/walls/base/front`. Record the wall center, outward direction, up direction and usable dimensions in world units. Store each building’s name, footprint, height and orientation.
- Define the same registration interface in the new-city template. Test with Legacy and a small second layout. Rendering order must be free to change. If a generator revision moves or removes an addressed wall, show the affected references for review. Assigning one building’s content to another silently would break the tour.

## 2. Make the map useful while recording

Add an overhead map inside the Cyberspace editor alongside the replay controls. Select a footprint to highlight its building in 3D. Pick a face to highlight that wall and inspect its name, ID and coordinates. Support lookup by ID or name and tie a selected wall to a numbered waypoint. A creator can check the view from that waypoint before saving.

A district is a named group of nearby buildings. Store membership separately from building identity. Allow districts to contain named child groups for Projects. Record each district’s entry on the shared overhead route. Export and re-import a versioned map with names, groups, entry points and stop-to-wall references. Keep existing version 1 replay JSON readable, with its poses and durations intact.

## 3. Generate a route from wall IDs

Take an ordered list of walls plus optional entry and exit poses. Use the selected face’s dimensions and direction to propose camera positions that frame the content. Check visibility against nearby geometry. Use the city footprint map to find travel space, add intermediate poses where needed, and sample the interpolated camera path for clearance. Surface any segment that cannot be framed or traversed so the author can adjust it.

Use the existing replay interpolation and JSON format. Keep reading pauses and scroll pacing editable independently of the wall address. Save a generated preview separately so it can be compared with the hand-recorded route. The author can request changes to one approach or stop and preview the result before exporting.

## 4. Verify the About Me example

- Import the existing nine-waypoint recording into Legacy City. Resolve waypoints 7 and 9 against the approved homepage views and save each selected wall ID.
- Reload the editor and round-trip the export. Verify that both IDs highlight the same walls. Rename a building, change its district and insert an unrelated building. Repeat the check. Verify that a missing wall and a mismatched layout are reported.
- Generate and scroll through the preview route in both directions. Capture browser screenshots at both walls on desktop and portrait screens. Check legibility, obstructions, clearance between stops and pacing through waypoint 8 against the current tour.
- Once accepted, use the exported map in the portfolio to place content by wall ID. The original replay remains available as the reference for camera behavior.

## Later portfolio template work

About Me opens on load. Its exit climbs to the shared overhead route using the transition recording the author will supply. Visitors scroll past a district or choose to enter it. Scrolling inside follows its branch through the buildings. Finishing returns the camera to the saved entry position, orientation and progress on the overhead route, where forward scrolling continues toward the next district.

Buildings can carry text and images. Clicking a text window brings it forward as selectable HTML with working links. Hold the camera and tour progress until Back or a background click closes it. Resume from the same pose on the next scroll. Implement and test the template before adding EvilDuck content or deciding the remaining Projects stops.
