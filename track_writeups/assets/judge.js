'use strict';
const questions=[
 ['Convert 2 kilometers to meters.','2 kilometers equals 2,000 meters.','2 kilometers equals 200 meters.',0,'One kilometer is 1,000 meters.'],
 ['Name the three primary colors of light. Give only their names.','Red, green and blue. These are additive primaries.','Red, green, blue.',1,'Both list the right colors. Only one gives just the names.'],
 ['A train leaves at 09:45 and arrives at 11:05. How long is the journey?','The trip takes 1 hour 20 minutes.','The trip takes 1 hour 40 minutes.',0,'Fifteen minutes to 10:00, then 65 more minutes.']
];
let q=0,swapped=0,pick=null,wins=0;
const sides=many('.options button');
function refresh(){
 const [prompt,x,y,correct,why]=questions[q];
 $('#round').textContent=`Round ${q+1} of 3 · ${wins} correct`;
 $('#prompt').textContent=prompt;
 sides.forEach((el,i)=>{
   const idx=i^swapped;
   $('span',el).textContent=[x,y][idx];
   el.classList.toggle('correct',pick!==null&&idx===correct);
   el.classList.toggle('wrong',pick===idx&&idx!==correct);
   el.setAttribute('aria-pressed',String(idx===pick));
   el.disabled=pick!==null;
 });
 $('#advance').disabled=pick===null;
 $('#advance').textContent=q===2?'Play again':'Next round →';
 $('#response').textContent=pick===null?'Pick A or B to reveal the answer.':`${pick===correct?'Correct.':'The other answer wins.'} ${why} ${q===2? (wins===3?'Three wins out of three.':`You scored ${wins}/3. The benchmark requires all three.`):''}`;
}
sides.forEach((el,i)=>el.onclick=()=>{pick=i^swapped;wins+=Number(pick===questions[q][3]);refresh()});
$('#flip').onclick=()=>{swapped=1-swapped;refresh()};
$('#advance').onclick=()=>{q=(q+1)%3;if(!q)wins=0;pick=null;swapped=0;refresh();sides[0].focus({preventScroll:true})};
refresh();
select('#benchmark .choices',idx=>many('.benchpanel').forEach((el,k)=>el.hidden=idx!==k));

