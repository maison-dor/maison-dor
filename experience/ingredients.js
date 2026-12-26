// The panels share the same note artwork in the 3D and lightweight players.
// Each sheet is a 3 x 3 set of transparent, studio-style cutouts.
const sheets=[
  ['botanicals', ['Vanilla','Amber','Mint','Saffron','Peony','Oud','Jasmine','Rose','Orange blossom']],
  ['essences', ['Musk','Bergamot','Cedar','Dates','Leather','Cardamom','Sandalwood','Honey','Red berries']]
];
const tiles=new Map();
for(const [sheet,notes] of sheets){
  const src=new URL('./assets/'+sheet+'.webp',import.meta.url);
  notes.forEach((name,i)=>tiles.set(name,{src,position:(i%3)*50+'% '+Math.floor(i/3)*50+'%'}));
}
tiles.set('Damask rose',tiles.get('Rose'));
tiles.set('White musk',tiles.get('Musk'));

const stage=document.createElement('div');
stage.id='ingredient';
stage.setAttribute('aria-hidden','true');
document.querySelector('#flash').before(stage);
const pictures=[0,1,2].map(index=>{
  const item=document.createElement('div');
  item.className=['opening','heart','base'][index];
  stage.append(item);
  return item;
});

export function setIngredients(scent){
  for(const [i,note] of scent.notes.entries()){
    const item=pictures[i],tile=tiles.get(note);
    item.style.opacity='0';
    item.dataset.note=note;
    item.style.backgroundImage=tile?'url("'+tile.src+'")':'none';
    item.style.backgroundPosition=tile?.position||'';
  }
}

// Keep the ingredients on the player's timeline, including paused seeks.
const spans=[[.203,.249,.339,.383],[.395,.428,.52,.56],[.618,.671,.787,.851]];
export function renderIngredients(t,time,smooth){
  for(let i=0;i<3;i++){
    const [a,b,c,d]=spans[i],item=pictures[i];
    const opacity=smooth(a,b,t)-smooth(c,d,t);
    if(opacity<=0 && item.style.opacity==='0')continue;
    item.style.opacity=opacity;
    if(opacity>0){
      const lift=1.25*(1-opacity)+.6*Math.sin(time*1.65+i);
      item.style.translate='-50% calc(-50% + '+lift+'vh)';
    }
  }
}
