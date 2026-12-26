import {design} from './designs.js';
import {defaultScent} from './catalog.js';
import * as T from './vendor/three.module.min.js';

const vertexShader = `
  varying vec3 p, n, v, localView;
  varying vec2 tex;
  void main(){
    p=position;
    tex=uv;
    n=normalize(mat3(modelMatrix)*normal);
    vec4 world=modelMatrix*vec4(position,1.);
    v=cameraPosition-world.xyz;
    localView=normalize(v*mat3(modelMatrix));
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;

const surface = `
  varying vec3 p,n,v,localView;
  varying vec2 tex;
  uniform float fade,mirror;
  float g(float x, float w){return exp(-pow(abs(x/w),2.));}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.545);}
  float strip(float x,float w,float b){return 1.-smoothstep(w,w+b,abs(x));}
  vec3 studio(vec3 r){
    float a=atan(r.x,r.z);
    float h=r.y;
    vec3 sky=mix(vec3(.18,.22,.33),vec3(1.,.945,.83),smoothstep(-.4,.5,h));
    sky+=vec3(.26,.26,.26)*g(h+.37,.19);
    sky*=1.-.84*strip(h+.18,.018,.024);
    sky+=.34*g(h-.13,.14);
    float soft=strip(a+.84,.235,.08)+strip(a-1.42,.34,.06)+strip(a-.38,.05,.08);
    float sharp=strip(a+.48,.027,.02)+strip(a+1.23,.045,.02)+strip(a-1.,.02,.024)+strip(a-2.37,.18,.04);
    sky*=.2+.65*smoothstep(-1.,1.,sin(a*4.+h*1.6));
    sky*=1.-.89*strip(a+.2,.08,.2);
    sky+=vec3(1.16,1.16,1.25)*soft*(.6+.4*smoothstep(-.8,.4,h));
    sky+=vec3(1.6,1.4,1.2)*sharp;
    sky+=vec3(3.,2.8,2.1)*g(a-2.1,.19)*g(h-.4,.2);
    return mix(sky,vec3(.96,.95,1.),smoothstep(.87,1.,abs(h)));
  }
  void finish(vec3 color){
    if(mirror<.5 && fade<1. && hash(floor(gl_FragCoord.xy*.66))>fade) discard;
    if(mirror>0.){
      float a=fade*.27*(1.-smoothstep(-1.07,.015,p.y));
      gl_FragColor=vec4(mix(color,vec3(.69,.73,.8),.19),a);
    }else{
      gl_FragColor=vec4(color,1.);
    }
  }`;

const glass = surface + `
  uniform vec3 tint; uniform float custom;
  void main(){
    vec3 V=normalize(v), N=normalize(n), L=normalize(localView);
    vec2 face=vec2(p.x,p.y);
    float x=abs(face.x),y=face.y,z=abs(p.z);
    vec2 f=vec2(x,y);
    // Moulded bevels refract the edges of a recessed golden reservoir.
    vec3 r=reflect(-V,N);
    float fres=pow(1.-abs(dot(N,V)),2.);
    float rib=smoothstep(.70,.86,x)*smoothstep(.46,.555,z);
    float side=1.-smoothstep(.485,.565,z);
    float cut=mix(p.x,p.z,side);
    float groove=sin(cut*121.);
    vec3 R=normalize(r+vec3(.11*groove*max(rib,side),.012*sin(p.x*11.+p.y),.004));
    vec3 env=studio(R);
    vec2 inner=vec2(p.x,y)-L.xy*.104;
    float u=abs(inner.x);
    vec2 b=abs(inner-vec2(0.,.04))-vec2(.735,.755);
    float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.185;
    float ly=inner.y;
    float edge=max(x/.984,z/.606);
    float fill=1.-smoothstep(.727,.742,ly+.002*sin(x*17.));
    float dark=g(d+.018,.025);
    float shine=g(d+.066,.018);
    float foot=g(y+.986,.038);
    vec3 glassCol=mix(vec3(.39,.46,.57),vec3(1.,.988,.942),.42+.5*sin(38.*y+5.*p.x)*smoothstep(.73,1.12,abs(y)));
    glassCol+=.13*env+.09;
    glassCol*=1.-.45*g(d-.02,.02)-.42*foot;
    glassCol+=.38*g(y+1.03,.024)+.55*g(y+.923,.018);
    glassCol+=.34*g(y-.97,.026);
    glassCol-=.38*g(y-1.013,.028);
    glassCol-=.43*g(y-1.047,.015)*strip(x,.28,.05);
    float light=.29+.55*g(ly+.48,.68)+.17*inner.x+.31*g(ly+.79,.09);
    vec3 liquid=mix(vec3(.65,.32,.073),vec3(1.02,.809,.45),light);
    if(custom>.5)liquid=mix(.39*tint,tint+.225*vec3(.85,1.,.96),light);
    liquid+=vec3(.17,.14,.12)*g(inner.x-.4,.29);
    liquid*=1.-.23*g(u-.830,.07)-.31*dark;
    liquid+=shine*vec3(.4,.36,.19);
    liquid-=vec3(.08,.14,.19)*g(u-.72,.025);
    liquid+=vec3(.25,.22,.12)*g(u-.667,.03);
    liquid+=vec3(.16,.18,.16)*g(ly+.815,.022);
    liquid-=vec3(.21,.17,.1)*g(ly-.705,.022);
    liquid+=vec3(.21,.20,.14)*g(ly-.72,.008);
    // Dip tube and meniscus, visible through the shoulders and heel.
    float tube=inner.x+.24*L.x-(1.-ly)*.065;
    liquid*=1.-.17*g(tube,.007);
    liquid+=.135*g(tube-.014,.01);
    vec3 inside=mix(vec3(.858,.831,.794)+.065*env,liquid,fill);
    inside-=.32*g(ly-.8,.1)*g(inner.x,.29)*(1.-fill);
    inside-=.34*g(d,.013);
    vec3 col=mix(inside,glassCol,smoothstep(-.001,.008,d));
    float facets=max(rib,side);
    vec3 crystal=mix(vec3(.72,.49,.28),vec3(1.,.855,.64),.5+.5*groove);
    if(custom>.5)crystal=mix(crystal,tint*(.9+.24*groove),.69);
    crystal=mix(crystal,vec3(.8,.83,.88),smoothstep(.82,.99,abs(ly)));
    crystal*=.68+.21*groove+.16*sin(cut*48.);
    crystal+=.27*env+.24*strip(groove,.1,.13);
    col=mix(col,crystal,facets*.86);
    float rim=max(smoothstep(.93,1.05,x),smoothstep(.988,1.065,abs(y)));
    col=mix(col,col*.44+env*.65,max(rim*.88,fres));
    col+=.086*env;
    col-=smoothstep(.825,.99,abs(ly))*vec3(.096,.084,.057);
    col-=.14*strip(x,.71,.028)*g(ly+.55,.083);
    col-=.22*g(y+.985,.01);
    col+=.18*g(y+.855,.016);
    col+=.055*sin(18.*inner.x+ly*5.2)*smoothstep(.6,.9,u);
    col+=vec3(.11,.132,.16)*g(x-.568,.045)*g(ly-.61,.17);
    col-=vec3(.066,.05,.024)*g(ly-.83,.079)*g(x-.63,.172);
    col*=1.-.39*g(x-1.014,.009)-.33*g(x-.969,.011);
    col+=.55*g(x-.94,.008)+.47*g(x-.997,.01);
    col+=.64*g(y-1.029,.007)+.44*g(y+.949,.008);
    col+=vec3(.33,.31,.26)*g(inner.x-.5,.19)*g(ly-.88,.036);
    finish(col);
  }`;

const gold = surface + `
  uniform float knurl;
  void main(){
    vec3 V=normalize(v),N=normalize(n);
    float phi=atan(p.x,p.z);
    float flutes=sin(phi*116.);
    float grip=knurl*strip(p.y-.205,.128,.006);
    vec3 R=reflect(-V,N);
    vec3 e=studio(normalize(R+grip*.135*flutes*vec3(N.z,0.,-N.x)));
    vec3 base=vec3(.09,.052,.025)+e*vec3(.92,.675,.363);
    base+=max(0.,e.r-.78)*vec3(.18,.23,.33);
    float a=atan(R.x,R.z);
    base+=vec3(.41,.28,.095)*g(a+.06,.44);
    base+=.14*vec3(1.,.86,.55)*g(a+1.55,.3);
    base*=1.-grip*(.1+.19*flutes);
    base+=.16*grip*g(flutes+.89,.21);
    base*=.94+.04*sin(phi*6.);
    base=1.09*(1.-exp(-1.8*base));
    base*=1.-grip*.16*max(0.,flutes);
    base+=hash(floor(gl_FragCoord.xy))*.034;
    finish(base);
  }`;

const plate = surface + `
  uniform sampler2D label; uniform float scheme;
  void main(){
    vec4 paper=texture2D(label,tex);
    vec2 edge=min(tex,1.-tex);
    float line=min(edge.x*1.39,edge.y*1.17);
    vec3 metal=vec3(.87,.64,.325)*(.93+.54*sin(12.*tex.x+tex.y*6.));
    vec3 reflectance=studio(reflect(-normalize(v),normalize(n)));
    vec3 c=paper.rgb*(.928+.083*tex.x)+.026*reflectance;
    c+=.018*hash(gl_FragCoord.xy);
    c=mix(metal,c,smoothstep(.012,.017,line));
    c*=.64+.36*smoothstep(0.,.004,line);
    if(scheme>0.5){
      float ink=1.-smoothstep(.23,.9,paper.r);
      if(scheme<1.5)c=mix(vec3(.094,.079,.1)+reflectance*.037,vec3(1.,.822,.523),max(ink,1.-smoothstep(.02,.031,line)));
      else if(scheme<2.5){if(ink<.21||line<.08)discard;c=vec3(.12,.1,.078);}
      else c=mix(metal+vec3(.06,.08,.11),vec3(.156,.093,.029),ink);
    }
    finish(c);
  }`;

// Mirror-polished metal, carved brass, blown glass, woven enamel and spun silk.
const finish = surface + `
  uniform vec3 tone;
  uniform float kind;
  void main(){
    vec3 V=normalize(v),N=normalize(n);
    vec3 r=reflect(-V,N);
    float edge=pow(1.-abs(dot(N,V)),2.);
    float phi=atan(p.x,p.z);
    float groove=sin(phi*57.+p.y*46.)*sin(phi*57.-p.y*46.);
    vec3 env=studio(r);
    vec3 color= .117*tone+tone*env*.89+max(env-1.,0.)*.36;
    if(kind>.5 && kind<1.5){
      float relief=sin(phi*28.+p.y*16.)*cos(phi*28.-p.y*16.);
      color=mix(color,tone,.39)+relief*.098+g(relief-.52,.088)*.16-.08*g(relief-.38,.05);
    }
    if(kind>1.5 && kind<2.5){
      float h=tex.y;
      float line=sin(phi*6.+p.y*1.13);
      float light=.15+.65*pow(max(0.,1.-h),1.5)+.19*line;
      color=tone*(light+.12)+env*(.16+.36*edge);
      color+=g(h-.1,.033)*tone*.53+g(h-.815,.009)*vec3(.32,.23,.19);
      color+=.135*vec3(1.,.878,.745)*g(sin(phi*2.+.1),.29);
      color-=g(h-.783,.037)*.139;
      color+=.39*edge;
    }
    if(kind>2.5 && kind<3.5){
      float pattern=sin((p.x+p.y)*131.)*sin((p.x-p.y)*131.);
      float diff=.69+.26*max(0.,dot(N,normalize(vec3(.8,.91,.63))));
      color=tone*(diff+.108*pattern)+.052*env+.25*edge;
    }
    if(kind>3.5 && kind<4.5){
      color=tone*(.73+.19*groove+.31*pow(abs(dot(N,V)),2.))+.156*env;
      color-=.24*g(groove-.69,.24);
    }
    if(kind>4.5){
      color=tone*(.865+.123*dot(N,normalize(vec3(-.5,.65,.41))))+hash(gl_FragCoord.xy)*.062+edge*.121;
    }
    finish(color);
  }`;

const crystal = surface + `
  varying vec3 bary;
  void main(){
    vec3 V=normalize(v),N=normalize(n);
    vec3 base=normalize(p),R=reflect(-V,N);
    float rim=pow(1.-abs(dot(V,normalize(p))),2.);
    vec3 env=studio(R);
    float d=min(min(bary.x,bary.y),bary.z);
    float h=sin(11.*R.y+7.*R.x+1.6*sin(p.x*6.));
    vec3 juice=mix(vec3(.19,.058,.11),vec3(.928,.668,.642),.51+.4*h);
    vec3 c=juice*(.49+.16*base.y)+env*vec3(.51,.404,.425);
    c+=vec3(.243,.178,.17)*smoothstep(.28,.7,cos((p.z+.31*p.y+R.x)*9.6));
    c+=.11*rim;
    c+=g(d,.022)*(.375+.27*sin(R.y*12.))-.125*g(d-.051,.026);
    c+=.36*g(min(min(bary.x,bary.y),bary.z),.009);
    finish(c);
  }`;

function material(fragmentShader,fade,uniforms={}){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{fade,mirror:{value:0},...uniforms}});
}

function crystalGeometry(corner=.222) {
  const vertices=[], indices=[], corners=12;
  const rings=[
    [-1.08,.165],[-1.077,.129],[-1.065,.09],[-1.047,.057],[-1.01,.018],[-.968,.003],[-.94,0],
    [.86,0],[.904,.004],[.96,.023],[1.008,.06],[1.042,.118],[1.065,.178],[1.075,.227],
    [1.08,.31],[1.094,.42]
  ];
  const stride=4*(corners+1);
  for(const [j,[y,inset]] of rings.entries()){
    const radius=Math.max(.045,corner-inset*.82);
    for(let k=0;k<4;k++){
      const X=(1.055-inset-radius)*(k===0||k===3?1:-1);
      const Z=(.588-inset-radius)*(k<2?1:-1);
      for(let l=0;l<=corners;l++){
        const a=(k+l/corners)*Math.PI/2;
        vertices.push(X+radius*Math.cos(a),y,Z+radius*Math.sin(a));
        if(!j)continue;
        const i=j*stride+k*(corners+1)+l, next=j*stride+(i+1)%stride;
        indices.push(i-stride,i,next,next,next-stride,i-stride);
      }
    }
  }
  const last=(rings.length-1)*stride;
  for(let i=1;i<stride-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  // Preserve the polished, flat front between the shoulder and lower bevel.
  const normals=geo.attributes.normal;
  for(let i=0;i<normals.count;i++){
    const j=i%stride;
    if(j===corners||j===corners+1||j===stride-corners-2||j===stride-corners-1){
      normals.setX(i,0);
    }
  }
  geo.normalizeNormals();
  return geo;
}

async function labelTexture(scent){
  const logo=new Image();
  logo.src=new URL('assets/monogram.svg',import.meta.url);
  await Promise.all([logo.decode(),document.fonts.load('600 96px House')]);
  const c=document.createElement('canvas');c.width=1080;c.height=912;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fff9eb';ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#9e6d34';
  for(const [pad,width] of [[34,4],[45,1.5]]){
    ctx.lineWidth=width;ctx.strokeRect(pad,pad,c.width-2*pad,c.height-2*pad);
  }
  ctx.drawImage(logo,438,87,204,224);
  ctx.textAlign='center';ctx.fillStyle='#342312';
  ctx.font='600 116px House,serif';ctx.letterSpacing='4px';
  ctx.fillText('MAISON D’OR',540,454);
  ctx.fillStyle='#967141';ctx.fillRect(452,517,176,3);
  ctx.font='500 93px House,serif';ctx.fillStyle='#67401e';ctx.letterSpacing='1px';
  ctx.transform(1,0,-.17,1,112,0);
  ctx.fillText(scent.name,540,656,920);
  ctx.resetTransform();ctx.fillStyle='#402710';ctx.font='500 35px Arial';ctx.letterSpacing='10px';
  ctx.fillText(scent.concentration.toUpperCase(),540,782,862);
  const texture=new T.CanvasTexture(c);
  texture.anisotropy=4;
  return texture;
}

export async function makeBottle(scent=defaultScent){
  const body=new T.Group(),cap=new T.Group(),fade={value:1};
  const add=(parent,geometry,mat,y,z=0)=>{
    const mesh=new T.Mesh(geometry,mat);mesh.position.set(0,y,z);parent.add(mesh);return mesh;
  };
  const texture=await labelTexture(scent);
  if(scent!==defaultScent){
    design(scent,{body,cap,fade,add,material,texture,glass,finish,plate,crystal,box:crystalGeometry});
    body.add(cap);
  }else{
  add(body,crystalGeometry(),material(glass,fade,{custom:{value:0},tint:{value:new T.Vector3(1,.7,.4)}}),-.5);
  add(body,new T.PlaneGeometry(1.375,1.16),material(plate,fade,{label:{value:texture},scheme:{value:0}}),-.432,.594);
  const lathe=(parent,profile,y,knurl=0)=>add(parent,
    new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),112),
    material(gold,fade,{knurl:{value:knurl}}),y);
  lathe(body,[[.001,0],[.312,0],[.342,.015],[.342,.04],[.327,.055],[.292,.063],[.28,.074],
    [.28,.095],[.286,.103],[.286,.222],[.28,.23],[.28,.245],[.303,.254],[.303,.275],[.29,.29],[.001,.29]],.575);
  lathe(body,[[.001,0],[.203,0],[.217,.01],[.212,.06],[.173,.067],[.17,.23],[.16,.244],[.001,.244]],.865);
  cap.position.y=.87;body.add(cap);
  lathe(cap,[[.001,0],[.435,0],[.47,.012],[.483,.032],[.483,.052],[.49,.059],[.49,.071],[.484,.075],
    [.484,.335],[.49,.341],[.49,.356],[.478,.361],[.482,.391],[.48,.406],[.462,.42],[.44,.423],[.412,.427],
    [.405,.417],[.39,.42],[.37,.433],[.001,.438]],0,1);
  }
  const reflection=new T.Group();
  for(const mesh of body.children.slice(0,1)){
    const copy=mesh.clone();
    copy.material=mesh.material.clone();
    copy.material.uniforms.mirror.value=1;
    copy.material.transparent=true;copy.material.depthWrite=false;
    copy.renderOrder=-5;
    reflection.add(copy);
  }
  return {body,cap,fade,reflection,texture,neck:cap.position.y};
}
