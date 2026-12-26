import {motif} from './motifs.js';
import * as T from './vendor/three.module.min.js';

const TAU=Math.PI*2;
let seed=2701;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const attr=(data,size)=>new T.Float32BufferAttribute(data,size);
const mesh=(parent,geometry,mat)=>{
  const o=new T.Mesh(geometry,mat);
  parent.add(o);return o;
};
const screenVertex=`
  varying vec2 coord;
  void main(){
    coord=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
function plane(parent,w,h,body){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{amount:{value:1}},
    vertexShader:screenVertex,fragmentShader:`varying vec2 coord;uniform float amount;
    void main(){vec2 c=coord;`+body+'}'
  });
  const result=mesh(parent,new T.PlaneGeometry(w,h),mat);
  result.renderOrder=-10;
  return result;
}

export function iceSurface(scene){
  const shadow=plane(scene,5.9,.76,`
    vec2 s=vec2(c.x*2.35-c.y*.87,c.y*1.72);
    float dark=.54*exp(-dot(s,s)*2.7)+.4*exp(-pow(abs(c.x*2.9),6.)-pow(abs(c.y*4.),2.));
    float glow=exp(-pow(abs((c.x+.39)*6.),2.)-pow(abs((c.y+.2)*8.),2.));
    gl_FragColor=vec4(mix(vec3(.09,.125,.23),vec3(1.,.75,.39),glow),amount*(dark+glow*.52));
  `);
  const stage=plane(scene,13,2.1,`
    float r=length(c);
    float disc=1.-smoothstep(.331,.334,r);
    float base=1.-smoothstep(.33,.333,length(c+vec2(0.,.132)));
    vec3 col=mix(vec3(.36,.43,.57),vec3(.99,.88,.71),c.x+.51);
    col+=.32*cos(44.*c.x)+.05*cos(135.*c.x);
    col=mix(col,vec3(.84,.856,.885)-.26*exp(-r*r*39.),disc);
    float line=exp(-pow(abs((r-.331)*156.),2.))+exp(-pow(abs((r-.309)*154.),2.))+
      .75*exp(-pow(abs((r-.391)*163.),2.))+.84*exp(-pow(abs((r-.62)*210.),2.))+
      .75*exp(-pow(abs((r-.648)*233.),2.));
    col=mix(col,vec3(.91,.892,.85),1.-max(base,disc));
    col+=vec3(.49,.49,.42)*line;
    gl_FragColor=vec4(col,amount*min(1.,max(base,disc)+line*.93+.27*exp(-2.6*r*r)));
  `);
  stage.renderOrder=-12;
  return {shadow,stage};
}

const iceMaterial=new T.ShaderMaterial({
  uniforms:{opacity:{value:1}},transparent:true,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
    varying vec3 normalV,eye,loc;
    void main(){
      loc=position;
      normalV=normalMatrix*normal;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      eye=-mv.xyz;gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader:`
    varying vec3 normalV,eye,loc;
    uniform float opacity;
    void main(){
      vec3 n=normalize(normalV);
      vec3 d=reflect(-normalize(eye),n);
      float rim=pow(1.-abs(dot(n,normalize(eye))),2.);
      float stripe=sin(d.x*7.+d.y*9.+d.z*3.2);
      vec3 col=mix(vec3(.335,.438,.57),vec3(.945,.965,1.),.55+.45*stripe);
      col+=vec3(.26,.177,.083)*smoothstep(.25,.55,d.x);
      col+=.44*rim;
      col+=.32*smoothstep(.86,.95,sin(d.x*16.+d.z*7.));
      col+=.067*sin(38.*loc.x+loc.y*6.);
      gl_FragColor=vec4(col,opacity*(.55+.42*rim));
    }`
});

export function shards(scene){
  const group=new T.Group();
  scene.add(group);
  const items=[];
  for(let i=0;i<34;i++){
    const vertex=[], n=6;
    const r=()=>.68+random()*.43;
    const ring=Array.from({length:n},(_,k)=>{
      const a=TAU*k/n;return [Math.cos(a)*r(),random()*.3,Math.sin(a)*r()];
    });
    const apex=[r()-.9,1.3+random(),r()-.9];
    for(let k=0;k<n;k++){
      const a=ring[k],b=ring[(k+1)%n];
      vertex.push(...a,...apex,...b,...b,0,-1.15,0,...a);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',attr(vertex,3));geo.computeVertexNormals();
    const rock=mesh(group,geo,iceMaterial);
    const scale=.035+random()**3*.165;
    rock.scale.set(scale,scale*1.9,scale);
    items.push({rock,angle:TAU*i/34,height:(random()-.5)*3.35,radius:1.55+random()*.66});
  }
  return (time,travel,amount)=>{
    group.visible=amount>.001;
    if(!group.visible)return;
    iceMaterial.uniforms.opacity.value=amount;
    for(const {rock,angle,height,radius} of items){
      const theta=angle+.13*time+travel*9;
      const r=radius+.9*(1-amount);
      rock.position.set(Math.cos(theta)*r,height+Math.cos(theta)*.28,Math.sin(theta)*r*.69);
      rock.rotation.set(theta,angle,theta*.77);
    }
  };
}

export function jasmine(){
  const flower=new T.Group();
  const petal=new T.PlaneGeometry(1,1,24,30);
  const position=petal.attributes.position;
  for(let i=0;i<position.count;i++){
    const u=position.getX(i)*2,v=position.getY(i)+.5;
    const w=Math.pow(Math.sin(v*Math.PI),.54)*(.22+.31*v);
    position.setXYZ(i,u*w+.105*v*v,.94*v+.04,
      .16*Math.sin(v*Math.PI)+w*(u*u*.29+u*.16)+.014*Math.cos(u*8)*v);
  }
  petal.computeVertexNormals();
  const ivory=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying vec3 n;
      varying vec2 coord;
      void main(){
        n=normalMatrix*normal;coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec2 coord;
      void main(){
        float x=coord.x-.5,y=coord.y;
        float shade=dot(normalize(n),normalize(vec3(.84,.72,.56)));
        float vein=.018*sin(x*78.+y*4.)+.025*sin(x*29.);
        vec3 white=mix(vec3(.66,.65,.68),vec3(1.09,1.06,1.01),.44+.61*shade);
        white+=vein+.08*y+.028*exp(-abs(x)*43.);
        vec3 base=mix(vec3(.62,.31,.05),vec3(1.,.797,.4),smoothstep(.0,.18,y));
        gl_FragColor=vec4(mix(base,white,smoothstep(.04,.38,y)),1.);
      }`
  });
  for(let i=0;i<7;i++){
    const leaf=mesh(flower,petal,ivory);
    leaf.rotation.set(.16+.11*Math.cos(i*3),-.06,i*TAU/7,'ZXY');
    leaf.scale.y=.94+.12*Math.sin(1.9*i);
  }
  const center=new T.MeshBasicMaterial({color:0xb76c18});
  const yellow=new T.MeshBasicMaterial({color:0xffcb55});
  const tip=new T.SphereGeometry(.033,9,7);
  const filament=new T.CylinderGeometry(.008,.015,.21,5);
  for(let i=0;i<17;i++){
    const a=2.4*i,r=Math.sqrt(i)*.041;
    const pos=new T.Vector3(r*Math.cos(a),r*Math.sin(a),.31-r*.45);
    const stem=mesh(flower,filament,yellow);
    stem.position.copy(pos).multiplyScalar(.64);
    stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),pos.clone().normalize());
    const stamen=mesh(flower,tip,i%3?center:yellow);
    stamen.position.copy(pos);stamen.scale.set(.74,1.31,1);stamen.rotation.z=a;
  }
  return flower;
}

export function portal(scene,scent){
  const root=new T.Group();
  scene.add(root);
  const ice=iceMaterial.clone(), gold=new T.MeshBasicMaterial({color:scent.light,transparent:true});
  const light=new T.MeshBasicMaterial({color:0xfff9d5,transparent:true});
  const bloom=motif(scent,jasmine);
  root.add(bloom);
  const rings=[];
  for(let i=0;i<4;i++){
    const ring=new T.Group();
    root.add(ring);rings.push(ring);
    const radius=2.06,parts=12;
    const arc=new T.TorusGeometry(radius,.177,14,24,TAU/parts-.021);
    for(let j=0;j<parts;j++){
      const piece=mesh(ring,arc,ice);
      piece.rotation.z=j*TAU/parts;
    }
    for(const [rad,width,mat] of [[1.86,.023,light],[1.82,.012,gold],[2.25,.016,gold],[2.31,.008,light]]){
      mesh(ring,new T.TorusGeometry(rad,width,6,144),mat);
    }
    const shine=plane(ring,5.96,5.96,`
      float r=length(c);
      float a=exp(-abs(r-.642)*19.)*.91+.75*exp(-abs(r-.67)*7.);
      gl_FragColor=vec4(1.,.9,.65,a*amount);
    `);
    shine.material.blending=T.AdditiveBlending;shine.renderOrder=3;
    ring.userData.glow=shine;
  }
  return (time,fraction,amount)=>{
    root.visible=amount>.001;
    if(!root.visible)return;
    bloom.rotation.set(.22*Math.cos(time*.5),.44*Math.sin(time*.7),.16*Math.sin(time*.8)+.4*(fraction-.5));
    bloom.scale.setScalar(.001+amount*amount*(.54+fraction*.53)*Math.min(1,innerWidth/innerHeight*1.67));
    bloom.position.y=innerWidth<=innerHeight?-.10:0;
    ice.uniforms.opacity.value=amount;gold.opacity=amount;light.opacity=amount;
    rings.forEach((ring,i)=>{
      ring.userData.glow.material.uniforms.amount.value=amount;
      ring.rotation.set((1.-fraction)*.56*Math.sin(i+fraction*7),.38*Math.cos(i*2+fraction*7),time*.14+fraction*3.2+i);
      ring.position.set(0,0,-4.-i*5.8+fraction*32.);
      ring.visible=ring.position.z<12.5;
    });
  };
}

// Select triangles in proportion to surface area so the point cloud follows the real bottle.
function samples(body,count,scent){
  const hue=new T.Color(scent.light).convertLinearToSRGB().toArray();
  const faces=[],positions=[],seeds=[],colors=[];
  let area=0;
  body.updateMatrixWorld(true);
  body.traverse(child=>{
    if(!child.isMesh)return;
    const {index,attributes:{position}}=child.geometry;
    const vertex=i=>new T.Vector3().fromBufferAttribute(position,index.getX(i)).applyMatrix4(child.matrixWorld);
    for(let i=0;i<index.count;i+=3){
      const tri=new T.Triangle(vertex(i),vertex(i+1),vertex(i+2));
      area+=tri.getArea();faces.push({tri,area});
    }
  });
  let k=0;
  for(let j=0;j<count;j++){
    const pick=(j+random())/count*area;
    while(faces[k].area<pick && k<faces.length-1)k++;
    const {a,b,c}=faces[k].tri;
    let u=random(),v=random();
    if(u+v>1){u=1-u;v=1-v}
    const q=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v);
    positions.push(...q.toArray());
    seeds.push(random(),random(),random());
    const clr=q.y>.55||random()<.19?[.944,.733,.411]:scent.background?hue:[.30,.398,.522];
    const l=random()*.48-.19;
    colors.push(...clr.map(value=>value+l));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',attr(positions,3));
  geo.setAttribute('seeds',attr(seeds,3));geo.setAttribute('tint',attr(colors,3));
  return geo;
}

export function stardust(body,small,scent){
  const uniforms={time:{value:0},scatter:{value:0},alpha:{value:0},size:{value:1}};
  const cloud=new T.Points(samples(body,small?16500:32000,scent),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,vertexShader:`
      attribute vec3 seeds,tint;
      uniform float time,scatter,size,alpha;
      varying vec4 color;
      void main(){
        vec3 p=position;
        float t=time*.67;
        float f=scatter;
        float k=smoothstep(.03,1.,min(1.,f*1.19-seeds.y*.48+p.y*.16));
        float a=atan(p.z,p.x)+k*(2.57+seeds.x*1.9+p.y*1.5+t*.34);
        float rad=length(p.xz)+k*(.19+.67*seeds.y+.35*sin(3.*p.y+t)+seeds.z*.17);
        p.xz=mix(p.xz,rad*vec2(cos(a),sin(a)),k);
        p.y+=k*(.52*sin(2.4*a+t+seeds.z*1.8)+.22*(seeds.x-.5));
        p+=k*vec3(sin(29.*seeds.z+t),sin(16.*seeds.y+t),sin(7.*seeds.x+t))*.124;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=size*(1.1+2.35*seeds.z)*11./-mv.z;
        float blink=pow(max(0.,cos(seeds.x*84.+t*4.)),16.);
        color=vec4(tint+blink*.59+.1*p.z,alpha*(.55+seeds.x*.45));
      }`,
    fragmentShader:`
      varying vec4 color;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(color.rgb,color.a*(1.-smoothstep(.23,.5,d)));
      }`
  }));
  cloud.frustumCulled=false;cloud.renderOrder=4;body.add(cloud);
  return (time,alpha,scatter,size)=>{
    cloud.visible=alpha>.001;
    uniforms.time.value=time;uniforms.scatter.value=scatter;uniforms.alpha.value=alpha;uniforms.size.value=size;
  };
}

// Curved jasmine petals. The different fall speeds and spin axes give the near field depth.
export function atmosphere(scene,scent){
  const petal=new T.PlaneGeometry(1,1,14,20);
  const pts=petal.attributes.position;
  for(let i=0;i<pts.count;i++){
    const u=pts.getX(i),v=pts.getY(i),w=Math.sqrt(1.-4.*v*v)*(.63+.38*v);
    pts.setXYZ(i,w*u,v,.39*u*u*w+.61*v*v+.13*v*u);
  }
  petal.computeVertexNormals();
  const silk=new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Color(scent.light).convertLinearToSRGB()},blend:{value:scent.background ? .74 : 0}},
    side:T.DoubleSide,
    vertexShader:`
      varying vec3 n;
      varying vec2 coord;
      void main(){
        n=normalMatrix*normal;coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec2 coord; uniform vec3 pigment; uniform float blend;
      void main(){
        vec3 N=normalize(n);
        float b=.5+.5*dot(faceforward(N,vec3(0.,0.,-1.),N),normalize(vec3(.84,.72,.3)));
        vec3 petal=mix(vec3(.66,.694,.78),vec3(1.18,1.108,.96),b);
        float base=pow(1.-coord.y,4.);
        petal=mix(petal,vec3(1.,.809,.414),base);
        petal+=.03*sin(31.*coord.x+coord.y*1.67);
        gl_FragColor=vec4(mix(petal,petal*pigment,blend),1.);
      }`
  });
  const drift=Array.from({length:32},(_,i)=>{
    const flower=mesh(scene,petal,silk);
    const z=random()*6.-2.5;
    flower.scale.setScalar((i%7===0?.34:.145)*(.64+.82*random()));
    return {flower,a:random()*TAU,z,start:random(),lane:(i%2?-1:1)*(.33+.91*random()),speed:.022+.044*random()};
  });
  const geometry=new T.BufferGeometry(),dots=[],params=[];
  for(let i=0;i<650;i++){
    dots.push(random()-.5,random()-.5,random()-.5);
    params.push(random(),random(),random());
  }
  geometry.setAttribute('position',attr(dots,3));geometry.setAttribute('seeds',attr(params,3));
  const uniforms={time:{value:0},ratio:{value:1},width:{value:1},strength:{value:0}};
  const dust=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float time,ratio,width,strength;
      attribute vec3 seeds;
      varying vec2 light;
      void main(){
        float phase=seeds.x*13.+time*(.25+seeds.y*.21);
        vec3 p=position*vec3(width*1.48,7.,8.);
        p.x+=sin(phase)*.34;
        p.y=mod(p.y-time*(.12+seeds.z*.31),7.)-3.5;
        p.z+=strength*seeds.y*3.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        light=vec2(.61+.39*sin(phase*4.),step(.94,seeds.z));
        gl_PointSize=ratio*(1.9+seeds.y*4.+light.y*15.)*(1.+p.z*.13);
      }`,
    fragmentShader:`
      varying vec2 light;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=exp(-dot(p,p)*(23.+182.*light.y));
        a+=light.y*exp(-abs(p.x*p.y)*284.-length(p)*4.4);
        gl_FragColor=vec4(1.,.98,.93,a*light.x);
      }`
  }));
  dust.frustumCulled=false;dust.renderOrder=5;scene.add(dust);
  return (time,width,ratio,wind)=>{
    uniforms.time.value=time;uniforms.ratio.value=ratio;uniforms.width.value=width;uniforms.strength.value=wind;
    for(const {flower,a,z,start,lane,speed} of drift){
      const theta=a+time*.41;
      const x=lane*width*.5+Math.sin(theta)*.33;
      const y=3.6-((start+time*speed)%1)*7.2;
      flower.position.set(x,y,z);
      flower.rotation.set(theta*1.33,theta*.89,theta*1.64);
      flower.visible=Math.abs(x)>.98||Math.abs(y)>1.65||z<-.91;
    }
  };
}
