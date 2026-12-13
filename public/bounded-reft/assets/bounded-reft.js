(() => {
  const switcher = document.querySelector('.bench-switch');
  if (switcher) {
    const choices = [...switcher.querySelectorAll('button')];
    function selectBenchmark(choice) {
      for (const button of choices) {
        button.setAttribute('aria-pressed', String(button === choice));
        document.getElementById(button.getAttribute('aria-controls')).hidden = button !== choice;
      }
    }
    for (const button of choices) button.addEventListener('click', () => selectBenchmark(button));
    selectBenchmark(choices[0]);
    switcher.hidden = false;
  }

  const filters = [...document.querySelectorAll('[data-evidence-filter]')];
  const evidence = [...document.querySelectorAll('.matrix [data-group]')];
  const count = document.querySelector('.matrix-tools output');

  function filterEvidence(group) {
    let visible = 0;
    evidence.forEach(row => {
      row.hidden = group !== 'all' && !row.dataset.group.split(' ').includes(group);
      if (!row.hidden) visible += 1;
    });
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter.dataset.evidenceFilter === group)));
    count.textContent = visible === evidence.length ? visible + ' claims and experiments' : visible + ' of ' + evidence.length;
  }

  if (filters.length) {
    filters.forEach(filter => filter.addEventListener('click', () => filterEvidence(filter.dataset.evidenceFilter)));
    filterEvidence('all');
    count.closest('.matrix-tools').hidden = false;
  }

  function revealFragment() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    let revealed = false;
    const row = target.closest('.matrix [data-group]');
    if (row?.hidden) {
      filterEvidence('all');
      revealed = true;
    }
    for (let details = target.closest('details'); details; details = details.parentElement.closest('details')) {
      if (!details.open) {
        details.open = true;
        revealed = true;
      }
    }
    if (revealed) requestAnimationFrame(() => target.scrollIntoView());
  }

  revealFragment();
  window.addEventListener('hashchange', revealFragment);

  function selectText(command) {
    command.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(command);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function copyWithSelection(command, button) {
    const buffer = document.createElement('textarea');
    buffer.className = 'copy-buffer';
    buffer.value = command.textContent;
    buffer.readOnly = true;
    document.body.append(buffer);
    buffer.focus({ preventScroll: true });
    buffer.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      buffer.remove();
    }
    if (copied) button.focus({ preventScroll: true });
    else selectText(command);
    return copied;
  }

  document.querySelectorAll('[data-copy]').forEach(button => {
    const command = document.getElementById(button.dataset.copy);
    const status = button.closest('.command').querySelector('.copy-note');
    button.hidden = false;
    button.addEventListener('click', async () => {
      let copied;
      try {
        await navigator.clipboard.writeText(command.textContent);
        copied = true;
      } catch {
        copied = copyWithSelection(command, button);
      }
      status.textContent = copied ? 'Command copied.' : 'Command selected. Use your keyboard shortcut to copy.';
    });
  });
})();
