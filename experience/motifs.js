import * as T from './vendor/three.module.min.js';

// The heart of each portal is a small sculpture of the featured ingredient.
export function motif(scent,jasmine){
  if(scent.emblem==='jasmine')return jasmine();
  const root=new T.Group();
  const item=(g,m,x=0,y=0,z=0)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;
  };
  const lacquer=(color,shine=60)=>new T.MeshPhongMaterial({
    color,specular:0xffe5be,shininess:shine,side:T.DoubleSide
  });
  const gold=lacquer(0xe8a22d),wine=lacquer(0xb2011f),jade=lacquer(0x336340,36);
  const sphere=new T.SphereGeometry(1,30,26);
  const angle=Math.PI*2;
  function leaf(x,y,z,rotation,scale=1){
    const grid=new T.PlaneGeometry(1,1,14,18),pos=grid.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getY(i)+.5;
      const r=Math.sin(v*Math.PI)*(.656+.042*Math.cos(v*63));
      pos.setXYZ(i,r*u,v*1.36,Math.abs(u)*.207+.16*Math.sin(v*3)+.019*Math.cos(46*v-12*Math.abs(u)));
    }
    grid.computeVertexNormals();
    const o=item(grid,jade,x,y,z);
    o.rotation.z=rotation;o.scale.setScalar(scale);
    const mid=item(new T.CylinderGeometry(.004,.014,1.22,7),lacquer(0x97b867),x-.61*scale*Math.sin(rotation),y+.61*scale*Math.cos(rotation),z+.14*scale);
    mid.rotation.z=rotation;mid.scale.setScalar(scale);
  }
  switch(scent.emblem){
    case 'moon':{
      const crescent=new T.Shape();
      crescent.moveTo(.41,.93);
      crescent.bezierCurveTo(-1.21,1.15,-1.18,-1.22,.65,-.84);
      crescent.bezierCurveTo(-.32,-.54,-.47,.42,.41,.93);
      const moon=item(new T.ExtrudeGeometry(crescent,{depth:.08,bevelSize:.039,bevelThickness:.045,bevelSegments:6}),gold);
      moon.rotation.z=.25;
      const flower=jasmine();flower.scale.setScalar(.462);flower.position.set(.39,-.20,.22);root.add(flower);
      break;
    }
    case 'rose':{
      const hue=scent.slug==='rose-crystal'?0xffa9c2:scent.slug==='ward-al-layl'?0xae0c37:0xe75b78;
      const paint=new T.MeshPhongMaterial({color:hue,side:T.DoubleSide,specular:0x964235,shininess:14});
      for(let i=0;i<32;i++){
        const a=i*2.4,r=.1+.87*i/31;
        const grid=new T.PlaneGeometry(1,1,18,14),pos=grid.attributes.position;
        for(let j=0;j<pos.count;j++){
          const u=pos.getX(j),v=pos.getY(j)+.5;
          const width=(.3+.86*r)*Math.sqrt(Math.max(0,1-4*u*u));
          pos.setXYZ(j,u*(.3+r)*(.3+v),r*(.16+.95*v)-u*u*.51,.5*v*width+Math.sin(v*3)*.185+v*(.66-.89*r)+.03*Math.sin(u*11+a));
        }
        grid.computeVertexNormals();item(grid,paint).rotation.z=a;
      }
      if(scent.slug==='rose-crystal'){
        for(let j=0;j<7;j++){
          const a=angle*j/7;
          const ice=item(new T.OctahedronGeometry(.135),lacquer(0xf9b7e0),1.03*Math.sin(a),1.03*Math.cos(a),.16);
          ice.scale.y=1.75;ice.rotation.z=-a;
        }
      }
      if(scent.slug==='damascus-rose'){
        leaf(.08,-.31,-.18,-1.58,.95);leaf(-.01,.21,-.16,1.2,.93);
      }
      break;
    }
    case 'leaf':
      leaf(0,-.62,0,.85,.95);leaf(0,-.55,.13,-.65,1.12);leaf(0,-.67,.22,-.056,.74);
      for(let i=0;i<7;i++)item(sphere,lacquer(0xa5d7c6),Math.cos(i)*.9,Math.sin(i)*.72,.22).scale.setScalar(.034+.018*(i%3));
      break;
    case 'honey':{
      for(let i=-1;i<6;i++){
        const a=angle*i/6;
        const ring=item(new T.TorusGeometry(.325,.033,12,6),gold,i<0?0:.568*Math.cos(a),i<0?0:.568*Math.sin(a));
        ring.rotation.z=Math.PI/6;
      }
      const honey=item(sphere,lacquer(0xff9d00),0,0,.18);
      honey.scale.set(.227,.353,.24);
      break;
    }
    case 'berries':
      leaf(0,.065,-.21,-.82,.96);leaf(0,.065,-.27,.92,.8);
      for(let j=0;j<9;j++){
        const a=j*2.4;
        item(sphere,wine,Math.sin(a)*.57,Math.cos(a)*.51-.158,j*.081).scale.setScalar(.241);
      }
      break;
    case 'oud':{
      const wood= new T.MeshPhongMaterial({color:0x794329,specular:0x985a27,flatShading:true});
      for(let i=0;i<6;i++){
        const bark=item(new T.CylinderGeometry(.102,.151,1.32+.27*Math.cos(i),7),wood,(i-2.5)*.165,-.063,.13*Math.cos(i));
        bark.rotation.set(.39*Math.sin(i),.59*i,-.36+.12*Math.sin(i));
      }
      for(let j=0;j<3;j++){
        const path=new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>{
          const a=i*.217+j*2.08;
          return new T.Vector3(Math.cos(a)*(.72-.012*i),i*.053-.88,.51*Math.sin(a));
        }));
        item(new T.TubeGeometry(path,66,.015,6,false),gold);
      }
      if(scent.slug==='oriental-atelier'){
        const flower=jasmine();flower.scale.setScalar(.51);flower.position.set(.197,.146,.54);root.add(flower);
      }
      break;
    }
    case 'amber':{
      const gem=item(new T.DodecahedronGeometry(.74),new T.MeshPhongMaterial({
        color:scent.slug==='layl-sarmada'?0xc85a02:0xef9d0f,specular:0xffed9c,shininess:8,flatShading:true
      }));
      gem.scale.y=1.26;gem.rotation.z=-.45;
      if(scent.slug==='layl-sarmada'){
        for(let i=0;i<3;i++)item(new T.TorusGeometry(.9+i*.04,.012,8,64),gold).rotation.x=i+1.3;
      }else{
        for(let i=0;i<8;i++){
          const a=i*angle/8;
          const shard=item(new T.OctahedronGeometry(.157),lacquer(0xf1b432),Math.sin(a)*.87,Math.cos(a)*.94,.08);
          shard.scale.y=1.85;shard.rotation.z=-a;
        }
      }
      break;
    }
  }
  return root;
}
