import * as T from './vendor/three.module.min.js';

// All heights are relative to a common floor at -1.58. The neck is the cap's pivot.
const rgb=hex=>new T.Vector3(...hex.match(/../g).map(s=>parseInt(s,16)/255));
export function design(scent,lib){
  const {body,cap,fade,add,texture,glass,metal,finish}=lib;
  const PI=Math.PI;
  const skin=(tint,kind=0)=>lib.material(finish,fade,{tone:{value:rgb(tint)},kind:{value:kind}});
  const gold=skin('e5ad53'),silver=skin('dce6fa'),black=skin('292532'),brass=skin('b38955',1);
  const clear=skin('d5e1ef',2),rose=skin('edd4cb',3),mesh=skin('dcb47a',4);
  function bottle(w,h,d,liquid,corner=.2,mat=null){
    const obj=add(body,lib.box(corner),mat||lib.material(glass,fade,{
      tint:{value:rgb(liquid)},custom:{value:1}}),-1.58+h/2);
    obj.scale.set(w/2.11,h/2.16,d/1.176);return obj;
  }
  function lathe(parent,xy,mat,y=0,sides=72){
    const geo=new T.LatheGeometry(xy.map(p=>new T.Vector2(...p)),sides);
    return add(parent,geo,mat,y);
  }
  function cylinder(parent,r,h,y,mat){
    const b=Math.min(.029,h*.16,r*.12);
    return lathe(parent,[[.0001,0],[r-b,0],[r,b],[r,h-b],[r-b,h],[.0001,h]],mat,y);
  }
  function ball(parent,r,x,y,z,mat,sx=1,sy=1,sz=1){
    const o=add(parent,new T.SphereGeometry(r,48,32),mat,y,z);
    o.position.x=x;o.scale.set(sx,sy,sz);return o;
  }
  function pump(y,r=.24,mat=gold){
    cylinder(body,r*1.26,.065,y-.024,mat);
    cylinder(body,r,.144,y+.019,mat);
    cylinder(body,r*.74,.18,y+.14,mat);
    ball(body,r*.17,0,y+.255,r*.73,black,1,1,.4);
    cap.position.y=y+.12;
  }
  function label(w,h,y,z,style='cream',x=0){
    const sign=add(body,new T.PlaneGeometry(w,h),lib.material(lib.plate,fade,{
      label:{value:texture},scheme:{value:style==='dark'?1:style==='ink'?2:style==='foil'?3:0}
    }),y,z);
    sign.position.x=x;
  }
  function diamond(parent,r,y,h,mat,sides=16){
    return lathe(parent,[[.001,0],[r*.63,0],[r,h*.3],[r,h*.71],[r*.71,h],[.001,h]],mat,y,sides);
  }
  switch(scent.slug){
    case 'qamar-al-dar':{
      // A triangular cut-crystal globe with an offset white pompon.
      const geo=new T.IcosahedronGeometry(1.092,2);
      const coords=geo.attributes.position;
      // Each face is inset slightly at its centre, producing three polished triangular cuts.
      const verts=[],bary=[];
      for(let i=0;i<coords.count;i+=3){
        const vs=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(coords,i+k));
        const mid=vs[0].clone().add(vs[1]).add(vs[2]).multiplyScalar(.32);
        for(let j=0;j<3;j++){
          for(const p of [vs[j],vs[(j+1)%3],mid])verts.push(p.x,Math.max(-1.004,p.y),p.z);
          bary.push(1,0,0,0,1,0,0,0,1);
        }
      }
      const cut=new T.BufferGeometry();
      cut.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      cut.setAttribute('barycentric',new T.Float32BufferAttribute(bary,3));
      cut.setIndex(Array.from({length:verts.length/3},(_,i)=>i));cut.computeVertexNormals();
      const crystal=lib.material(lib.crystal,fade);
      crystal.vertexShader='attribute vec3 barycentric;varying vec3 bary;\n'+crystal.vertexShader.replace('p=position;','p=position;bary=barycentric;');
      add(body,cut,crystal,-.576);
      pump(.422,.261,silver);cylinder(cap,.301,.707,0,silver);
      cylinder(cap,.311,.05,.011,gold);cylinder(cap,.309,.017,.666,silver);
      // A softly feathered silhouette and individual white fibres.
      const fur=ball(body,.635,-.984,.57,-.055,skin('fffafa',5));
      const strand=[],idx=[];let seed=413;
      const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<11000;i++){
        const v=new T.Vector3();
        const z=2*rnd()-1,phi=2*PI*rnd(),q=Math.sqrt(1-z*z);
        v.set(q*Math.cos(phi),z,q*Math.sin(phi));
        const foot=v.clone().multiplyScalar(.625),tip=v.multiplyScalar(.645+rnd()*.05);
        tip.y-=.018;
        strand.push(...foot.toArray(),...tip.toArray());idx.push(i*2,i*2+1);
      }
      const fibre=new T.BufferGeometry();
      fibre.setAttribute('position',new T.Float32BufferAttribute(strand,3));fibre.setIndex(idx);
      const silk=new T.LineSegments(fibre,new T.LineBasicMaterial({color:0xfffaff,transparent:true,opacity:.48,depthWrite:false}));
      silk.position.copy(fur.position);body.add(silk);
      for(let i=0;i<13;i++)ball(body,.028,-.27-.046*i,.497+.068*Math.sin(i*.24),.111,gold);
      break;
    }
    case 'layl-sarmada':{
      bottle(2.22,1.94,1.12,'d06b19',.099);pump(.364,.34);
      cylinder(cap,.556,.645,0,brass);
      for(const y of [0,.574])cylinder(cap,.579,.061,y,gold);
      for(const [x,y,w,h] of [[-.61,-.98,1.01,1.14],[.827,.055,.57,.6]]){
        const o=add(body,new T.BoxGeometry(w,h,1.18),brass,y);
        o.position.x=x;
        for(const s of [-1,1])ball(body,.042,x+s*(w/2-.108),y+h/2-.11,.597,gold);
      }
      label(.69,.55,-.866,.602,'foil',-.609);
      break;
    }
    case 'bustan-al-sham':
      bottle(1.752,2.17,1.14,'71aabc',.098);pump(.594,.424,silver);
      cylinder(cap,.525,.164,-.036,black);cylinder(cap,.606,.448,.105,skin('94aec3',4));
      cylinder(cap,.55,.045,.536,silver);label(1.04,1.1,-.456,.577,'dark');break;
    case 'ward-al-layl':
      bottle(2.132,2.132,1.048,'ffe1cc',.45,rose);pump(.545,.246);
      cylinder(cap,.334,.586,0,rose);cylinder(cap,.337,.035,0,gold);
      label(.65,.34,.022,.527,'foil',.42);break;
    case 'sarmada-amber':{
      const trim=skin('fac064',1);
      cylinder(body,.529,1.96,-1.58,brass);
      for(const [y,h,r,m] of [[-1.57,.18,.56,trim],[-1.39,.04,.58,gold],[.25,.09,.556,gold],[.35,.22,.557,trim]])cylinder(body,r,h,y,m);
      lathe(body,[[.557,.57],[.535,.68],[.438,.79],[.294,.87]],mesh);
      pump(.833,.225);
      cylinder(cap,.335,.16,-.078,trim);
      ball(cap,.356,0,.185,0,gold,1,.795,1);
      for(let j=0;j<12;j++){
        const a=j*PI/6;ball(cap,.109,.266*Math.sin(a),.193,.266*Math.cos(a),gold,1,2.05,1);
      }
      label(.73,.86,-.533,.532,'foil');break;
    }
    case 'damascus-rose':{
      lathe(body,[[.01,0],[.69,0],[.92,.117],[1.18,.36],[1.34,.653],[1.32,.781],[1.21,.924],[.883,1.077],[.28,1.161],[.01,1.161]],skin('ecc985',2),-1.58);
      // The wide cut glass and the old-fashioned squeeze bulb move as a unit.
      pump(-.422,.21);cap.position.y=-.293;
      cylinder(cap,.173,.394,.01,gold);
      const stem=cylinder(cap,.062,.562,0,gold);stem.rotation.z=-PI/2;stem.position.y=.317;
      ball(cap,.448,.859,.402,0,mesh,1.29,.882,.954);
      cylinder(body,.323,.084,-.495,gold);
      body.scale.setScalar(1);
      const parts=body.children.filter(x=>x!==cap);
      for(const child of parts){child.position.y=(child.position.y+1.58)*1.22-1.58;child.scale.y*=1.22}
      cap.position.y=0;
      break;
    }
    case 'midnight-oud':{
      bottle(1.153,2.165,1.02,'b86e26',.066);pump(.588,.283);
      for(let j=0;j<4;j++)cylinder(body,.319,.042,.637+.058*j,brass);
      const stopper=add(cap,lib.box(.25),gold,.261);
      stopper.scale.set(.562,.14,.86);stopper.rotation.y=.28;
      label(.83,.68,.022,.521,'foil');break;
    }
    case 'rose-crystal':
      bottle(2.087,1.716,1.256,'707f6b',.367);pump(.136,.315);
      cylinder(cap,.466,.854,0,skin('322932'));cylinder(cap,.463,.039,.838,black);
      label(1.19,.478,-.258,.632,'ink');break;
    case 'golden-honey':{
      bottle(1.571,2.01,.999,'ffc400',.171);pump(.438,.277);
      diamond(cap,.688,0,.722,gold,36);
      cap.rotation.z=-.09;
      label(.965,.948,-.427,.505,'ink');break;
    }
    case 'oriental-atelier':
      lathe(body,[[.001,0],[.49,0],[.566,.037],[.595,.17],[.595,1.682],[.58,1.79],[.534,1.9],[.411,1.997],[.256,2.049],[.005,2.05]],skin('572812',2),-1.58);
      pump(.466,.251);cylinder(cap,.323,.737,0,gold);cylinder(cap,.363,.059,.708,brass);
      label(.815,.842,-.532,.6,'dark');break;
    case 'crimson-lid':
      bottle(1.72,2.015,1.142,'aba071',.069);pump(.431,.242);
      ball(cap,.492,0,.295,0,skin('250c18'));cylinder(cap,.265,.084,-.084,skin('9a1c2c'));
      label(1.33,1.364,-.647,.58,'dark');break;
  }
}
