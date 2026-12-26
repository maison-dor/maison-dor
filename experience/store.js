// Reveal the player after its first frame, or restore the original gallery on failure.
import {fragrances,findScent} from './catalog.js';

const story=new URL('./',import.meta.url);
const home=new URL('../',story);
let current=null,styles=null;
const failed=new WeakSet();

function send(film,type,detail){
  film.frame.contentWindow?.postMessage({type,...detail},location.origin);
}
function visibility(film){
  send(film,'maison-visible',{visible:film.inView&&film.host.classList.contains('dar-film-on')});
}
function linkScent(film,item){
  film.item=item;
  film.frame.title=film.en?item.name+' interactive fragrance':'عرض '+item.nameAr+' التفاعلي';
  if(film.carousel){
    film.link.href=new URL('product/'+item.slug+'/',home);
    film.link.firstChild.textContent=film.en?item.name:item.nameAr;
  }
}
function stepButton(film,label,mark,step){
  const b=document.createElement('button');
  b.type='button';b.setAttribute('aria-label',label);b.textContent=mark;
  b.onclick=()=>{
    const buttons=film.host.querySelectorAll('[role=tab]');
    const idx=[...buttons].findIndex(t=>t.getAttribute('aria-selected')==='true');
    buttons[(idx+step+buttons.length)%buttons.length]?.click();
  };
  return b;
}
function fail(host){
  failed.add(host);
  host.classList.add('dar-film-failed');
}
function release(film,unavailable=false){
  if(unavailable)fail(film.host);
  clearTimeout(film.timeout);
  film.observer.disconnect();
  film.host.classList.remove('dar-film-on','dar-film-off','dar-film-loading');
  film.frame.remove();film.controls.remove();
  if(current===film)current=null;
}
function mount(host,item,carousel,en){
  const frame=document.createElement('iframe');
  frame.className='dar-inline-film'+(carousel?' dar-collection':'');
  frame.src=story.href+'?embedded&notes=2&scent='+item.slug+(carousel?'&collection':'')+(en?'&en':'');
  frame.setAttribute('allow','autoplay');
  const controls=document.createElement('div');
  controls.className='dar-film-controls';
  const film={host,frame,controls,carousel,item,en,inView:false,loaded:false};
  if(carousel){
    host.id='fragrances';
    const link=film.link=document.createElement('a');
    const details=document.createElement('small');
    details.textContent=en?'Details':'تفاصيل العطر';
    link.append(document.createTextNode(''),details);
    controls.append(stepButton(film,en?'Previous perfume':'العطر السابق','›',-1),link,
      stepButton(film,en?'Next perfume':'العطر التالي','‹',1));
  }else{
    const label=document.createElement('span'),toggle=document.createElement('button');
    label.textContent=en?item.name:item.nameAr;
    const photo=en?'View photo':'الصورة الأصلية';
    toggle.type='button';toggle.textContent=photo;
    controls.append(label,toggle);
    toggle.onclick=()=>{
      const show=host.classList.toggle('dar-film-on');
      host.classList.toggle('dar-film-off',!show);
      toggle.textContent=show?photo:(en?'Watch the film':'عرض العطر المتحرّك');
      visibility(film);
    };
  }
  linkScent(film,item);
  current=film;
  host.classList.add('dar-film-loading');
  film.observer=new IntersectionObserver(([entry])=>{
    film.inView=entry.intersectionRatio>=.18;
    visibility(film);
  },{threshold:[0,.18,.5]});
  film.timeout=setTimeout(()=>release(film,true),25000);
  host.prepend(frame);
  frame.after(controls);
  film.observer.observe(frame);
}

window.addEventListener('message',e=>{
  const film=current;
  if(!film||e.origin!==location.origin||e.source!==film.frame.contentWindow)return;
  if(e.data?.type==='maison-unavailable'){release(film,true);return}
  if(e.data?.type!=='maison-showing')return;
  if(!film.loaded){
    clearTimeout(film.timeout);
    film.loaded=true;
    film.host.classList.replace('dar-film-loading','dar-film-on');
    if(film.carousel&&location.hash==='#fragrances'){
      requestAnimationFrame(()=>film.host.scrollIntoView({block:'center',behavior:'instant'}));
    }
    visibility(film);
    if(film.item.slug!==e.data.slug)send(film,'maison-select',{slug:film.item.slug});
    return;
  }
  if(!film.carousel)return;
  const item=findScent(e.data.slug);
  if(!item||film.item===item)return;
  linkScent(film,item);
  const tab=film.host.querySelectorAll('[role=tab]')[fragrances.indexOf(item)];
  if(tab?.getAttribute('aria-selected')!=='true')tab?.click();
});

function refresh(){
  const swap=document.querySelector('main .dar-hero-swap[data-hero-perfume]');
  const slug=location.pathname.match(/\/product\/([^/]+)\/?$/)?.[1];
  const item=findScent(swap?.dataset.heroPerfume||slug);
  const host=swap?.parentElement||(item&&document.querySelector('main .dar-interactive-photo')?.parentElement);
  const en=document.documentElement.lang==='en';
  if(current&&(current.host!==host||!current.frame.isConnected||!item||current.en!==en||(!swap&&current.item!==item))){
    release(current);
  }
  if(!host||failed.has(host)||!item)return;
  if(!('IntersectionObserver' in window)){fail(host);return}
  if(!host.querySelector('.dar-interactive-photo[data-gallery-ready]'))return;
  if(!styles){
    styles=document.createElement('link');styles.rel='stylesheet';styles.href=new URL('store.css',story);
    styles.onload=refresh;
    styles.onerror=()=>{styles=null;fail(host)};
    document.head.append(styles);
  }
  if(!styles.sheet)return;
  if(!current)mount(host,item,!!swap,en);
  else if(swap&&current.item!==item){
    linkScent(current,item);
    send(current,'maison-select',{slug:item.slug});
  }
}

// Next can switch routes without a full document load.
let scheduled=false;
function schedule(){
  if(scheduled)return;
  scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;refresh()});
}
function start(){
  schedule();
  new MutationObserver(schedule).observe(document.documentElement,
    {childList:true,subtree:true,attributes:true,attributeFilter:['data-hero-perfume','data-gallery-ready','lang']});
}
start();
