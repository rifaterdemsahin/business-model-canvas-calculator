// The shared top menu. Edit the lists here and every page updates.
(() => {
  const script = document.currentScript;
  const root = new URL('../', script.src);
  const blocks = [
    ['customer-segments', '👥 Customer segments'],
    ['value-propositions', '💎 Value propositions'],
    ['channels', '📣 Channels'],
    ['customer-relationships', '❤️ Customer relationships'],
    ['revenue-streams', '💰 Revenue streams'],
    ['key-resources', '🧰 Key resources'],
    ['key-activities', '⚡ Key activities'],
    ['key-partners', '🤝 Key partners'],
    ['cost-structure', '💸 Cost structure'],
  ];
  const numbers = [
    ['session-split', '🧮 How a session splits'],
    ['break-even', '📈 Break-even'],
    ['profit-goal', '🎯 Reaching a profit goal'],
    ['okrs', '🏁 OKRs'],
  ];
  // Compare without index.html or .html, so either URL style marks the current page.
  const clean = u => new URL(u, location.href).pathname.replace(/(index)?\.html$/, '');
  const here = clean(location.href);
  // Keep “Review” current on the hub and on versioned review pages.
  const isCurrent = (path, current) => path === current || (path.endsWith('/review') && /\/review-v\d+$/.test(current));
  const link = (path, label) => {
    const url = new URL(path, root).href;
    return `<a href="${url}"${isCurrent(clean(url), here) ? ' aria-current="page"' : ''}>${label}</a>`;
  };
  const group = (label, items) => {
    const links = items.map(([slug, text]) => link(`concepts/${slug}.html`, text)).join('');
    return `<details${links.includes('aria-current') ? ' class="here"' : ''}><summary>${label}</summary><div>${links}</div></details>`;
  };

  const nav = document.createElement('nav');
  nav.id = 'menu';
  nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = link('index.html', 'Home') + link('calculator.html', 'Calculator') + link('review.html', 'Review') +
    group('The canvas', blocks) + group('The numbers', numbers);
  script.before(nav);

  const menus = [...nav.querySelectorAll('details')];
  for (const m of menus) m.addEventListener('toggle', () => {
    if (m.open) for (const other of menus) if (other !== m) other.open = false;
  });
  document.addEventListener('click', e => {
    for (const m of menus) if (!m.contains(e.target)) m.open = false;
  });
  document.addEventListener('keydown', e => {
    const open = e.key === 'Escape' && menus.find(m => m.open);
    if (open) { open.open = false; open.querySelector('summary').focus(); }
  });
})();
