'use strict';
const caseButtons = document.querySelectorAll('.case-tabs button');
for (const button of caseButtons) {
  button.addEventListener('click', () => {
    for (const item of caseButtons) {
      const selected = item === button;
      item.setAttribute('aria-pressed', String(selected));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}
