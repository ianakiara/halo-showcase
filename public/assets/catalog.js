'use strict';
select('#predicate',i=>{
 const fixed=i===1;
 $('#clause').textContent=fixed?'IS NOT NULL':'IS NULL';
 let count=0;
 for(const tr of many('.drawer-card tbody tr')){
   const ok=tr.cells[1].textContent==='1'&&(tr.cells[2].textContent!=='NULL')===fixed;
   tr.classList.toggle('keep',ok);
   tr.cells[3].textContent=ok?'Kept':'Out';
   if(ok)count++;
 }
 $('#count').textContent=count+' of 4 kept';
 $('#why').textContent=fixed?'Both sides of Poppy survive. Robin has a side but is not promotional.':'Only Beetle survives, precisely because it has no named side.';
},1);
select('#sqlSet',i=>many('.dbs').forEach((e,k)=>e.hidden=i!==k));

select('#reviewStage',i=>many('#guardNotes p').forEach((p,j)=>p.hidden=i!==j));
