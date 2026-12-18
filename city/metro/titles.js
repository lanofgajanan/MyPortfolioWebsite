export function measuredTitle(title) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let run, marker;
  function animate() {
    if (reduced.matches || !title.getClientRects().length) return;
    run?.abort();
    marker?.remove();
    run = new AbortController();
    const { signal } = run;
    const range = new Range(),
      chars = [];
    for (const node of title.childNodes)
      if (node.nodeType === 3) {
        for (let i = 0; i < node.length; i++)
          if (node.data[i] !== " ") {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            chars.push(range.getBoundingClientRect());
          }
      }
    marker = document.createElement("i");
    marker.className = "measurement";
    marker.ariaHidden = true;
    document.body.append(marker);
    chars.forEach(({ left, top, width, height }, i) =>
      setTimeout(() => {
        if (signal.aborted) return;
        Object.assign(marker.style, {
          left: left + "px",
          top: top + 0.1 * height + "px",
          width: width + "px",
          height: height * 0.8 + "px",
        });
        marker.textContent = Math.round(width) + " × " + Math.round(height);
      }, i * 82),
    );
    setTimeout(
      () => {
        if (!signal.aborted) marker.remove();
      },
      chars.length * 82 + 85,
    );
  }
  title.addEventListener("pointerenter", animate);
  title.addEventListener("focus", animate);
  return animate;
}
