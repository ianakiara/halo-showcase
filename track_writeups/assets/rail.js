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
// Only the public suites have a later matched-instructions diagnostic.
const publicPrompts = ['Neither', 'Base only', 'Both'];
const suiteButtons = many('#suite button');
const promptButtons = many('#refModel button');
const benchmarkViews = many('#benchmark .test-view');
const references = ['Base', 'Prompted base'];
let suiteIndex = 0;
let promptIndex = 0;

function renderBench(){
  const generated = suiteIndex === 0;
  const labels = generated ? references : publicPrompts;
  if (promptIndex >= labels.length) promptIndex = 0;
  suiteButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===suiteIndex)));
  $('#refTitle').textContent = generated ? 'Compare the original adapter with' : 'Who got extra instructions?';
  promptButtons.forEach((b,i)=>{
    b.hidden = i >= labels.length;
    b.textContent = labels[i] || 'Both';
    b.setAttribute('aria-pressed',String(i===promptIndex));
  });
  $('#benchIntro').hidden = !generated;
  $('#publicIntro').hidden = generated;
  $('#publicNotes').hidden = generated;
  const state = suiteIndex + '-' + promptIndex;
  many('#benchmark [data-setup]').forEach(p=>p.hidden=p.dataset.setup!==state);
  benchmarkViews.forEach(p=>p.hidden=p.dataset.view!==state);
}
suiteButtons.forEach((b,i)=>b.addEventListener('click',()=>{suiteIndex=i;renderBench()}));
promptButtons.forEach((b,i)=>b.addEventListener('click',()=>{promptIndex=i;renderBench()}));
many('[data-suite]').forEach(a=>a.addEventListener('click',()=>{
  suiteIndex=Number(a.dataset.suite);
  promptIndex=0;
  renderBench();
}));
const benchQuery = new URLSearchParams(location.search);
suiteIndex = ['generated','hermes','xstest'].indexOf(benchQuery.get('test'));
if (suiteIndex<0) suiteIndex=0;
promptIndex = ['neither','base','both'].indexOf(benchQuery.get('prompt'));
if (promptIndex<0) promptIndex=0;
renderBench();
