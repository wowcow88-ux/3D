import bytes64 from './assets.mjs';
import { gunzipSync, zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { parse as fontParse } from 'three/addons/libs/opentype.module.js';

export const productProfiles=Object.freeze({
 ears:{title:'寵物吊牌・耳朵款',shape:'ears',stock:'ears-blank.stl',sample:'NANI',limits:[24,7.8],glyphY:-3.15,color:'almond',thickness:2.8,measures:'32 × 25 mm',n:10},
 round:{title:'寵物吊牌・圓弧款',shape:'round',stock:'round-blank.stl',sample:'JODO',limits:[21.3,6.1],glyphY:-1.2,color:'black',thickness:2.5,measures:'32 × 16 mm',n:10},
 portrait:{title:'鏤空立座・底座',shape:'portrait',stock:'portrait-blank.stl',sample:'Forever love',limits:[130,8.5],glyphY:0,color:'white',thickness:12,measures:'155 × 36 × 12 mm',n:14}
});
export const inlaySpec=Object.freeze({depth:.60,gap:.20,letter:.90,proud:.30,engraving:.90});
export const tones=Object.freeze({almond:['杏色','#dfc8a7'],white:['白色','#f5f0e6'],black:['黑色','#262527']});
let libPromise, fontCache={};
const decoded=new Map();
function asset(key){
 if(!decoded.has(key)){
  if(!bytes64[key])throw Error('缺少商品母版：'+key);
  const packed=Uint8Array.from(atob(bytes64[key]),c=>c.charCodeAt(0));decoded.set(key,gunzipSync(packed));
 }
 return decoded.get(key);
}
export function loadKernel(){
 if(!libPromise)libPromise=(async()=>{
  const source=new Blob([asset('manifold.mjs')],{type:'text/javascript'});
  const path=URL.createObjectURL(source);
  try{const m=await import(path);const lib=await m.default({wasmBinary:asset('manifold.wasm'),locateFile:f=>f});lib.setup();return lib;}
  finally{URL.revokeObjectURL(path);}
 })().catch(e=>{libPromise=null;throw e;});
 return libPromise;
}
function stlSolid(lib,key){
 const b=asset(key),d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(80,true);
 if(n<4||n>120000||84+n*50!==b.byteLength)throw Error('商品母版不是有效的二進位 STL');
 const vert=[],idx=[],known=new Map();
 for(let i=0;i<n;i++){
  const face=[];
  for(let j=0;j<3;j++){
   const loc=96+i*50+j*12,p=[0,4,8].map(k=>d.getFloat32(loc+k,true));
   const code=p.map(x=>x===0?0:x).join(',');
   if(!known.has(code)){known.set(code,vert.length/3);vert.push(...p);}
   face.push(known.get(code));
  }
  if(new Set(face).size===3)idx.push(...face);
 }
 const m=new lib.Mesh({numProp:3,vertProperties:new Float32Array(vert),triVerts:new Uint32Array(idx)});
 m.merge();return new lib.Manifold(m);
}
function releaseLibrary(lib,fn){const a=[];const keep=o=>{a.push(o);return o;};try{return fn(keep);}finally{for(const o of a.reverse()){try{o.delete();}catch{}}}}
function scalarBounds(rs){
 const lim=rs.flat();
 return {xmin:Math.min(...lim.map(p=>p[0])),xmax:Math.max(...lim.map(p=>p[0])),ymin:Math.min(...lim.map(p=>p[1])),ymax:Math.max(...lim.map(p=>p[1]))};
}
export function allowedText(profile,text){
 text=String(text??'').trim();
 if(profile.shape==='portrait'){
  if(!text||text==='Forever love')return 'Forever love';
  if(!/^[A-Za-z0-9]{1,14}$/.test(text))throw Error('立座底座限 1–14 個英文字母或數字；留空沿用 Forever love。');
  return text;
 }
 if(!/^[A-Za-z0-9]{1,10}$/.test(text))throw Error('吊牌限 1–10 個英文字母或數字。');
 return text.toUpperCase();
}
function sketchFont(profile,text){
 const fam=profile.shape==='portrait'?'strata-serif.ttf':'strata-sans.ttf';
 if(!fontCache[fam]){
  const f=asset(fam);fontCache[fam]=fontParse(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength));
 }
 const paths=[];
 const commands=fontCache[fam].getPath(text,0,0,100,{kerning:true}).commands;
 let contour=[],last;
 const point=(x,y)=>[x,-y];
 function put(a){contour.push(a);last=a;}
 function close(){if(contour.length>=3)paths.push(contour);contour=[];}
 for(const c of commands){
  if(c.type==='M'){close();put(point(c.x,c.y));}
  else if(c.type==='L')put(point(c.x,c.y));
  else if(c.type==='Q'||c.type==='C'){
   const a=last,d=point(c.x,c.y),b=point(c.x1,c.y1),q=c.type==='C'?point(c.x2,c.y2):null;
   const len=Math.hypot(d[0]-a[0],d[1]-a[1])+Math.hypot(b[0]-a[0],b[1]-a[1]);
   const n=Math.min(23,Math.max(5,Math.ceil(len/5)));
   for(let i=1;i<=n;i++){const t=i/n,u=1-t;put(a.map((j,k)=>q?u**3*j+3*u*u*t*b[k]+3*u*t*t*q[k]+t**3*d[k]:u*u*j+2*u*t*b[k]+t*t*d[k]));}
  }else if(c.type==='Z')close();
 }
 close();
 const m=scalarBounds(paths),natural=[m.xmax-m.xmin,m.ymax-m.ymin];
 if(!natural[0]||!natural[1])throw Error('這個名字沒有可製作的輪廓');
 const w=Math.min(profile.limits[0],natural[0]*profile.limits[1]/natural[1]);
 const h=Math.min(profile.limits[1],natural[1]*w/natural[0]*1.12);
 return paths.map(p=>p.map(([x,y])=>[(x-(m.xmax+m.xmin)/2)*w/natural[0],(y-(m.ymax+m.ymin)/2)*h/natural[1]+profile.glyphY]));
}
function triangulated(solid){
 const m=solid.getMesh();
 if(!m.numVert||!m.triVerts?.length)throw Error('沒有可列印網格');
 const verts=new Array(m.numVert*3);
 for(let i=0;i<m.numVert;i++)for(let j=0;j<3;j++)verts[i*3+j]=m.vertProperties[i*m.numProp+j];
 return {verts,tri:Array.from(m.triVerts),bounds:solid.boundingBox(),volume:solid.volume()};
}
function validSolid(o){
 if(o.status()!=='NoError'||o.isEmpty()||!Number.isFinite(o.volume())||o.volume()<=0)throw Error('沒有通過封閉實體檢查，未匯出。');
}
export function generateProduct(lib,{profileId,text='',color,mode='inlay'}){
 const p=productProfiles[profileId];
 if(!p)throw Error('找不到商品母版');
 const name=allowedText(p,text);
 color=tones[color]?color:p.color;
 if(!['inlay','engrave'].includes(mode))throw Error('請選擇字槽方式');
 const depth=mode==='inlay'?inlaySpec.depth:inlaySpec.engraving;
 return releaseLibrary(lib,keep=>{
  const src=keep(stlSolid(lib,p.stock));validSolid(src);
  const isBase=p.shape==='portrait';
  const originalPreset=isBase&&name==='Forever love';
  const old=originalPreset&&mode==='engrave';
  const legacy=originalPreset?keep(stlSolid(lib,'portrait-original.stl')):null;
  const sampleSTL=(p.shape==='ears'&&name==='NANI')?'nani-original.stl':(p.shape==='round'&&name==='JODO')?'jodo-original.stl':'';
  const exactGlyphs=sampleSTL?keep(stlSolid(lib,sampleSTL)):null;
  let textShape=exactGlyphs?keep(exactGlyphs.slice(.45)):originalPreset?keep(keep(keep(keep(keep(src.subtract(legacy)).rotate([-90,0,0])).slice(-.35)).translate([-77.5,-6])).intersect(keep(lib.CrossSection.square([100,10.2],true)))):keep(new lib.CrossSection(sketchFont(p,name),'NonZero'));
  if(textShape.area()<=.10)throw Error('字形太細，無法製作。');
  const eroded=keep(textShape.offset(-.155,'Round',2,12));
  const warnings=[];
  if(eroded.area()<textShape.area()*.42||(p.shape!=='portrait'&&name.length>=8))
   warnings.push('字較細：請先確認切片沒有斷筆，再試印。');
  let letter=null;
  if(mode==='inlay'){
   letter=exactGlyphs||keep(textShape.extrude(inlaySpec.letter));
   validSolid(letter);
  }
  const shape=mode==='inlay'?keep(textShape.offset(inlaySpec.gap,'Round',2,24)):textShape;
  if(shape.area()<=.1)throw Error('凹槽輪廓太小，未匯出。');
  const face=(o)=>isBase?keep(keep(o.rotate([90,0,0])).translate([77.5,0,6])):keep(o.translate([0,0,p.thickness]));
  const cutter=face(keep(keep(shape.extrude(depth+.35)).translate([0,0,-depth])));
  const plate=old?legacy:keep(src.subtract(cutter));
  validSolid(plate);
  const before=src.boundingBox(),after=plate.boundingBox();
  for(let j=0;j<3;j++)if(Math.abs(after.min[j]-before.min[j])>.02||Math.abs(after.max[j]-before.max[j])>.02)
   throw Error('母版外形尺寸異常，已停止匯出。');
  const lost=src.volume()-plate.volume(),expected=shape.area()*depth;
  if(lost<=.1||(!old&&Math.abs(lost-expected)>Math.max(.25,expected*.025)))
   throw Error('字槽碰到外緣或孔洞，請縮短名字。');
  if(letter){
   const inserted=face(keep(letter.translate([0,0,-depth+.0005])));
   const collision=keep(plate.intersect(inserted));
   if(!collision.isEmpty()&&collision.volume()>.0005)
    throw Error('字與字槽有干涉，已停止匯出。');
  }
  if(isBase){
   if(cutter.boundingBox().max[1]>=15.9)throw Error('凹刻超出前面範圍，已停止。');
   const slotArea=keep(keep(lib.Manifold.cube([142,6,8],false)).translate([6.5,15,4.2]));
   const socketBefore=keep(src.intersect(slotArea)),socketAfter=keep(plate.intersect(slotArea));
   if(Math.abs(socketBefore.volume()-socketAfter.volume())>.012)
    throw Error('長槽不應被改動，已停止匯出。');
  }
  const stockFace=isBase?keep(keep(src.rotate([-90,0,0])).slice(-.75)):keep(src.slice(p.thickness-.15));
  return {
   id:profileId,profile:p,name,mode,color,ink:color==='black'?'white':'black',depth,warnings,old,
   plate:triangulated(plate),letter:letter?triangulated(letter):null,
   // Stage contours use the same textShape / cavity paths as their exported solids.
   sketch:{plate:stockFace.toPolygons(),ink:keep(textShape.translate(isBase?[77.5,6]:[0,0])).toPolygons(),cut:keep(shape.translate(isBase?[77.5,6]:[0,0])).toPolygons()},
  };
 });
}
export function printParts(item){
 const p=item.plate.bounds,w=p.max[0]-p.min[0];
 const y=42, center=118;
 const stock={title:item.profile.title+(item.mode==='inlay'?'・字槽底件':'・凹刻底件'),mesh:item.plate,color:item.color,
  shift:[center-(p.min[0]+p.max[0])/2,y-p.min[1],-p.min[2]]};
 if(!item.letter)return [stock];
 const l=item.letter.bounds;
 return [stock,{title:'名字・'+item.name,mesh:item.letter,color:item.ink,shift:[center-(l.min[0]+l.max[0])/2,y+(p.max[1]-p.min[1])+11-l.min[1],-l.min[2]]}];
}
const xesc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export function export3mf(item){
 const parts=printParts(item);
 const colors=Object.keys(tones),palette=colors.map(k=>'<base name="'+tones[k][0]+'" displaycolor="'+tones[k][1]+'FF"/>').join('');
 const res=parts.map((p,i)=>{
  const v=p.mesh.verts, t=p.mesh.tri;
  const vp=[],tp=[];
  for(let j=0;j<v.length;j+=3)vp.push('<vertex x="'+v[j]+'" y="'+v[j+1]+'" z="'+v[j+2]+'"/>');
  for(let j=0;j<t.length;j+=3)tp.push('<triangle v1="'+t[j]+'" v2="'+t[j+1]+'" v3="'+t[j+2]+'"/>');
  return '<object id="'+(i+2)+'" type="model" name="'+xesc(p.title)+'" pid="1" pindex="'+colors.indexOf(p.color)+'"><mesh><vertices>'+vp.join('')+'</vertices><triangles>'+tp.join('')+'</triangles></mesh></object>';
 }).join('');
 const builds=parts.map((p,i)=>'<item objectid="'+(i+2)+'" transform="1 0 0 0 1 0 0 0 1 '+p.shift.join(' ')+'"/>').join('');
 return zipSync({
 '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
 '_rels/.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>'),
 '3D/3dmodel.model':strToU8('<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">'+palette+'</basematerials>'+res+'</resources><build>'+builds+'</build></model>')
 },{level:6});
}
