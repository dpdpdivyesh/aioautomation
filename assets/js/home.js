(() => {
'use strict';
// Keep links from the original one-page site. Industries now has its own section here.
const oldLinks = {
  solutions:'solutions.html', about:'about.html', lifecycle:'services.html', services:'services.html',
  contact:'contact.html', inquiry:'inquiry.html', careers:'careers.html', plc:'plc-hmi.html',
  scada:'scada-reporting.html', panels:'control-panels.html', vision:'machine-vision.html',
  hardware:'industrial-hardware.html', retrofit:'retrofits.html', faq:'contact.html#faq'
};
function routeOldLink() {
  const k=location.hash.slice(1);
  if(Object.prototype.hasOwnProperty.call(oldLinks,k)) location.replace(oldLinks[k]);
}
routeOldLink();
window.addEventListener('hashchange', routeOldLink);

const menu=document.querySelector('.hamburger'),nav=document.querySelector('nav'),dropdown=document.querySelector('.solutions');
function setMenu(state){
  menu.setAttribute('aria-expanded',String(state));
  nav.classList.toggle('open',state);
  if(!state)dropdown.open=false;
}
menu.addEventListener('click',()=>{const opening=!nav.classList.contains('open');setMenu(opening);if(opening)nav.querySelector('a').focus({preventScroll:true})});
document.addEventListener('click',e=>{
  if(!dropdown.contains(e.target)||e.target.closest('a'))dropdown.open=false;
  if(!e.target.closest('header')||e.target.closest('a'))setMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(dropdown.open){dropdown.open=false; dropdown.querySelector('summary').focus()}
  else if(nav.classList.contains('open')){setMenu(false);menu.focus()}
});
document.addEventListener('focusin',e=>{
 if(!dropdown.contains(e.target))dropdown.open=false;
 if(!e.target.closest('header'))setMenu(false);
});
const list=s=>[...document.querySelectorAll(s)],keys=list('.deck button'),copy=list('.story'),pics=list('.visual img');
let active=0, start;
function display(index){
 active=(index+keys.length)%keys.length;
 keys.forEach((key,i)=>{
   key.setAttribute('aria-pressed',String(active===i));
   copy[i].hidden=active!==i;
   pics[i].classList.toggle('visible',i===active);
 });
}
keys.forEach((key,i)=>{
 key.addEventListener('click',()=>display(i));
 key.addEventListener('keydown',e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
   e.preventDefault();display(i+(e.key==='ArrowRight'?1:-1));keys[active].focus();
 });
});
const lead=document.querySelector('.lead');
lead.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
lead.addEventListener('touchend',e=>{
 if(!start)return;
 const last=e.changedTouches[0],dx=start.clientX-last.clientX,dy=start.clientY-last.clientY;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)display(active+(dx>0?1:-1));
 start=null;
},{passive:true});
})();
