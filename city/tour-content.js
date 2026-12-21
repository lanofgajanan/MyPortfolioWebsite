async function loadFragment(name) {
  const url = new URL('./content/' + name + '.html', import.meta.url);
  const response = await fetch(url, {cache: 'no-cache'});
  if (!response.ok) throw Error('Cannot load ' + url.pathname);
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  for (const node of template.content.querySelectorAll('[src],[href]')) {
    for (const attr of ['src','href']) {
      const value = node.getAttribute(attr);
      // Shared article links address Megacity, even when read in Legacy City.
      if (attr === 'href' && /^#(about-me|records|project|exhibition)(\/|$)/.test(value))
        node.setAttribute(attr, '/' + value);
      else if (value && !value.startsWith('#')) node.setAttribute(attr, new URL(value,url).href);
    }
  }
  return template.content;
}

function labels(fragment) {
  return [...fragment.querySelectorAll('[data-copy]')].map(el => [el.dataset.copy, el]);
}

export async function loadTourContent(districts) {
  const ids = [...new Set(districts.flatMap(district => district.pages))];
  const [welcome, ui, pages] = await Promise.all([
    loadFragment('welcome'), loadFragment('interface'),
    Promise.all(ids.map(async id => {
      const fragment = await loadFragment(id);
      const title = fragment.querySelector('h1,h2,h3')?.textContent.trim();
      if (!title) throw Error('Missing heading in ' + id + '.html');
      return [id, {title, fragment}];
    }))
  ]);
  const copy = Object.fromEntries(labels(ui).map(([key, el]) => [key, el.textContent]));
  return {welcome, copy, cards: Object.fromEntries(pages)};
}

export async function applyPageLabels(name) {
  const values = new Map(labels(await loadFragment(name)));
  for (const el of document.querySelectorAll('[data-copy]')) {
    const value = values.get(el.dataset.copy);
    if (value) el.replaceChildren(...value.cloneNode(true).childNodes);
  }
}
