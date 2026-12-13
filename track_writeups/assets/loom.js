'use strict';
const showSetting=select('.pick-list .choices',i=>{
 const p=dataset[i],fit=!!p.mult;
 $('#shape').textContent=p.name+' tokens';
 $('#gain').textContent=fit?floorFmt(p.mult,2)+'×':'New fit';
 $('#gauge').innerHTML=[['Training throughput','rate',Math.ceil(Math.max(...dataset.flatMap(s=>s.rate))/500)*500,'tok/s'],['Peak allocation','mem',96,'GiB']].map(([title,field,max,unit])=>
 `<div class="track-group"><strong>${title}</strong>${p[field].map((v,j)=>`<div><span>${j?'Optimized':'Stock'}</span><span class="railbar"><i style="width:${v==null?0:v*100/max}%"></i></span><b>${v==null?'Out of memory':((field==='rate'?j===0:j===1)?ceilFmt:floorFmt)(v,1)+' '+unit}</b></div>`).join('')}</div>`).join('');
 const diff=p.mem[1]-p.mem[0];
 $('#meaning').textContent=fit?`This setting used ${(diff>0?ceilFmt:floorFmt)(Math.abs(diff),1)} GiB ${diff>0?'more':'less'} peak GPU memory after optimization.`:'Only the optimized run fit. We left this setting out of the speed comparison.';
 $('#runs').innerHTML=p.repeats.map((nums,i)=>`<p><b>${i?'Optimized':'Stock'}</b> &nbsp; ${nums?.length?nums.map(n=>(i?floorFmt:ceilFmt)(n,1)).join(' · '):'Out of memory'}</p>`).join('');
},2);
many('[data-select]').forEach(btn=>btn.onclick=()=>{showSetting(+btn.dataset.select);$('.pick-list [aria-pressed=true]').focus();$('.selector').scrollIntoView({block:'center'})});

