'use strict';

// Filters name a group or a task. Derive the visible count from the actual tracks.
const fineTuning = $('#fine-tuning');
const optimization = $('#optimization');
const filterBy = select('.index-nav .choices', (_, button) => {
  const filter = button.dataset.value;
  const showFT = ['all', 'ft', 'vision', 'text'].includes(filter);
  const showOpt = ['all', 'opt', 'cpu', 'gpu'].includes(filter);
  const singleType = ['vision', 'text', 'cpu', 'gpu'].includes(filter);
  fineTuning.hidden = !showFT;
  optimization.hidden = !showOpt;
  many('#writeups [data-type]').forEach(el => {
    el.hidden = singleType && el.dataset.type !== filter;
  });
  for (const group of [fineTuning, optimization]) {
    if (group.hidden) continue;
    const count = many('.study:not([hidden]), .press:not([hidden]) .cpu-row', group).length;
    $('h2 small', group).textContent = count === 1 ? '1 track' : count + ' tracks';
    group.classList.toggle('single', count === 1);
  }
  fineTuning.classList.toggle('subset', singleType && showFT);
});

function revealStudy(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target && target.closest('[hidden]')) {
    filterBy(0);
    target.scrollIntoView();
  }
}
window.addEventListener('hashchange', () => revealStudy(location.hash));
many('a[href="#setup"]').forEach(link => link.addEventListener('click', () => {
  if (fineTuning.hidden) filterBy(0);
}));
revealStudy(location.hash);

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
