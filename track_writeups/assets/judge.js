'use strict';
function showOnly(selector,index){
  many(selector).forEach((panel,k)=>{panel.hidden=k!==index});
}
select('#score-rule',index=>showOnly('.outcome',index));
select('#benchmark .choices',index=>showOnly('.benchpanel',index));
// Follow the article's link directly into the input-length analysis.
function openInputComparison() {
  if (location.hash !== '#input-limits') return;
  const panel = document.getElementById('input-limits');
  if (!panel) return;
  panel.open = true;
  panel.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange', openInputComparison);
openInputComparison();
