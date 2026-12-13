'use strict';
const $=(s,e=document)=>e.querySelector(s), many=(s,e=document)=>Array.from(e.querySelectorAll(s));
const dataset=$('#dataset')?JSON.parse($('#dataset').textContent):null;
function select(el,fn,start){
  const node=typeof el==='string'?$(el):el;
  const options=many('[data-index]',node);
  function set(i){
    options.forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
    fn(i,options[i]);
  }
  options.forEach((b,i)=>b.addEventListener('click',()=>set(i)));
  if(start!=null)set(start);
  return set;
}
many('[data-views]').forEach(f=>select($('.choices',f),i=>many('img',f).forEach((el,j)=>el.hidden=i!==j)));
// The same index handles browsing and search, including keyboard shortcuts.
(() => {
  const trigger = $('[data-browse]');
  const menu = $('#finder');
  const search = $('input', menu);
  const close = $('[data-close]', menu);
  // Local Studio study. Older writeups keep a copy of the track list.
  const before = $('[data-track="ft-gpt-oss"]', menu);
  if (before && !$('[data-track="ft-hf"]', menu)) {
    const row = document.createElement('template');
    row.innerHTML = "<a href=\"ft-hf/index.html\" data-track=\"ft-hf\" data-words=\"ft-hf Qwen3 0.6b support tickets customer service decisions tag 20 chats OpenRouter import labels routing fine tuning text language LoRA adapter\"><span class=\"model-mark\" aria-hidden=\"true\" data-family=\"qwen\">Qw</span><span class=\"track-label\"><strong>Classifier Studio</strong><small>Tag support chats · Qwen3-0.6B</small></span><svg class=\"ic track-arrow\" aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 12h16m-6-6 6 6-6 6\"/></svg></a>";
    const studio = row.content.firstElementChild;
    studio.href = new URL('../ft-hf/index.html', before.href).href;
    before.before(studio);
  }
  const tracks = many('[data-track]', menu);
  const groups = many('#track-groups section', menu);
  const columns = many('#track-groups > div', menu);
  const terms = tracks.map(a => (a.textContent + ' ' + a.dataset.words).toLowerCase());
  function filter() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    tracks.forEach((a,i) => { a.hidden = !words.every(word => terms[i].includes(word)); });
    let matches = 0;
    groups.forEach(group => {
      const count = many('a:not([hidden])', group).length;
      matches += count;
      group.hidden = !count;
      $('h2 span', group).textContent = count;
    });
    columns.forEach(col => { col.hidden = !$('section:not([hidden])', col); });
    $('.track-count', menu).textContent = matches + (matches === 1 ? ' track' : ' tracks');
    $('#track-groups').hidden = !matches;
    $('.no-tracks', menu).hidden = !!matches;
    menu.scrollTop = 0;
  }
  function open(focusSearch) {
    search.value = '';
    filter();
    // Tapping the menu on a phone should leave the full list visible.
    const first = focusSearch ? search : close;
    first.setAttribute('autofocus','');
    menu.showModal();
    first.removeAttribute('autofocus');
    trigger.setAttribute('aria-expanded','true');
    first.focus({preventScroll:true});
  }
  trigger.addEventListener('click', e => open(!e.detail || matchMedia('(hover:hover)').matches));
  search.addEventListener('input', filter);
  close.addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => trigger.setAttribute('aria-expanded','false'));
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) return menu.close();
    if (e.target !== menu) return;
    const r = menu.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      menu.close();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (!menu.open) {
      if (e.key === '/' && !e.target.closest('input,textarea,select,[contenteditable]') &&
          !$('dialog[open]')) {
        e.preventDefault();
        open(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      menu.close();
      return;
    }
    if (e.target !== search && !e.target.matches('[data-track]')) return;
    const visible = tracks.filter(a => !a.hidden);
    if (e.key === 'Enter' && e.target === search) {
      e.preventDefault();
      visible[0]?.click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = visible.indexOf(e.target);
      const next = e.key === 'ArrowDown' ? i + 1 : (i === -1 ? visible.length - 1 : i - 1);
      (visible[next] || search).focus();
    }
  });
})();


many('.copy').forEach(button=>button.onclick=async()=>{
 const code=$('pre code',button.parentNode);
 try {await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
 catch{const range=document.createRange();range.selectNodeContents(code);const s=getSelection();s.removeAllRanges();s.addRange(range);button.textContent='Text selected · press Copy'}
 setTimeout(()=>button.textContent='Copy command',2500)
});
const nfmt=(x,d=1)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=(x,d=2)=>(x>0?'+':'')+nfmt(x,d);


function directed(v,d,upper){
 const r=10**d,k=v*r;
 return nfmt((upper?Math.ceil(k-1e-9):Math.floor(k+1e-9))/r,d)
}
function floorFmt(v,d){return directed(v,d,false)}
function ceilFmt(v,d){return directed(v,d,true)}
