'use strict';

// Press a category again to return to the complete collection.
const filters = $('.index-nav .choices');
const categories = many('button', filters);
function showCategory(selected) {
  for (const button of categories) {
    button.setAttribute('aria-pressed', String(button === selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden =
      Boolean(selected && button !== selected);
  }
}
for (const button of categories) {
  button.addEventListener('click', () => {
    showCategory(button.getAttribute('aria-pressed') === 'true' ? null : button);
  });
}
filters.hidden = false;

// Restore hidden sections before following a track or setup link.
function revealStudy(hash) {
  const target = document.getElementById(hash.slice(1));
  if (hash === '#writeups' || target?.closest('.track-group[hidden]')) {
    showCategory(null);
  }
}
window.addEventListener('hashchange', () => {
  const hash = location.hash;
  const target = document.getElementById(hash.slice(1));
  const needsScroll = target?.closest('.track-group[hidden]');
  revealStudy(hash);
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
