import { rides, stops } from "./routes.js";

// Each topic pairs example vocabulary with two short answers and a tour destination.
// Keep the facts in sync with city/content. Only authored destinations can be opened.
const topics = {
  about: ["Gajanan Lohar creator author developer background bio origins experience portfolio owner scratch unity started",
    "Gajanan Lohar builds software and electronics. He made his first game in Scratch at twelve, then moved to Unity and ran Minecraft servers.",
    "Keeping those servers online led him to networking. Ask me about the old laptop he turned into a homelab."],
  education: ["education school college university studies study degree scaler iit madras data science studying student",
    "Gajanan studies computer science and AI at Scaler School of Technology in Bengaluru.",
    "He’s also pursuing a BS in Data Science and Applications from IIT Madras."],
  build: ["skills stack technologies programming languages work working now cybersecurity interests electronics",
    "Gajanan works across software, electronics and cybersecurity. His workbench includes several ESP32 projects.",
    "For a sample of his stack, look at Three.js in Cyberspace and React Native with Firestore in WellCheck."],
  homelab: ["homelab home server servers minecraft hosting docker ubuntu laptop wireguard networking",
    "Gajanan turned an old HP Pavilion into a server. It ran Minecraft, personal cloud storage and a streaming site for friends and family.",
    "He used Ubuntu and CasaOS to manage Docker containers, then set up WireGuard so his devices could use his ad-blocking DNS server."],
  projects: ["projects project recommend best favorite favourite start first explore visit see suggest exhibition highlights",
    "I’d start with Cyberspace. You’re already inside its engine. For hardware, try Evil Duck. For a hackathon build, try WellCheck.",
    "There’s also Aegis, a home server concept, and Ab Kya?, a game in design. The exhibition connects all five."],
  cyberspace: ["cyberspace megacity city procedural generation generated engine threejs three webgl built made rendered graphics",
    "You’re flying through Cyberspace, a procedural wireframe city built with Three.js. The same engine powers this portfolio.",
    "My favorite stop is the research facility. You can rebuild the city on a scale model and separate its layers."],
  lab: ["research facility lab rebuild table layers model simulation",
    "The research facility has a working model of the city. Try Rebuild city, then watch the blocks take shape.",
    "Use Separate to pull the layers apart. Wire lets you see through the geometry."],
  evilduck: ["evilduck evil duck esp32 hardware firmware dashboard rgb",
    "Evil Duck is Gajanan’s fork of CiferTech’s EvilDuck S3. He redesigned the web dashboard and added configurable RGB status lights.",
    "He also added automatic thermal throttling with warnings on the dashboard."],
  aegis: ["aegis aegisos private dns linux mini pc",
    "Aegis grew out of Gajanan’s homelab. It’s a concept for a mini PC that puts personal cloud storage and private DNS in one box.",
    "The pitch includes ad blocking and remote access through a custom Linux distribution."],
  wellcheck: ["wellcheck hackathon app healthcare caregiver react native firebase backend",
    "WellCheck is a 12-hour hackathon prototype. It helps families check in on older adults with daily prompts and medication reminders.",
    "Gajanan handled backend and architecture on a team of three. They used Firestore, Expo and React Native."],
  "ab-kya": ["abkya ab kya game games story friends fps",
    "Ab Kya? is a game in design about teenage friends in modern India. Choices catch up with them much later.",
    "The story changes viewpoints between friends. Even the colors shift as their relationships change."],
  github: ["github repos repository repositories code source contributions",
    "Each tower in the GitHub district represents a public repository. Pick one to see the project up close.",
    "The directory lists the same projects. The arrow links take you to GitHub."],
  email: ["contact hire hiring freelance email mail reach available availability enquiries inquiries connect",
    "Gajanan is open to freelance web development. You can reach him at lanofgajanan@gmail.com.",
    "Tell him what you’d like to build. I can take you to Contact so you can copy the address."],
  credential: ["records credentials certificate certificates certification adk agent ai",
    "Gajanan earned a Google Gen AI Academy certificate. He built an agent that retrieves information to answer questions.",
    "He used Google ADK and deployed the agent on Cloud Run."],
  writing: ["writing articles blog notes experiments labnotes",
    "Lab Notes is where Gajanan writes about electronics and experiments.",
    "You’ll also find occasional creative writing there."],
  fly: ["fly flight flying move controls wasd pilot navigate",
    "Choose Fly and drag to look around. Use WASD to move, or the on-screen arrows on a phone.",
    "Q and E change altitude. Hold Shift to boost, or choose Tour to return."],
  ride: ["ride rides train monorail passenger transit",
    "I like Line 01. The monorail gives you a moving view of the city without having to steer.",
    "For a lower viewpoint, try River ferry from the Rides menu."],
};

// Multinomial naive Bayes with equal priors and additive smoothing.
// Ignore unknown words and abstain when the best two topics are tied.
const words = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/[a-z0-9]+/g) || [];
const vocabulary = new Set();
const model = Object.entries(topics).map(([id, [examples]]) => {
  const tokens = words(examples);
  const counts = new Map();
  for (const token of tokens) {
    vocabulary.add(token);
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  return { id, counts, size: tokens.length };
});
function classify(question) {
  // Names and generic verbs give context only when no stronger hint is present.
  const known = words(question.replace(/well check/g, "wellcheck").replace(/lab notes/g, "labnotes")).filter((word) => vocabulary.has(word));
  const project = known.find((w) => ["cyberspace", "aegis", "wellcheck", "evilduck", "abkya"].includes(w));
  if (project && !known.includes("facility")) return project === "abkya" ? "ab-kya" : project;
  const named = known.filter((w) => !/^(gajanan|lohar|portfolio|made|built|work|now)$/.test(w));
  const specific = named.filter((w) => !/^(project|projects|see|visit|first|start)$/.test(w));
  const tokens = specific.length ? specific : named.length ? named : known;
  const scores = model.map(({ id, counts, size }) => ({
    id,
    score: tokens.reduce((sum, token) =>
      sum + Math.log(((counts.get(token) || 0) + 0.1) / (size + vocabulary.size * 0.1)), 0),
  })).sort((a, b) => b.score - a.score);
  return scores[0].score - scores[1].score > 0.5 ? scores[0].id : null;
}

export function answer(question, route, previous) {
  const q = words(question).join(" ");
  const stop = stops[route.index];
  const here = route.mode === "fly" ? "fly" : route.ride ? "ride" : route.research ? "lab" :
    route.project || route.page || (route.exhibition ? "projects" : stop.pages?.[0] || stop.id);
  if (/^(where am i|what is here|what s here|where are we|what is this place)$/.test(q)) {
    if (route.mode === "fly") return { id: "fly", text: "You’re in free flight. Drag to look around or ask me to find a project." };
    if (route.mode === "satellite") return { text: "You’re looking down at Megacity. Pick a district on the map to fly there." };
    const ride = rides.find(([id]) => id === route.ride);
    if (ride) return { text: "You’re on " + ride[1] + ". " + ride[2] + "." };
    if (route.repo) return { id: "github", text: "You’re at the " + route.repo + " tower in the GitHub district." };
    if (!topics[here]) return { text: "You’re at " + stop.title + ", " + stop.place + ". I can show you the projects." };
    const place = route.research ? "the Cyberspace research facility" :
      route.exhibition ? "the project exhibition" :
      route.project || route.page ? (route.title || here) + ", floor " + (route.floor + 1) :
      stop.title + " in " + stop.place;
    return { id: here, text: "You’re at " + place + ". " + topics[here][1] };
  }
  if (/\b(resume|cv)\b/.test(q))
    return { id: "email", text: "Open Contact to read Gajanan’s résumé or download the PDF." };
  if (/^(hi|hello|hey|help|scout|who are you|what can you do|how are you)( scout)?$/.test(q))
    return { text: "I’m Scout, your city guide. Ask me about Gajanan, pick a project or ask how to fly." };
  if (/^(thanks|thank you|bye)$/.test(q)) return { text: "Anytime. I’ll be just off your wing." };
  const follow = /^(please )?(tell me more|more|go on|what else|how does it work|what about it|continue|more details)( please)?$/.test(q);
  const id = follow ? previous || here : classify(q);
  if (!topics[id]) return { text: "I don’t know that one. Try a project name, “How do I fly?” or “Who is Gajanan?”" };
  return { id, detail: follow, text: topics[id][follow ? 2 : 1] };
}
