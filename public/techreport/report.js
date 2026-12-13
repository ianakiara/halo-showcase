(() => {
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  for (const group of all('[data-switch]')) {
    const panels = all('[data-panel]').filter(el => el.dataset.panel === group.dataset.switch);
    group.addEventListener('click', event => {
      const target = event.target.closest('button');
      if (!target) return;
      for (const choice of group.querySelectorAll('button')) {
        choice.setAttribute('aria-pressed', String(choice === target));
      }
      for (const panel of panels) panel.hidden = panel.dataset.for !== target.dataset.value;
    });
    group.hidden = false;
  }
  // Closed disclosure panels need opening when another page links to a specific CPU row.
  function revealRun() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.classList.contains('cpu-run')) return;
    const group = target.closest('details.replay');
    if (group) group.open = true;
    target.open = true;
    target.scrollIntoView();
  }
  revealRun();
  window.addEventListener('hashchange', revealRun);
  for (const button of all('[data-copy]')) {
    const code = button.closest('.command').querySelector('code');
    button.hidden = false;
    button.setAttribute('aria-live', 'polite');
    let reset;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = 'Copied';
      } catch {
        // Keep commands usable in file previews or if clipboard access is disabled.
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = 'Selected';
      }
      clearTimeout(reset);
      reset = setTimeout(() => { button.textContent = 'Copy'; }, 1800);
    });
  }
  const print = document.querySelector('.print');
  print.addEventListener('click', () => window.print());
  print.hidden = false;
  let closed;
  window.addEventListener('beforeprint', () => {
    closed ??= all('details.method:not([open])');
    for (const detail of closed) detail.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const detail of closed ?? []) detail.open = false;
    closed = undefined;
  });
  const links = all('aside a[href^="#"]');
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let active;
  function highlight() {
    let index = 0;
    for (const [i, item] of sections.entries()) {
      if (item.getBoundingClientRect().top <= 85) index = i;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
      index = sections.length - 1;
    }
    if (active === links[index]) return;
    if (active) active.removeAttribute('aria-current');
    active = links[index];
    active.setAttribute('aria-current', 'location');
  }
  highlight();
  window.addEventListener('scroll', highlight, {passive:true});
  window.addEventListener('resize', highlight);
})();
