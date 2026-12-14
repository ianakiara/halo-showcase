/* Keep the original section/track controls working and show a single compact row. */
(() => {
  const links = document.querySelector('.halo-track-links');
  if (!links) return;
  const prelude = links.closest('#halo-study-prelude');
  let observer;
  function mount() {
    const header = prelude ? document.querySelector('#root header.masthead') : links.closest('header');
    if (!header) return false;
    // Classifier Studio also renders a standalone recipe and team footer.
    // Use its full instructions in place of the static no-script version.
    if (prelude) {
      const kit = document.querySelector('#root .cs-run#reproduce');
      const fallback = document.querySelector('[data-studio-kit]');
      if (kit && fallback) {
        kit.id = 'studio-kit';
        kit.querySelectorAll('details').forEach(detail => { detail.open = false; });
        fallback.replaceWith(kit);
      }
      const footer = document.querySelector('#root .cs-team')?.closest('footer');
      const end = document.getElementById('halo-foot-nav');
      if (footer && end) end.before(footer);
    }
    const row = header.querySelector('.top, .header-inner, .between') || header;
    const originalNav = [...row.querySelectorAll('nav')].find(n => n !== links);
    const oldControls = [...row.querySelectorAll('.browse, .entry, .mobile-view, #menu, .prooflink')];
    const finder = oldControls.find(a => a.hasAttribute('data-browse'));
    const brand = row.querySelector('.brand, .home-mark');
    if (brand) {
      const fg = getComputedStyle(brand).color;
      const rgb = fg.match(/[0-9.]+/g)?.slice(0,3).map(Number);
      header.style.setProperty('--halo-header-fg', fg);
      if (rgb?.length === 3 && rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722 > 150) header.setAttribute('data-halo-dark','');
    }
    const group = document.createElement('div');
    group.className = 'halo-toolbar';
    const menu = document.createElement('details');
    menu.className = 'halo-track-menu';
    menu.innerHTML = '<summary>Menu <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg></summary><div class="halo-panel"><div class="halo-mobile-reading"></div><div class="halo-local-links"></div></div>';
    const mobile = menu.querySelector('.halo-mobile-reading');
    const local = menu.querySelector('.halo-local-links');
    // Keep the track's own destinations, even when its original menu uses other labels.
    const seen = new Set([...links.querySelectorAll('a[href]')].map(a => a.href));
    // Both reference links stay on the header even when reading links move into Menu.
    const jumps = links.querySelector('.halo-jumps');
    jumps?.remove();
    const study = links.querySelector('.halo-study-links');
    if (study) local.before(study);
    // Move the existing collection link before copying the remaining shortcuts for mobile.
    const showcase = links.querySelector('a[href="../index.html#writeups"]');
    if (showcase) {
      showcase.textContent = 'Our team’s track showcase';
      showcase.classList.add('halo-team-showcase');
      local.after(showcase);
    }
    links.querySelectorAll('a:not([data-header-only])').forEach(a => mobile.append(a.cloneNode(true)));
    const candidates = [...(originalNav?.querySelectorAll('a[href]') || []), ...oldControls.filter(a => a.matches('a[href]'))];
    for (const source of candidates) {
      if (seen.has(source.href)) continue;
      if (jumps && ['#use', '#receipts'].includes(source.getAttribute('href'))) continue;
      seen.add(source.href);
      const a = document.createElement('a');
      a.href = source.getAttribute('href');
      a.textContent = source.textContent.trim();
      if (a.textContent) local.append(a);
    }
    if (finder) {
      // The slash shortcut still opens the track finder.
      const dialog = document.getElementById(finder.getAttribute('aria-controls') || 'finder');
      dialog?.addEventListener('close', () => menu.querySelector('summary').focus());
    }
    originalNav?.classList.add('halo-old-nav');
    oldControls.forEach(c => c.classList.add('halo-old-nav'));
    links.className = 'halo-quick-links';
    links.setAttribute('aria-label', 'Track links');
    row.classList.add('halo-one-row');
    header.classList.add('halo-track-enhanced');
    group.append(links, menu);
    if (jumps) row.append(jumps);
    row.append(group);
    prelude?.remove();
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    observer?.disconnect();
    // Anchored headings land below the sticky header, whatever its height (one row on desktop, two on phones).
    const setOffset = () => document.documentElement.style.setProperty('--halo-sticky-h', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    setOffset();
    if ('ResizeObserver' in window) new ResizeObserver(setOffset).observe(header);
    const raw = location.hash.slice(1);
    let id = raw;
    try { id = decodeURIComponent(raw); } catch { /* malformed escape: use the raw fragment */ }
    const target = raw && document.getElementById(id);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    return true;
  }
  if (!mount() && prelude) {
    observer = new MutationObserver(mount);
    const root = document.getElementById('root');
    if (root) observer.observe(root, { childList:true, subtree:true });
  }
})();
