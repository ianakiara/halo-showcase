(() => {
  const tabList = document.querySelector('[data-case-tabs]');
  const tabs = tabList ? [...tabList.querySelectorAll('button')] : [];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectCase(index) {
    tabs.forEach((tab, position) => {
      const selected = index === position;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });
  }

  if (tabs.length) {
    tabList.setAttribute('role', 'tablist');
    tabs.forEach((tab, index) => {
      const panel = panels[index];
      tab.setAttribute('role', 'tab');
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tab.addEventListener('click', () => selectCase(index));
      tab.addEventListener('keydown', event => {
        const next = {
          ArrowLeft: (index - 1 + tabs.length) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        selectCase(next);
        tabs[next].focus();
      });
    });
    const garden = tabs.findIndex(tab => tab.id === 'tab-garden');
    selectCase(garden === -1 ? 0 : garden);
    tabList.hidden = false;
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
    const index = panels.findIndex(panel => panel.contains(target));
    if (index !== -1 && panels[index].hidden) {
      selectCase(index);
      revealed = true;
    }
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
