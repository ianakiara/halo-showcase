'use strict';
const filterBy=select('.index-nav .choices',i=>{
  const kind=['','vision','text','gpu','cpu'][i];
  many('[data-type]').forEach(el=>{
    el.hidden=kind ? el.dataset.type!==kind : el.hasAttribute('data-vision-only');
  });
  $('.shelf').classList.toggle('focus',i===3);
  $('.shelf').hidden=i===4;
});
function revealStudy(){
 const match=document.getElementById(location.hash.slice(1));
 if(match&&match.closest('[hidden]')){
    filterBy(match.hasAttribute('data-vision-only')?1:0);
    match.scrollIntoView();
  }
}
window.addEventListener('hashchange',revealStudy);
revealStudy();
select('.list-head .choices',i=>{
 many('.cpu-row').forEach((el,j)=>{
   const [gain,start,finish]=dataset[j],v=i?start/finish:gain;
   $('.plot i',el).style.setProperty('--w',Math.min(100,v*100/(i?6:50))+'%');
   $('.meter',el).textContent=v.toFixed(2)+'×';
 });
 $('#scale').textContent=i?'Stock launch time divided by native launch time, including startup and teardown. Longer bars mean greater speedup.':'Median preparation throughput relative to stock Halo. Longer bars mean more rows per second.';
});

