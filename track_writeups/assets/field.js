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
const finder=$('#finder'),search=$('input', finder),hits=many('.matches a',finder);
function filterStudies(){
 const terms=search.value.toLowerCase().trim().split(/\s+/);
 hits.forEach(link=>link.hidden=!terms.every(t=>(link.textContent+' '+link.dataset.words).toLowerCase().includes(t)));
 $('p',finder).hidden=hits.some(l=>!l.hidden);
}
function browse(){
  search.value='';filterStudies();finder.showModal();search.focus();
}
many('[data-browse]').forEach(b=>{b.setAttribute('aria-label','Find a track');b.onclick=browse});
$('[data-close]').onclick=()=>finder.close();
finder.onclick=e=>{if(e.target===finder||e.target.closest('a'))finder.close()};
search.addEventListener('input',filterStudies);
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target===search)hits.find(l=>!l.hidden)?.click();
 if(!finder.open&&e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();browse()}
});
many('.copy').forEach(button=>button.onclick=async()=>{
 const code=$('pre code',button.parentNode);
 try {await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
 catch{const range=document.createRange();range.selectNodeContents(code);const s=getSelection();s.removeAllRanges();s.addRange(range);button.textContent='Text selected · press Copy'}
 setTimeout(()=>button.textContent='Copy command',2500)
});
const nfmt=(x,d=1)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=(x,d=2)=>(x>0?'+':'')+nfmt(x,d);

