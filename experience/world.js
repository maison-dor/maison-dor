import * as T from './vendor/three.module.min.js';
import {makeBottle} from './flacon.js';
import {atmosphere,iceSurface,portal,shards,stardust} from './effects.js?notes=2';

export async function makeWorld(canvas,context,scent,previous){
  const renderer=previous?.renderer||new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const camera=new T.PerspectiveCamera(26,1,.1,80);
  const scene=new T.Scene();
  const {body,cap,fade,reflection,texture,neck}=await makeBottle(scent);
  scene.add(new T.HemisphereLight(0xfff7ec,0xc38d87,1.73));
  const light=new T.DirectionalLight(0xfff1cf,2.29);
  light.position.set(1,2,3);scene.add(light);
  scene.add(body,reflection);
  const cloud=stardust(body,innerWidth<700,scent);
  const {shadow,stage}=iceSurface(scene);
  const snow=atmosphere(scene,scent),crystals=shards(scene),tunnel=portal(scene,scent);
  const size=new T.Vector2();
  let ratio,screenWidth,scale,baseY,portrait;
  function resize(){
    const width=innerWidth,height=innerHeight;
    portrait=width<=height||document.documentElement.classList.contains('embedded');
    ratio=Math.min(devicePixelRatio,2,Math.sqrt(2350000/(width*height)));
    renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    renderer.getDrawingBufferSize(size);
    camera.aspect=width/height;
    camera.position.set(0,.64,11.3);
    camera.lookAt(0,0,0);camera.updateProjectionMatrix();
    screenWidth=5.22*camera.aspect;
    const wide=['damascus-rose','qamar-al-dar'].includes(scent.slug);
    scale=portrait?Math.min(.768,camera.aspect*(wide?1.25:1.49)):Math.min(1,camera.aspect*(wide ? .51 : .631));
    baseY=portrait?-.34:.10;
  }
  resize();
  function dispose(){
    texture.dispose();
    const resources=new Set();
    scene.traverse(o=>{if(o.material)resources.add(o.material);if(o.geometry)resources.add(o.geometry)});
    for(const r of resources)r.dispose();
    scene.clear();
  }
  return {resize,dispose,renderer,render(frame){
    const {t,time,pointer,turn,lift,roll,air,flight,dissolve,scatter,gate,progress,studio}=frame;
    const spin=Math.PI*2*(frame.spin1+frame.spin2)*(scent.emblem==='rose'?-1:1);
    const rest=-.18+.055*Math.sin(time*.6)+pointer.x*.11;
    const zoom=scale*(1-lift*.235+.116*air-.49*gate-.09*studio);
    body.scale.setScalar(zoom);
    body.position.set(0,baseY+lift*(portrait?.035:.09)+air*.065+Math.sin(time*1.54)*.054*lift,0);
    body.rotation.set(lift*(.18*Math.cos(8*t)-.086)+pointer.y*.052,rest+spin+turn,roll,'ZXY');
    cap.position.y=neck+flight*.39;
    if(scent.slug==='sarmada-amber')cap.rotation.y=flight*Math.PI;
    if(scent.slug==='layl-sarmada')cap.rotation.y=-flight*2.18;
    if(scent.slug==='bustan-al-sham')cap.rotation.z=-.26*flight;
    if(scent.slug==='ward-al-layl')cap.rotation.x=.35*flight;
    if(scent.slug==='crimson-lid'){
      cap.position.x=-flight*.57;
      cap.position.y+=flight*.06*Math.sin(46*t);
    }
    if(scent.emblem==='honey'){
      cap.position.x=flight*.856;cap.rotation.z=-.09-.7*flight;
    }
    if(scent.slug==='damascus-rose'){
      cap.position.y=neck+flight*.12;
      cap.children.at(-1).scale.x=1.29-.25*flight*Math.sin(13*t)**2;
    }
    fade.value=1-dissolve;
    body.children.forEach(o=>{
      if(!o.isPoints)o.visible=fade.value>.001;
      if(o.isLineSegments)o.material.opacity=fade.value*.48;
    });
    body.visible=gate<.995;
    cloud(time,Math.min(1,dissolve*1.62),scatter,size.y/703);
    // Mirror the same glass on the ice, fading the image as the flacon lifts off.
    const floor=baseY-1.58*scale;
    reflection.visible=lift<.81;
    if(reflection.visible){
      reflection.scale.set(zoom,-zoom,zoom);
      reflection.rotation.set(-body.rotation.x,body.rotation.y,-body.rotation.z,'ZXY');
      reflection.position.y=2*floor-body.position.y;
      for(const child of reflection.children)child.material.uniforms.fade.value=Math.max(0,1-lift*1.5);
    }
    shadow.position.set(-scale*.1,floor,.05);
    shadow.scale.setScalar(scale*(1+lift*.28));
    shadow.material.uniforms.amount.value=(1-.84*lift)*(1-air);
    stage.visible=studio>.001;stage.position.y=baseY-scale*1.66;
    stage.scale.setScalar(scale);
    stage.material.uniforms.amount.value=studio;
    crystals(time,t,frame.ice);
    tunnel(time,progress,gate);
    snow(time,screenWidth,Math.min(2,size.y/810),gate);
    renderer.render(scene,camera);
  }};
}
