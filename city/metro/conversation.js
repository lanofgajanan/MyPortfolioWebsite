import { answer } from "./scout.js";

export function conversation({ context, address, titleFor, push, canFly, fly }) {
  const dialog = document.getElementById("scout");
  const log = dialog.querySelector("#conversation");
  const suggestions = dialog.querySelector("#suggestions");
  const form = dialog.querySelector("form");
  const field = form.querySelector("input");
  const voice = dialog.querySelector("#voice");
  const speech = window.speechSynthesis;
  let enabled = false, speaking, previous, latest, locationKey;

  function stop() {
    if (speaking) speech.cancel();
    speaking = null;
    dialog.classList.remove("speaking");
  }
  function say(text) {
    stop();
    if (!enabled) return;
    const line = new SpeechSynthesisUtterance(text);
    speaking = line;
    line.lang = "en-US";
    line.onstart = () => {
      if (speaking === line) dialog.classList.add("speaking");
    };
    line.onend = line.onerror = (event) => {
      if (speaking !== line) return;
      speaking = null;
      dialog.classList.remove("speaking");
      if (event.type === "error") {
        enabled = false;
        voice.disabled = true;
        voice.textContent = "Voice unavailable";
        voice.setAttribute("aria-pressed", "false");
      }
    };
    speech.speak(line);
  }
  voice.hidden = !speech || !window.SpeechSynthesisUtterance;
  voice.onclick = () => {
    enabled = !enabled;
    voice.textContent = enabled ? "Voice on" : "Voice off";
    voice.setAttribute("aria-pressed", String(enabled));
    say(latest);
  };
  dialog.onclose = stop;
  dialog.querySelector("#end-chat").onclick = () => dialog.close();
  function message(text, user = false) {
    const row = document.createElement("p");
    row.className = user ? "question" : "reply";
    row.textContent = text;
    log.append(row);
    while (log.children.length > 30) log.firstChild.remove();
  }
  function option(label, action) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = action;
    suggestions.append(button);
  }
  function reply({ text, id, detail }) {
    previous = id;
    latest = text;
    message(text);
    suggestions.replaceChildren();
    const visit = (label, action) => option(label + " ↗", () => {
      dialog.close();
      action();
    });
    if (id === "fly" || id === "ride") {
      if (canFly()) visit(id === "fly" ? "Fly" : "Monorail", id === "fly" ? fly : () => push("#ride/passenger"));
    } else if (id === "lab" && canFly()) {
      visit("Enter lab", () => push("#project/cyberspace/lab"));
    } else if (id && !["projects", "lab"].includes(id)) {
      visit(titleFor(id), () => push(address(id)));
    } else visit("Projects", () => push("#exhibition"));
    const prompts = id === "cyberspace" ? ["Tell me more", "Research facility"] :
      id === "projects" ? ["Cyberspace", "Evil Duck", "WellCheck"] :
      id ? ["Tell me more", "Projects"] : ["Where am I?", "Who is Gajanan?", "Contact"];
    for (const prompt of prompts) {
      if (detail && prompt === "Tell me more") continue;
      option(prompt, () => ask(prompt));
    }
    log.scrollTop = log.scrollHeight;
    say(text);
  }
  function ask(question) {
    if (!question) return;
    message(question, true);
    reply(answer(question, context(), previous));
    field.focus();
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    ask(field.value.trim());
    field.value = "";
  };
  return () => {
    dialog.showModal();
    const key = location.hash + ":" + context().index;
    if (locationKey !== key) {
      locationKey = key;
      log.replaceChildren();
      field.value = "";
      reply(location.hash && location.hash !== "#welcome" ? answer("Where am I?", context()) :
        { text: "Hi, I’m Scout. I fly with you through Megacity. Want to see what Gajanan built, or hear how he got started?" });
    }
    log.scrollTop = log.scrollHeight;
  };
}
