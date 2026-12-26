import {poster} from './catalog.js';
// Lightweight canvas alternative for in-app browsers without WebGL 2.
export async function fallback(view,scent){
  const canvas=document.getElementById('flat-view')||document.createElement('canvas');
  canvas.id='flat-view';
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  view.after(canvas);
  const ctx=canvas.getContext('2d');
  const bottle=new Image();bottle.src=poster(scent);
  const emblem=new Image();emblem.src='assets/motifs/'+scent.slug+'.webp';
  await Promise.all([bottle.decode(),emblem.decode()]);
  const sample=document.createElement('canvas');
  sample.width=88;sample.height=112;
  const sampler=sample.getContext('2d');
  sampler.drawImage(bottle,0,0,88,112);
  const pixels=sampler.getImageData(0,0,88,112).data;
  const resize=()=>{
    const r=Math.min(2,devicePixelRatio);
    canvas.width=innerWidth*r;canvas.height=innerHeight*r;
    ctx.setTransform(r,0,0,r,0,0);
  };
  resize();
  let seed=444;
  const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const dots=Array.from({length:4000},()=>[rand()-.5,rand()-.5,rand()*6.28,rand()]);
  return {resize,render(f){
    const W=innerWidth,H=innerHeight,portrait=W<=H||document.documentElement.classList.contains('embedded');
    const size=Math.min(W*.97,H*(portrait?.465:.61))*(1-f.lift*.2);
    ctx.clearRect(0,0,W,H);ctx.save();
    ctx.translate(W/2,H*(portrait?.58:.51)-f.lift*H*.035);
    ctx.fillStyle='#1b2b4a49';ctx.beginPath();
    ctx.ellipse(0,H*(portrait?.286:.28),size*.46,size*.043,0,0,Math.PI*2);ctx.fill();
    if(f.gate){
      ctx.save();ctx.globalAlpha=f.gate;
      for(let j=0;j<4;j++){
        const radius=size*.15*Math.pow(1.75,j+f.progress*3);
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
        ctx.lineWidth=radius*.11;ctx.strokeStyle=scent.light;ctx.shadowBlur=22;
        ctx.shadowColor='#fff';ctx.stroke();ctx.lineWidth=radius*.026;ctx.strokeStyle='#fff4c4';ctx.stroke();
      }
      const diameter=size*(.46+.36*f.progress);
      ctx.rotate(.12*Math.sin(f.time));
      ctx.shadowBlur=0;
      ctx.drawImage(emblem,-diameter/2,-diameter/2,diameter,diameter);
      ctx.restore();
    }
    ctx.rotate(f.roll+.064*Math.sin(f.time)*f.lift);
    ctx.save();ctx.globalAlpha=(1-f.dissolve)*(1-f.gate);
    ctx.scale(.68+.32*Math.cos(f.turn+(f.spin1+f.spin2)*Math.PI*4),1);
    ctx.drawImage(bottle,-size*.391,-size/2,size*.782,size);ctx.restore();
    if(f.dissolve){
      ctx.globalAlpha=f.dissolve;
      for(const [x,y,a,r] of dots){
        const pixel=4*(Math.floor((y+.5)*112)*88+Math.floor((x+.5)*88));
        if(pixels[pixel+3]<90)continue;
        ctx.fillStyle=y<-.22||r>.76?'#ffd09c':scent.light;
        ctx.fillRect((x*.782+f.scatter*Math.sin(a+f.time)*r*.36)*size,(y*.96+f.scatter*Math.cos(a+f.time)*r*.22)*size,1.9,1.9);
      }
    }
    ctx.restore();ctx.fillStyle='#fff9';
    for(let i=0;i<125;i++){
      const [x,y,a,r]=dots[i];ctx.fillRect((x+.5)*W+Math.sin(f.time+a)*16,((y+.5)*H+f.time*21*r)%H,r*3,r*3);
    }
  }};
}
