'use strict';
const {i:chapter,stock,native,launch,clock,prep,median,prior,sample,tok}=dataset;
const display=$('#display'),note=$('#explanation'),numRun=$('#run-num');
const engines=['Stock','Native'];
const unit=(value,d=1)=>nfmt(value,d)+' s';
const bars=(values,d)=>values.map((v,k)=>`<div class="measurement"><div><span>${engines[k]}</span><b>${(k?ceilFmt:floorFmt)(v,d)+" s"}</b></div><div class="track"><i style="width:${100*v/Math.max(...values)}%"></i></div></div>`).join('');
let selected=0;
function renderChoice(index){
 selected=index;
 let label='',out='';
 switch(chapter){
   case 0:{
     const pair=index?clock:prep;
     out=`<div class="time-face"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="73"/><circle cx="80" cy="80" r="73" pathLength="100" stroke-dasharray="${100*pair[1]/pair[0]} 100"/></svg><div><b>${floorFmt(pair[0]/pair[1],2)}×</b><small>speedup</small></div></div>${bars(pair,index?2:4)}`;
     label=`${unit(pair[0]-pair[1],index?2:4)} saved between medians. The colored arc shows the fraction of stock time still needed.`;
     break;
   }
   case 1:{
     const rates=launch[1-index].map(r=>r[0]),lo=Math.min(...rates),hi=Math.max(...rates),mid=median[1-index][0];
     label=`${nfmt(hi-lo)} rows/s separate the two extremes, ${nfmt(100*(hi-lo)/mid,2)}% of the median. The plot spans the observed range.`;
     out=`<div class="paper"><div class="typed"># &nbsp; Input rows / second</div>${rates.map((v,i)=>`<div class="typeset"><span>${i+1}</span><div><i style="left:${100*(v-lo)/(hi-lo)}%"></i></div><b>${(index?ceilFmt:floorFmt)(v,1)}</b></div>`).join('')}<div class="typed">Median &nbsp; <b>${(index?ceilFmt:floorFmt)(mid,1)}</b></div></div>`;
     break;
   }
   case 2:{
     // Elapsed preparation excludes startup. CPU time sums work across processors.
     const values=index ? prep : median.map(([,,,cpuSeconds])=>cpuSeconds);
     out=`<div class="tape"><div class="wheels" aria-hidden="true"><i></i><span></span><i></i></div><h3>${index?'Preparation time':'Total CPU time'}</h3>${bars(values,index?4:2)}</div>`;
     label=index?'Elapsed time covers tokenization and packing. It excludes startup and shutdown.':`Across the pinned processors, median CPU work fell ${floorFmt(100*(1-values[1]/values[0]),1)}%. CPU seconds can exceed elapsed seconds.`;
     break;
   }
   case 3:{
     const k=Number(numRun.value)-1,[rate,t,whole]=launch[1-index][k];
     $('#launch-num').textContent=(k+1)+' / 10';
     out=`<div class="ticket"><div>${engines[1-index]} Halo &nbsp; #${k+1}</div><hr><div><span>Input rows</span>100,000</div><div><span>Rows/s</span>${(index?ceilFmt:floorFmt)(rate,1)}</div><hr><div><span>Preparation</span>${unit(t,3)}</div><div><span>Other time</span>≈ ${unit(whole-t,2)}</div><hr><div><strong>Total</strong><b>${unit(whole)}</b></div><div class="barcode" aria-hidden="true"></div></div>`;
     label=`Preparation accounted for ${nfmt(t/whole*100)}% of this launch. Other time is approximate because the job clock is rounded to tenths of a second.`;
     break;
   }
   case 4:{
     const checks=[['Sample file','SHA-256',sample],['Tokenizer','SHA-256',tok],['Batch digests','Columns','input_ids · seq_lengths']][index];
     out=`<div class="folder"><small>0${index+1} / 03</small><div><h3>${checks[0]}</h3><span>${checks[1]}</span><code>${checks[2]}</code><b>${index===2?"✓ Passed":"Input identity"}</b></div></div>`;
     label=['Both engines read the same pinned sample. This is its recorded fingerprint.','The same tokenizer revision was used on both sides. This is the tokenizer fingerprint.','The packed-batch check passed on these columns. That tells us about this run. Other tokenizers and fallback paths need their own checks.'][index];
     break;
   }
   case 5:{
     const [a,b]=index?prior:[stock,native],ratio=b/a;
     out=`<div class="calculator"><small>Input rows per second</small><div>${floorFmt(b,1)} <br>÷ ${ceilFmt(a,1)}<hr><b>${floorFmt(ratio,4)}×</b></div><span>${index?'Earlier native':'Stock Halo'} → ${index?'Revised native':'Native'}</span></div>`;
     label=index?`The separate ten-repeat comparison gained ${floorFmt(100*(ratio-1),2)}% over the earlier native implementation. Don’t multiply this by the stock comparison.`:'This is the competition comparison. The earlier native comparison used the same host and a different pair of revisions.';
     break;
   }
 }
 note.textContent=label;
 display.innerHTML=out;
}
select('#view',renderChoice,0);
if(numRun)numRun.oninput=()=>renderChoice(selected);
const runInURL = new URL(location.href).searchParams.get('run');
const initialRun = /^(?:[1-9]|10)$/.test(runInURL) ? Number(runInURL) : 0;
select('#run',i=>{
 const v=i?launch.map(a=>a[i-1]):median;
 many('tr',$('#values')).forEach((r,k)=>many('td',r).forEach((td,j)=>td.textContent=((j?k===1:k===0)?ceilFmt:floorFmt)(v[k][j],[1,4,2,2][j])));
 $('#summary').textContent=(i?`Launch ${i}`:'Medians')+` · ${floorFmt(v[1][0]/v[0][0],2)}× the rows/s · ${nfmt(v[0][2]-v[1][2],2)} s saved from launch to exit`;
},initialRun);
