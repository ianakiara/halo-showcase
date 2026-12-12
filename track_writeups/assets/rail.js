'use strict';
// Each case contains its own reference JSON and the two recorded scores.
const traces=many('.trace');
const chooseStep=traces.map(trace=>{
  const code=many('pre',trace), full=$('.all-calls',trace);
  let step=0;
  function display(showAll){
    full.setAttribute('aria-pressed',String(showAll));
    full.textContent=showAll?'Single call':'Full plan';
    code.forEach((p,i)=>p.hidden=i!==(showAll?code.length-1:step));
  }
  const set=select($('[data-steps]',trace),i=>{step=i;display(false)});
  full.onclick=()=>display(full.getAttribute('aria-pressed')!=='true');
  return set;
});
const chooseCase=select('#cases',i=>traces.forEach((t,j)=>t.hidden=i!==j));
many('.hot-call').forEach(a=>a.addEventListener('click',()=>{
  chooseCase(0);
  chooseStep[0](Number(a.dataset.step));
}));
let suiteIndex=0,reference=0;
function refreshTests(){
  many('.test-view').forEach((p,i)=>p.hidden=i!==2*suiteIndex+reference);
}
const chooseSuite=select('#suite',i=>{suiteIndex=i;refreshTests()});
const compareTo=select('#refModel',i=>{reference=i;refreshTests()});
many('[data-suite]').forEach(a=>a.addEventListener('click',()=>{
  chooseSuite(Number(a.dataset.suite));
  compareTo(0);
}));

