'use strict';
(() => {
  const chart = document.querySelector('#data');
  const groups = JSON.parse(chart.querySelector('script[type="application/json"]').textContent);
  const lanes = Array.from(chart.querySelectorAll('.lane'));
  const [previous, next] = chart.querySelectorAll('.case-nav button');
  let selected = 0;
  let pos = 0;
  function show(index, offset) {
    selected = index;
    const {name, examples} = groups[index];
    pos = (offset + examples.length) % examples.length;
    const sample = examples[pos];
    lanes.forEach((lane, i) => {
      lane.setAttribute('aria-pressed', String(i === index));
      lane.disabled = false;
    });
    chart.querySelector('.case-nav strong').textContent = name + ' · ' + (pos + 1) + ' of ' + examples.length;
    chart.querySelector('blockquote').textContent = '“' + sample.message + '”';
    for (const key of ['before','after','reference']) {
      const value = chart.querySelector('[data-key="' + key + '"]');
      value.textContent = sample[key];
      if (key !== 'reference') value.dataset.correct = String(sample[key] === sample.reference);
    }
  }
  lanes.forEach((lane,i) => lane.addEventListener('click', () => show(i,0)));
  previous.addEventListener('click', () => show(selected,pos-1));
  next.addEventListener('click', () => show(selected,pos+1));
  document.querySelectorAll('[data-sample]').forEach(link => {
    link.addEventListener('click', () => {
      show(Number(link.dataset.sample), 0);
      chart.querySelector('#example').focus({preventScroll: true});
    });
  });
  show(0,0);
  previous.hidden = next.hidden = false;
})();