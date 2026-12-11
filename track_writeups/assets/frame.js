'use strict';
let frame=0,mode=0;
function showFrame(){
 const fall=frame===0;
 $('#still').src='../ft-gemma/media/preview-'+(fall?'fall-4':'no_fall-2')+'.jpg';
 $('#still').alt=fall?'A staged fall on a bedroom rug':'A person bending forward as they sit on a bed';
 $('#film-id').textContent=fall?'19-2 / 04':'19 / 02';
 const obj={fall_detected:mode===2?!fall:fall,posture:fall?'lying':'bending',alert_level:fall?'high':'low',confidence:fall?0.87:0.72};
 if(mode===1)delete obj.confidence;
 $('#report').textContent=JSON.stringify(obj,null,2);
 $('#validity').textContent=['Pass · Four fields and a matching label','Miss · Confidence is missing','Miss · Fall label is wrong'][mode];
 $('#validity').classList.toggle('bad',!!mode)
}
select('#format',i=>{mode=i;showFrame()});select('#frames',i=>{frame=i;showFrame()},0);
select('#reference',i=>many('.gates').forEach((el,k)=>el.hidden=i!==k));
select('#sourceSel',i=>{
 const row=dataset[i];many('.sample-map i').forEach(el=>el.classList.toggle('selected',Number(el.dataset.src)===i));
 $('#sourcePlot').innerHTML=`<h3>${row.items} of 534 frames</h3>`+['bare','prompted','trained'].map((name,k)=>`<div class="source-bar"><span>${['Base','Prompted','Adapter'][k]}</span><i style="width:${100*row['acc_'+name]}%"></i><strong>${nfmt(100*row['acc_'+name],2)}%</strong></div>`).join('')+`<p>+${row.acc_gain_vs_bare_pp} points over base. ${['This source appeared only in the test.','This is the smallest source. A few frames can shift the result.','This synthetic overhead-camera sample saw the largest gain.','The largest source saw the smallest gain.'][i]}</p>`;
},3)

