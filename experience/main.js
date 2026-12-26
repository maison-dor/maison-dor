import {setIngredients,renderIngredients} from './ingredients.js';
import {fragrances,findScent,defaultScent} from './catalog.js';
const options=new URLSearchParams(location.search);
const carousel=options.has('collection');
let scent=findScent(options.get('scent'))||defaultScent;
const root=document.documentElement;
const embeddedParent=window.parent!==window;
let visible=!embeddedParent,loading=false,gl=null,queued=null,ready=false;
const duration=18;
function notify(){
  if(queued && scent!==queued)return;
  if(embeddedParent&&ready)parent.postMessage({type:'maison-showing',slug:scent.slug},location.origin);
}
const embed=root.classList.contains('embedded');
let localProgress=0;
const seekTo=x=>{if(embed)localProgress=x;else scrollTo(0,x*length())};
const get=id=>document.getElementById(id);
const play=get('play'),info=get('info'),sound=get('sound'),next=get('next');
const dialog=document.querySelector('dialog'),range=get('progress'),view=get('view');
const copies=[...document.querySelectorAll('.copy')],chapters=[...document.querySelectorAll('#chapters button')];
const stops=[0,.287,.479,.742,1];
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let time=0,t=0,last=0,target=0,playing=false,seek=null,chapter=-1,end=false,rot=0,yaw=0;
let dragging=null,engine,rotationReset=0;
const pointer={x:0,y:0},cursor={x:0,y:0};
function displayScent(){
  const {name,nameAr,notes,notesAr,slug,background,concentration,descAr}=scent;
  document.title=nameAr+' | عطور ميزن دور';
  root.dataset.scent=slug;
  setIngredients(scent);
  root.classList.toggle('themed',!!background);
  if(!background){
    const source=get('alps').querySelector('source'),img=get('alps').querySelector('img');
    if(!img.hasAttribute('src')){
      source.srcset=source.dataset.srcset;
      img.src=img.dataset.src;
    }
  }
  root.style.setProperty('--accent',scent.light);
  root.style.setProperty('--dark',scent.shadow);
  root.style.setProperty('--photo',background?'url("assets/notes/'+background+'.jpg")':'none');
  const route='../product/'+slug+'/';
  const brand=document.querySelector('.brand');
  brand.href=carousel?'../#fragrances':route;
  brand.setAttribute('aria-label',carousel?'العودة إلى واجهة العطور':'صفحة '+nameAr);
  document.querySelector('.shop').href=route;
  get('expand').href='./?play&scent='+slug+(carousel?'&collection':'');
  get('stage').setAttribute('aria-label','تجربة عطر '+nameAr);
  view.setAttribute('aria-label','زجاجة '+nameAr+'، اسحب أفقياً لتدويرها');
  get('fragrance').textContent=nameAr;
  dialog.querySelector('.desc').textContent=descAr;
  dialog.querySelector('.eng').textContent=concentration;
  copies[0].querySelector('.over').textContent=concentration.toUpperCase();
  copies.forEach((copy,i)=>{
    const ar=i?notesAr[i-1]:nameAr;
    copy.querySelector('h1,h2').textContent=ar;
    copy.querySelector('.eng').textContent=i?notes[i-1]:name;
    if(i)chapters[i].setAttribute('aria-label',ar);
  });
  notify();
}
const length=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);

function keyframes(t){
  const ease=(a,b)=>smooth(a,b,t),pulse=(a,b,c,d)=>ease(a,b)-ease(c,d);
  const intro=pulse(.015,.194,.843,.997);
  const air=pulse(.14,.258,.86,.98);
  const gate=pulse(.358,.422,.537,.58);
  const flare=pulse(.176,.206,.206,.252)*.68+pulse(.514,.562,.562,.62)*.95+pulse(.842,.9,.9,.947)*.92;
  return {time,t,pointer,turn:rot,lift:intro,air,gate,flare,
    spin1:ease(.102,.298),spin2:ease(.618,.873),
    roll:-pulse(.154,.262,.312,.423)*.25+pulse(.626,.734,.80,.884)*.12,
    ice:pulse(.18,.263,.335,.415),flight:pulse(.115,.227,.332,.405),
    progress:ease(.376,.577),studio:pulse(.525,.603,.835,.911),
    dissolve:pulse(.563,.662,.793,.879),scatter:pulse(.652,.753,.754,.835)};
}
function titleState(frame){
  renderIngredients(t,time,smooth);
  const index=t<.19||t>=.901?0:t<.394?1:t<.562?2:3;
  if(index!==chapter){
    chapter=index;
    copies.forEach((v,i)=>{
      v.classList.toggle('active',i===chapter);
      v.setAttribute('aria-hidden',i!==chapter);
      if(i===chapter)chapters[i].setAttribute('aria-current','step');
      else chapters[i].removeAttribute('aria-current');
    });
  }
  const done=t>.997;
  if(end!==done){end=done;updatePlay()}
  const vars=document.documentElement.style;
  vars.setProperty('--air',frame.air);
  vars.setProperty('--progress',t*100+'%');
  const stop=stops.findIndex(v=>v>t);
  const section=stop<0?4:stop-1+(t-stops[stop-1])/(stops[stop]-stops[stop-1]);
  vars.setProperty('--chapter',Math.min(1,section/3)*100+'%');
  vars.setProperty('--gate',frame.gate);
  get('flash').style.opacity=reduce.matches?0:frame.flare;
  if(document.activeElement!==range||!range.matches(':active'))range.value=Math.round(t*1000);
}
function updatePlay(){
  const title=playing?'إيقاف مؤقت':end?'إعادة العرض':'تشغيل العرض';
  play.classList.toggle('playing',playing);
  play.classList.toggle('ended',end&&!playing);
  play.querySelector('.action').textContent=title;
  play.setAttribute('aria-label',title);
  next.querySelector('span').textContent=end?'العودة للبداية':'مرّر للاستكشاف';
  next.querySelector('svg').style.rotate=end?'180deg':'0deg';
}
function stop(){playing=false;seek=null;updatePlay()}
function jump(x){
  stop();
  if(reduce.matches){
    target=t=x;seekTo(x);return;
  }
  seek={from:t,to:x,start:performance.now(),duration:Math.min(2400,670+Math.abs(x-t)*1750)};
}
function toggle(){
  if(playing){stop();return}
  if(end){target=t=0;seekTo(0);end=false}
  seek=null;playing=true;last=performance.now();updatePlay();
}
function move(direction){
  const active=seek?.to??t;
  if(direction>0)jump(stops.find(v=>v>active+.015)??0);
  else jump(stops.slice().reverse().find(v=>v<active-.015)??0);
}
play.onclick=toggle;next.onclick=()=>move(1);
chapters.forEach((b,i)=>b.onclick=()=>jump(stops[i]));
range.oninput=()=>{stop();target=t=Number(range.value)/1000;seekTo(t)};
info.onclick=()=>{stop();dialog.showModal();document.documentElement.style.overflow='hidden'};
get('close').onclick=()=>dialog.close();
dialog.onclose=()=>document.documentElement.style.overflow='';
dialog.onclick=e=>{if(e.target===dialog){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
}};
window.addEventListener('keydown',e=>{
  if(dialog.open||e.target.matches('button,a,input'))return;
  if([' ','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key))e.preventDefault();
  if(e.key===' ')toggle();
  if(['ArrowDown','ArrowLeft','PageDown'].includes(e.key))move(1);
  if(['ArrowUp','ArrowRight','PageUp'].includes(e.key))move(-1);
  if(e.key==='Home')jump(0);
  if(e.key==='End')jump(1);
});
for(const event of ['wheel','touchstart'])window.addEventListener(event,e=>{
  if(e.target.closest?.('button,input,dialog')||embed)return;
  if(playing||seek)stop();
},{passive:true});
view.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  dragging={x:e.clientX,rot};view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove',e=>{
  if(dragging){if(Math.abs(e.clientX-dragging.x)<7)return;if(playing||seek)stop();yaw=dragging.rot+(e.clientX-dragging.x)*6/Math.min(innerWidth,850);return}
  if(e.pointerType==='mouse'&&!reduce.matches){cursor.x=e.clientX/innerWidth-.5;cursor.y=e.clientY/innerHeight-.5}
});
view.addEventListener('lostpointercapture',()=>{
  dragging=null;rotationReset=performance.now()+1650;
});
window.addEventListener('resize',()=>engine?.resize());
document.addEventListener('visibilitychange',()=>{
  last=0;
  syncAudio();
});

// A quiet ambient chord with slowly shifting harmonics, created only after an explicit tap.
function syncAudio(){
  if(!audioContext)return;
  if(!visible||document.hidden||sound.getAttribute('aria-pressed')!=='true')audioContext.suspend();
  else audioContext.resume();
}
let audioContext;
sound.onclick=async()=>{
  if(!audioContext){
    audioContext=new AudioContext();
    const out=audioContext.createGain();
    out.gain.value=.095;out.connect(audioContext.destination);
    [146.83,220,293.66,369.99,440,554.37,659.26,880].forEach((freq,i)=>{
      const tone=audioContext.createOscillator(),gain=audioContext.createGain();
      const depth=audioContext.createGain(),lfo=audioContext.createOscillator();
      tone.frequency.value=freq;gain.gain.value=.23/(1+i*.36);
      lfo.frequency.value=.064+.014*i;depth.gain.value=gain.gain.value*.91;
      lfo.connect(depth);depth.connect(gain.gain);
      tone.connect(gain);gain.connect(out);lfo.start();tone.start();
    });
  }
  const on=sound.getAttribute('aria-pressed')!=='true';
  await (on?audioContext.resume():audioContext.suspend());
  sound.setAttribute('aria-pressed',String(on));
  sound.setAttribute('aria-label',on?'كتم الصوت':'تشغيل الصوت');
};
let lastFrame='';
function animate(now){
  if(!visible||document.hidden||loading){last=0;requestAnimationFrame(animate);return}
  const dt=last?Math.min(.4,(now-last)/1000):0;
  last=now;
  if(playing){
    t=target=clamp(t+dt/duration);
    seekTo(t);
    if(t===1){
      if(carousel)select(fragrances[(fragrances.indexOf(scent)+1)%fragrances.length]).catch(showOriginal);
      else stop();
    }
  }else if(seek){
    const f=smooth(0,seek.duration,now-seek.start);
    t=target=seek.from+(seek.to-seek.from)*f;
    seekTo(t);
    if(f===1)seek=null;
  }else{
    target=embed?localProgress:clamp(scrollY/length());
    t+=(target-t)*(reduce.matches?1:1-Math.exp(-dt*8.5));
    if(Math.abs(target-t)<.00014)t=target;
  }
  if(!reduce.matches&&!dialog.open)time+=dt;
  const follow=1-Math.exp(-dt*8);
  pointer.x+=(cursor.x-pointer.x)*follow;pointer.y+=(cursor.y-pointer.y)*follow;
  if(!dragging&&now>rotationReset)yaw=Math.round(yaw/(2*Math.PI))*Math.PI*2;
  rot+=(yaw-rot)*(reduce.matches?1:follow);
  if((!reduce.matches&&!dialog.open)||lastFrame!==[t,rot,innerWidth,innerHeight].join()){
    const frame=keyframes(t);
    titleState(frame);
    engine.render(frame);
    lastFrame=[t,rot,innerWidth,innerHeight].join();
  }
  requestAnimationFrame(animate);
}

async function createEngine(item){
  if(gl){
    try{
      const {makeWorld}=await import('./world.js?notes=2');
      return await makeWorld(view,gl,item,engine);
    }catch(error){
      console.warn('Using lightweight perfume scene',error);
      gl=null;view.style.opacity=0;
    }
  }
  const {fallback}=await import('./fallback.js?notes=2');
  return await fallback(view,item);
}
async function select(item){
  if(!item)return;
  if(loading){queued=item;return}
  loading=true;
  root.classList.add('changing');
  const [updated]=await Promise.all([
    createEngine(item),reduce.matches?Promise.resolve():new Promise(done=>setTimeout(done,295))
  ]);
  engine?.dispose?.();
  engine=updated;engine.resize();
  scent=item;
  seek=dragging=null;
  target=t=localProgress=yaw=rot=0;
  chapter=-1;last=0;lastFrame='';end=false;
  seekTo(0);
  displayScent();
  playing=!reduce.matches;
  updatePlay();
  const frame=keyframes(0);
  titleState(frame);engine.render(frame);
  void root.offsetHeight;
  root.classList.remove('changing');
  loading=false;
  if(queued){const next=queued;queued=null;if(next!==scent)select(next).catch(showOriginal)}
}
window.addEventListener('message',e=>{
  if(!embeddedParent||e.origin!==location.origin||e.source!==parent)return;
  const data=e.data;
  if(data?.type==='maison-visible'){
    visible=data.visible;last=0;syncAudio();
  }
  if(carousel&&data?.type==='maison-select'){
    const item=findScent(data.slug);
    if(!ready)queued=item;
    else if(item!==scent||loading)select(item).catch(showOriginal);
  }
});
async function start(){
  displayScent();
  gl=view.getContext('webgl2',{alpha:true,antialias:true});
  engine=await createEngine(scent);
  ready=true;
  root.dataset.ready='true';
  if(!reduce.matches&&(embed||options.has('play')))playing=true;
  updatePlay();
  engine.render(keyframes(0));
  requestAnimationFrame(animate);
  view.addEventListener('webglcontextlost',async e=>{
    e.preventDefault();
    gl=null;
    if(!document.getElementById('flat-view')){
      const old=engine;
      engine=await createEngine(scent);
      old.dispose?.();
      lastFrame='';
    }
  });
  notify();
  if(queued){const next=queued;queued=null;if(next!==scent)select(next).catch(showOriginal)}
}
function showOriginal(){
  loading=false;
  root.classList.remove('changing');
  if(embeddedParent)parent.postMessage({type:'maison-unavailable'},location.origin);
  else document.querySelector('.shop').click();
}
start().catch(showOriginal);
