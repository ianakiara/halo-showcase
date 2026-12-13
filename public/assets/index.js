'use strict';

// Some hosts serve this catalog for missing files, leaving its relative links
// anchored to the missing file's directory. Recover known study URLs on reload.
{
  const home = new URL('../', document.currentScript.src);
  const path = location.pathname;
  if (home.origin === location.origin && location.protocol !== 'file:' &&
      path !== home.pathname && path !== home.pathname + 'index.html') {
    const study = many('#finder a[data-track]')
      .map(link => link.getAttribute('href'))
      .find(href => path.endsWith('/' + href));
    const target = new URL(study || '', home);
    target.search = location.search;
    target.hash = location.hash;
    if (study && target.pathname !== path) {
      location.replace(target);
    } else {
      // Don't reload a missing study if it also falls back to the catalog.
      history.replaceState(history.state, '', home.pathname + location.search + location.hash);
    }
  }
}

// Keep the collection (and the user's place in it) on a trip to a study and back.
const filters = $('.index-nav .choices');
const categories = many('button', filters);
function remember(changes) {
  history.replaceState({...history.state, ...changes}, '');
}
function showCategory(selected) {
  for (const button of categories) {
    button.setAttribute('aria-pressed', String(button === selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden =
      Boolean(selected && button !== selected);
  }
  remember({category: selected?.dataset.value || '', study: null});
}
for (const button of categories) {
  button.addEventListener('click', () => {
    showCategory(button.getAttribute('aria-pressed') === 'true' ? null : button);
  });
}
filters.hidden = false;
function restoreCollection() {
  const saved = history.state;
  const selected = categories.find(button => button.dataset.value === saved?.category);
  if (selected) showCategory(selected);
  if (saved?.study) {
    const item = document.getElementById(saved.study);
    if (item && !item.closest('[hidden]')) item.querySelector('h3 a')?.focus({preventScroll:true});
    if (item?.matches('.cpu-row')) item.focus({preventScroll:true});
    remember({study: saved.study});
  }
}
restoreCollection();
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreCollection();
});
$('#writeups').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || link.pathname === location.pathname || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const study = link.closest('.study, .cpu-row');
  if (study?.id) remember({study:study.id});
});

// Resolve same-page navigation before the browser tries to scroll to a hidden section.
function revealStudy(hash) {
  const target = document.getElementById(hash.slice(1));
  if (hash === '#writeups' || target?.closest('.track-group[hidden]')) showCategory(null);
}
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  const needsScroll = target?.closest('.track-group[hidden]');
  revealStudy(location.hash);
  if (needsScroll) target.scrollIntoView();
});
many('a[href^="#"]').forEach(link => link.addEventListener('click', () => revealStudy(link.hash)));

// The throughput ratio comes from the measured rates. Rounded elapsed times
// can give a different ratio, so keep both values from the source for each row.
select('.list-head .choices', (_, button) => {
  const measure = button.dataset.value;
  const full = measure === 'full';
  const limit = full ? 6 : 50;
  for (const row of many('.cpu-row')) {
    const { stock, native, gain } = dataset[row.id][measure];
    $('.stock-time', row).textContent = stock + ' s';
    $('.native-time', row).textContent = native + ' s';
    $('.plot i', row).style.setProperty('--w', (gain * 100 / limit).toFixed(2) + '%');
    $('.meter', row).textContent = gain + '×';
  }
  $('#measure-name').textContent = full ? 'Job speedup' : 'Throughput gain';
  $('#scale').textContent = full
    ? 'Full job time includes startup, tokenization, packing and shutdown.'
    : 'Preparation time excludes startup and shutdown. The ratio compares median rows per second.';
});
