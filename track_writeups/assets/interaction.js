/* Local-file compatible enhancements. All evidence and tables are present in the HTML. */
document.documentElement.classList.add('enhanced');

for (const group of document.querySelectorAll('[data-panels]')) {
  const list = group.querySelector('[data-tab-list]');
  const tabs = Array.from(list.querySelectorAll('[data-panel]'));
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', list.dataset.tabList);

  function select(index, focus = false) {
    tabs.forEach((tab, position) => {
      const active = index === position;
      const panel = document.getElementById(tab.dataset.panel);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
      if (!active) panel.querySelector('video')?.pause();
    });
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    const panel = document.getElementById(tab.dataset.panel);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      select(next, true);
    });
  });
  select(0);
}

for (const selector of document.querySelectorAll('[data-benchmark]')) {
  for (const input of selector.querySelectorAll('input[type=radio]')) {
    input.addEventListener('change', () => {
      if (input.checked) selector.dataset.mode = input.value;
    });
  }
}

function copyWithSelection(text) {
  const temporary = document.createElement('textarea');
  temporary.value = text;
  temporary.readOnly = true;
  temporary.style.position = 'fixed';
  temporary.style.opacity = '0';
  document.body.append(temporary);
  temporary.select();
  try {
    return document.execCommand('copy');
  } finally {
    temporary.remove();
  }
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const code = button.closest('.code-box').querySelector('code');
    let copied = false;
    if (location.protocol === 'file:') copied = copyWithSelection(code.textContent);
    if (!copied) {
      try {
        await navigator.clipboard.writeText(code.textContent);
        copied = true;
      } catch {
        copied = copyWithSelection(code.textContent);
      }
    }
    button.focus();
    if (!copied) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    button.textContent = copied ? 'Copied' : 'Selected';
    window.setTimeout(() => { button.textContent = 'Copy'; }, 1400);
  });
}

for (const button of document.querySelectorAll('[data-seek]')) {
  button.addEventListener('click', () => {
    const video = button.closest('.video-desk').querySelector('video');
    const seek = () => {
      video.pause();
      video.currentTime = Number(button.dataset.seek);
    };
    if (video.readyState >= 1) seek();
    else video.addEventListener('loadedmetadata', seek, { once: true });
  });
}
