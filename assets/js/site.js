(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const mainMenu=$('#navigation'), toggle=$('.menu');
  $('#year').textContent = Math.max(2026,new Date().getFullYear());
  function openMenu(open) {
    toggle.setAttribute('aria-expanded',String(open));
    mainMenu.classList.toggle('open',open);
    if(open) mainMenu.querySelector('a').focus({preventScroll:true});
  }
  toggle.addEventListener('click',()=>openMenu(!mainMenu.classList.contains('open')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && mainMenu.classList.contains('open')){
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('.mast') || e.target.closest('a')) openMenu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('.mast')) openMenu(false);
  });
  const gallery=$('.gallery');
  if(gallery) {
    // Preserve links already shared from the old one-page website.
    const legacy={solutions:'solutions',about:'about',industries:'industries',lifecycle:'services',services:'services',contact:'contact',inquiry:'inquiry',careers:'careers',plc:'plc-hmi',scada:'scada-reporting',panels:'control-panels',vision:'machine-vision',hardware:'industrial-hardware',retrofit:'retrofits',faq:'contact.html#faq'};
    function route(){
      const hash=location.hash.slice(1);
      if(Object.prototype.hasOwnProperty.call(legacy,hash)) location.replace(legacy[hash]+(hash==='faq'?'':'.html'));
    }
    route();
    addEventListener('hashchange',route);
    const pictures=all('.gallery figure');
    let index=0, start;
    function move(direction) {
      index=(index+direction+pictures.length)%pictures.length;
      pictures.forEach((p,i)=>{ p.hidden=i!==index; });
    }
    $('#previous').onclick=()=>move(-1);
    $('#next').onclick=()=>move(1);
    gallery.addEventListener('keydown',e=>{
      if (['ArrowRight','ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        move(e.key==='ArrowRight'?1:-1);
      }
    });
    gallery.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
    gallery.addEventListener('touchend',e=>{
      if(!start) return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>58&&Math.abs(dx)>2*Math.abs(dy))move(dx>0?-1:1);
      start=null;
    },{passive:true});
  }
  const picker=$('#sector-select');
  if(picker) {
    const tabs=all('.sector-tabs a'), panes=all('.sector');
    function select(hash) {
      const id=panes.some(p=>p.id===hash)?hash:panes[0].id;
      panes.forEach(p=>{p.hidden=p.id!==id});
      tabs.forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
      picker.value=id;
    }
    function navigate(id) {
      if(id!==location.hash.slice(1)) history.pushState(null,'','#'+id);
      select(id);
    }
    tabs.forEach(a=>a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey) return;
      e.preventDefault(); navigate(a.hash.slice(1));
    }));
    picker.addEventListener('change',()=>navigate(picker.value));
    addEventListener('popstate',()=>select(location.hash.slice(1)));
    select(location.hash.slice(1));
  }
  const stages=all('.service-steps details'), photos=all('.service-images>div');
  stages.forEach((stage,i)=>{
    stage.addEventListener('toggle',()=>{
      if(stage.open) {
        stages.forEach(other=>{if(stage!==other) other.open=false;});
        photos.forEach((img,j)=>{ img.hidden=j!==i; });
      }
    });
    if(location.hash==='#'+stage.id) stage.open=true;
  });
})();
