'use strict';
const showSetting=select('.pick-list .choices',i=>{
 const p=dataset[i],fit=!!p.mult;
 $('#shape').textContent=p.name+' tokens';
 $('#gain').textContent=fit?nfmt(p.mult,2)+'×':'New fit';
 $('#gauge').innerHTML=[['Training throughput','rate',3200,'tok/s'],['Peak allocation','mem',96,'GiB']].map(([title,field,max,unit])=>
 `<div class="track-group"><strong>${title}</strong>${p[field].map((v,j)=>`<div><span>${j?'Optimized':'Stock'}</span><span class="railbar"><i style="width:${v==null?0:v*100/max}%"></i></span><b>${v==null?'Out of memory':nfmt(v)+' '+unit}</b></div>`).join('')}</div>`).join('');
 const diff=p.mem[1]-p.mem[0];
 $('#meaning').textContent=fit?`This setting used ${nfmt(Math.abs(diff))} GiB ${diff>0?'more':'less'} peak GPU memory after optimization.`:'Only the optimized run fit. This setting is excluded from the 2.11× average.';
 $('#runs').innerHTML=p.repeats.map((nums,i)=>`<p><b>${i?'Optimized':'Stock'}</b> &nbsp; ${nums?.length?nums.map(n=>nfmt(n)).join(' · '):'Out of memory'}</p>`).join('');
},2);
many('[data-select]').forEach(btn=>btn.onclick=()=>{showSetting(+btn.dataset.select);$('.pick-list [aria-pressed=true]').focus();$('.selector').scrollIntoView({block:'center'})});

