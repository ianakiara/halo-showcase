'use strict';
const selectedTrack = new URL(location.href).searchParams.get('track');
const choiceLinks = many('[data-choice]');
const current = choiceLinks.find(link => link.dataset.choice === selectedTrack);
if (current) {
  const preview = document.getElementById('view-' + selectedTrack);
  $('#selection').replaceChildren(preview.content.cloneNode(true));
  current.setAttribute('aria-current', 'true');
  document.title = $('#selection h1').textContent + ' · ' + selectedTrack + ' · CPU atlas';
  const row = many('#rankings [data-rank]')[choiceLinks.indexOf(current)];
  row.classList.add('picked');
  // Resolve the header before the shared toolbar copies its mobile links.
  const study = $('#selection .cta').getAttribute('href');
  $('[data-cpu-evidence]').href = study + '#evidence';
  $('[data-cpu-reproduce]').href = study + '#reproduce';
  $('[data-cpu-report]').hash = current.dataset.choice;
}

let metric=0;
const table=$('#rankings'),order=$('#sort'),ranks=many('a',table);
function showModels(){
 const rows=dataset.map(({i,name,stock,native,clock,prep})=>{
   const [a,b]=[ [stock,native],prep,clock ][metric];
   return {i,name,a,b,g:metric?a/b:b/a};
 });
 rows.sort((a,b)=>({order:a.i-b.i,gain:b.g-a.g,native:metric?a.b-b.b:b.b-a.b,name:a.name.localeCompare(b.name)})[order.value]);
 const unit=metric?' s':'',d=[1,4,2][metric],limit=metric===2?6:50;
 $('#explain').textContent=[
  'Median input rows per second. Higher is faster. The bars show native throughput divided by stock on a 50× scale.',
  'Median seconds inside data preparation. Lower is faster. The bars show stock time divided by native time on a 50× scale.',
  'Median seconds from launch to exit, including setup and teardown. Lower is faster. Speedup bars use a 6× scale.'
 ][metric];
 rows.forEach(({i,a,b,g})=>{
   const r=ranks[i];
   $('.stock',r).textContent=(metric?floorFmt:ceilFmt)(a,d)+unit;
   $('.native',r).textContent=(metric?ceilFmt:floorFmt)(b,d)+unit;
   $('.gain strong',r).textContent=floorFmt(g,2)+'×';
   $('i',r).style.setProperty('--value',100*g/limit+'%');
   table.append(r);
 });
}
select('#measure',i=>{metric=i;showModels()},0);
order.onchange=showModels;
const cap=$('#capacity'),sets=[[6,12,5,9,8,4,3,1],[3,6,2,4,5,3,4,5],[11,12,8,9,12,10,11,5]];
let sample=0,sortFirst=1;
function arrange(items,size,best){
 const bins=[],seq=items.map((n,i)=>({n,i}));
 if(best)seq.sort((x,y)=>y.n-x.n);
 for(const part of seq){
   const fits=b=>b.free>=part.n;
   let b=best?bins.filter(fits).sort((a,b)=>a.free-b.free)[0]:bins.at(-1);
   if(!b||!fits(b)){b={free:size,parts:[]};bins.push(b)}
   b.free-=part.n;b.parts.push(part);
 }
 return bins;
}
function pack(){
 const size=+cap.value,items=sets[sample],bins=arrange(items,size,sortFirst);
 $('#rowSize').textContent=size;
 $('#bins').innerHTML=bins.map((row,i)=>`<div class="pile" style="--size:${size}"><span>${i+1}</span><div>${row.parts.map(p=>`<b style="--units:${p.n};--paint:var(--c${p.i%4})">${p.n}</b>`).join('')}</div></div>`).join('');
 const free=bins.reduce((a,b)=>a+b.free,0);
 $('#count').textContent=`${bins.length} packed rows · ${free} empty slots`;
 $('#rule').textContent=sortFirst?'Best fit starts with the longest strip and reuses open gaps.':'In order closes the current row as soon as a strip won’t fit.';
}
select('#mode',i=>{sortFirst=i;pack()});
select('#lengths',i=>{sample=i;pack()});
cap.oninput=pack;pack();

