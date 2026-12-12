'use strict';
function showOnly(selector,index){
  many(selector).forEach((panel,k)=>{panel.hidden=k!==index});
}
select('#score-rule',index=>showOnly('.outcome',index));
select('#benchmark .choices',index=>showOnly('.benchpanel',index));

