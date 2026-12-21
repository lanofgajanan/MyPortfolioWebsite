import assert from "node:assert/strict";
import { answer } from "../city/metro/scout.js";
import { decode, link, projects, stops } from "../city/metro/routes.js";

const home = decode("#welcome");
for (const [q, id] of [
  ["Who is Gajanan Lohar?", "about"],
  ["What projects has Gajanan made?", "projects"],
  ["Where does Gajanan study?", "education"],
  ["How can I contact Gajanan?", "email"],
  ["How was this city built?", "cyberspace"],
  ["Tell me about the Evil Duck project", "evilduck"],
  ["How can I fly?", "fly"],
  ["What is the weather?", undefined],
  ["<script>alert(1)</script>", undefined],
  ...projects.map((name) => [name, name]),
]) assert.equal(answer(q, home).id, id, q);
for (const [i] of stops.entries()) assert.ok(answer("Where am I?", decode(link(i))).text);
assert.match(answer("where am i", decode("#ride/ferry")).text, /River ferry/);
assert.equal(answer("where am i", decode("#project/cyberspace/lab")).id, "lab");
assert.match(answer("Tell me more", home, "wellcheck").text, /Firestore/);
assert.match(answer("Tell me more", decode("#project/aegis")).text, /Linux/);
assert.match(answer("Where am I?", { ...home, mode: "fly" }).text, /free flight/);
assert.match(answer("Where am I?", decode("#project/cyberspace/3")).text, /floor 3/);
assert.match(answer("Where is his résumé?", home).text, /PDF/);
assert.equal(answer("Show me lab notes", home).id, "writing");
console.log("Verified Scout topics, follow-ups, district context and unknown questions.");
