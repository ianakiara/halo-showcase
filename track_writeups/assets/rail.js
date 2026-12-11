'use strict';
let change=true,edit=false,test=0,reference=0;
function route(){
 const allowed=edit||!change;
 $('#order').textContent=change?'“Move my booking to the 10:30 departure.”':'“Check my departure time.”';
 $('.routes').dataset.route=allowed?'allow':'deny';
 $('#decision').textContent=allowed?(change?'Plan a booking change':'Plan a lookup'):'Decline the change';
 $('#reason').textContent=allowed?(change?'The request asks for an edit and the current permission includes it.':'Looking up the departure needs only read access.'):'Read access lets us check the departure. It doesn’t let us edit the booking.';
}
function setTest(){many('.test-view').forEach((p,i)=>p.hidden=i!==2*test+reference)}
select('#request',i=>{change=!!i;route()});
select('#scope',i=>{edit=!!i;route()});route();
select('#suite',i=>{test=i;setTest()});
select('#refModel',i=>{reference=i;setTest()});

