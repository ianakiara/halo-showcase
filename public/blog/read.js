// Use the reading column as the scroll range. The track links and next story follow it.
const article=document.querySelector('.post');
const progress=document.querySelector('.progress');
let waiting=false;
function refresh(){
  const bottom=article.getBoundingClientRect().bottom+scrollY-innerHeight;
  const value=bottom<=0?1:Math.max(0,Math.min(1,scrollY/bottom));
  progress.style.transform='scaleX('+value+')';
  waiting=false;
}
function queue(){
  if(!waiting){waiting=true; requestAnimationFrame(refresh);}
}
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('resize',queue);
window.addEventListener('pageshow',queue);
refresh();
