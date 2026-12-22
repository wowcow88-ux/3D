import bytes64 from './assets.mjs';
import tcZip from './font-tc.mjs';
import tcSerifZip from './font-tc-serif.mjs';
import { gunzipSync, zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { parse as fontParse } from 'three/addons/libs/opentype.module.js';

export const productProfiles=Object.freeze({
 ears:{title:'寵物吊牌・耳朵款',shape:'ears',stock:'ears-blank.stl',sample:'NANI',limits:[26.25,8.53],glyphY:-3.4453125,color:'almond',thickness:2.8,measures:'35 × 27.3 × 3.1 mm（含字）',n:20},
 round:{title:'寵物吊牌・圓弧款',shape:'round',stock:'round-blank.stl',sample:'JODO',limits:[23.296875,6.672],glyphY:-1.3125,color:'black',thickness:2.5,measures:'35 × 17.5 × 2.8 mm（含字）',n:20},
 'bath-adhesive':{title:'直紋浴室收納架・雙面膠壁掛版',shape:'bath',stock:'bath-wall.stl',mount:'bath-adhesive.stl',sample:'',limits:[74,12.9],glyphY:-37.34,color:'bath-oat',thickness:68,measures:'190 × 110 × 68 mm・Ø84 杯槽・雙面膠固定板 174 × 55 mm',n:12,raisedHeight:1.2},
 'bath-screw':{title:'直紋浴室收納架・螺絲鎖牆版',shape:'bath',stock:'bath-wall.stl',mount:'bath-screw.stl',sample:'',limits:[74,12.9],glyphY:-37.34,color:'bath-oat',thickness:68,measures:'190 × 110 × 68 mm・Ø84 杯槽・螺絲固定板 174 × 55 mm',n:12,raisedHeight:1.2},
 'bath-desktop':{title:'直紋浴室收納架・桌面版',shape:'bath',stock:'bath-desk.stl',sample:'',limits:[74,12.9],glyphY:-37.34,color:'bath-oat',thickness:68,measures:'190 × 110 × 68 mm・置中 Ø84 杯槽・無背板',n:12,raisedHeight:1.2},
 fluted:{title:'直紋飼料碗',shape:'fluted',stock:'fluted-blank.stl',sample:'NANI',limits:[34,15],glyphY:59,engraveDepth:1,color:'fluted-olive',thickness:80.7,measures:'Ø148.6 × 高 80.7 mm・Ø110 mm 不鏽鋼內碗規格',n:12},
 arch:{title:'拱門高碗座 Ø140',shape:'arch',stock:'arch-blank.stl',sample:'Nani',limits:[60,13.97],glyphY:92.16,engraveDepth:1,color:'almond',thickness:126,measures:'140 mm 碗口規格・原立體拱門座',n:14},
 dual:{title:'雙石拼接碗',shape:'dual',sample:'NANI',sampleRight:'JODO',colorRight:'green',engraveDepth:1,limits:[60,11.5],glyphY:41,color:'almond',thickness:90,measures:'110 mm 碗口規格・雙座卡扣版',n:12},
 bowl:{title:'寵物碗・山稜高碗座',shape:'bowl',stock:'bowl-upper.stl',sample:'NANI',engraveDepth:1,limits:[60,9.2],glyphY:77.6,color:'almond',thickness:60,measures:'110 mm 內碗・上座約 178 × 179 × 60 mm',n:20},
 portrait:{title:'鏤空立座・底座',shape:'portrait',stock:'portrait-blank.stl',sample:'Forever love',limits:[130,8.5],glyphY:0,color:'white',thickness:12,measures:'155 × 36 × 12 mm',n:32}
});
export const inlaySpec=Object.freeze({depth:.60,gap:.20,letter:.90,proud:.30,engraving:.90});
export const tones=Object.freeze({almond:['杏色','#d6b990'],white:['白色','#f4f3ef'],black:['黑色','#272628'],red:['磚紅','#a44942'],blue:['灰藍','#526c88'],green:['鼠尾草綠','#6a8268'],pink:['霧粉','#cf91a2']});
export const flutedTones=Object.freeze({'fluted-olive':['霧橄欖綠','#687253'],'fluted-oat':['燕麥白','#d4c2a7'],'fluted-graphite':['石墨灰','#363a40'],'fluted-ocean':['深海藍','#294e6b']});
export const bathTones=Object.freeze({'bath-black':['黑色','#202020'],'bath-white':['白色','#f4f4ef'],'bath-oat':['燕麥白','#E8DECD'],'bath-olive':['霧橄欖綠','#626B52'],'bath-graphite':['石墨灰','#41454A'],'bath-mist':['山霧藍','#8297A4']});
const listedTone=key=>Object.prototype.hasOwnProperty.call(tones,key);
export function tone(key,fallback='almond'){
 if(Object.hasOwn(bathTones,key))return {name:bathTones[key][0],hex:bathTones[key][1],key};
 if(Object.hasOwn(flutedTones,key))return {name:flutedTones[key][0],hex:flutedTones[key][1],key};
 if(listedTone(key))return {name:tones[key][0],hex:tones[key][1],key};
 if(/^#[0-9a-f]{6}$/i.test(key||'')){
  const hex=key.toLowerCase();
  return {name:'自訂 '+hex.toUpperCase(),hex,key:hex};
 }
 return tone(fallback);
}
const luma=hex=>{
 const srgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return srgb[0]*.2126+srgb[1]*.7152+srgb[2]*.0722;
};
export function chooseInk(color){
 return luma(tone(color).hex)>.213?'black':'white';
}
export const englishFonts=Object.freeze({
 'portrait-english':'strata-serif.ttf','condensed-english':'condensed-english.ttf','mono-english':'mono-english.ttf','hand-english':'hand-english.ttf'
});
export const bathFonts=Object.freeze(['product','sans','serif',...Object.keys(englishFonts)]);
const supportedFont=id=>['product','sans','serif','local'].includes(id)||Object.hasOwn(englishFonts,id);
let libPromise, fontCache={}, bowlAssets, dualAssets, archAssets, flutedAssets, bathAssets, supplementalFonts;
const decoded=new Map();
function asset(key){
 if(!decoded.has(key)){
  const packed64=bytes64[key]||dualAssets?.[key]||archAssets?.[key]||flutedAssets?.[key]||bathAssets?.[key]||supplementalFonts?.[key]||({'bowl-upper.stl':bowlAssets?.upper,'bowl-shell.stl':bowlAssets?.shell})[key];
  if(!packed64)throw Error('缺少商品母版：'+key);
  const packed=Uint8Array.from(atob(packed64),c=>c.charCodeAt(0));decoded.set(key,gunzipSync(packed));
 }
 return decoded.get(key);
}
export async function loadBowlAssets(){
 bowlAssets||=(await import('./bowl-assets.mjs?v=ridge110-engraving-1mm')).default;
}
export async function loadDualAssets(){
 dualAssets||=(await import('./dual-assets.mjs?v=bowl-bottom-logo-v1')).default;
}
export async function loadArchAssets(){
 archAssets||=(await import('./arch-assets.mjs?v=bowl-bottom-logo-v1')).default;
}
export async function loadFlutedAssets(){
 flutedAssets||=(await import('./fluted-assets.mjs?v=fluted-studio-v1')).default;
}
export async function loadBathAssets(){
 bathAssets||=(await import('./bath-assets.mjs?v=bath-no-bottom-logo-v3')).default;
}
export async function loadEnglishFont(id){
 if(Object.hasOwn(englishFonts,id)&&!bytes64[englishFonts[id]])supplementalFonts||=(await import('./english-fonts.mjs')).default;
}
export function englishFontContours(text,id){
 if(!Object.hasOwn(englishFonts,id))throw Error('請選擇英文字體。');
 return sketchFont({shape:'free',limits:[10000,100],glyphY:0},text,id,null);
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
 if(profile.shape==='bath')return bathName(text);
 const src=String(text??'').normalize('NFC');
 if(/[\p{Cc}\p{Cf}\p{Cs}]/u.test(src))throw Error('請用單行文字，不要使用換行或不可見控制字元。');
 text=src.replace(/[\uFE0E\uFE0F]/g,'').trim();
 if(!text){
  if(profile.shape==='portrait')return 'Forever love';
  if(['arch','bowl','fluted'].includes(profile.shape))return '';
  throw Error('請輸入要製作的文字。');
 }
 if(Array.from(text).length>profile.n)throw Error('字太長，這款最多 '+profile.n+' 個字元（含空白）。');
 return text;
}
const buf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
export function parseLocalFont(bytes){
 if(!bytes?.byteLength||bytes.byteLength>20*1024**2)throw Error('請選擇不超過 20 MB 的單一 TTF 或 OTF 字型。');
 try {const f=fontParse(bytes instanceof ArrayBuffer?bytes:buf(bytes));if(!f?.numGlyphs)throw Error();return f;}
 catch {throw Error('無法讀取這個字型。請使用未壓縮、非集合格式的 .ttf 或 .otf。');}
}
function getFont(fam){
 if(!fontCache[fam]){
  const f=(fam==='strata-tc'||fam==='strata-tc-serif')?gunzipSync(Uint8Array.from(atob(fam==='strata-tc-serif'?tcSerifZip:tcZip),c=>c.charCodeAt(0))):asset(fam);
  fontCache[fam]=fontParse(buf(f));
 }
 return fontCache[fam];
}
function bathFontFamily(text,fontId){
 const cjk=/^\p{Unified_Ideograph}+$/u.test(text);
 if(!bathFonts.includes(fontId))throw Error('浴室收納架請選擇內建商品字體。');
 if(cjk&&Object.hasOwn(englishFonts,fontId))throw Error('中文字請選擇商品預設字體、思源黑體或思源宋體。');
 return fontId==='serif'?'strata-tc-serif':fontId==='sans'||cjk?'strata-tc':englishFonts[fontId]||'strata-serif.ttf';
}
function bathName(value){
 const src=String(value??'').normalize('NFC');
 if(/[\p{Cc}\p{Cf}\p{Cs}]/u.test(src))throw Error('請使用單行文字。');
 const v=src.trim().replace(/ +/g,' ');
 if(!v)return '';
 if(/^[A-Za-z0-9](?:[A-Za-z0-9 ]{0,10}[A-Za-z0-9])?$/.test(v))return v;
 if(/^\p{Unified_Ideograph}{1,6}$/u.test(v)){
  const font=getFont('strata-tc');
  if([...v].every(c=>font.charToGlyphIndex(c)))return v;
  throw Error('內建繁體中文字型缺字，請換字。');
 }
 throw Error('限 12 個英文字母／數字（含字間空格），或 6 個繁體中文字；可留白。');
}
function sketchFont(profile,text,fontId,customFont){
 const def=profile.shape==='fluted'?'fluted-serif.ttf':['portrait','arch','ears','round','bath'].includes(profile.shape)?'strata-serif.ttf':'strata-sans.ttf';
 const regular=profile.shape==='bath'?getFont(bathFontFamily(text,fontId)):fontId==='local'?customFont:getFont(fontId==='serif'?'strata-tc-serif':fontId==='sans'||(profile.shape==='bath'&&/^\p{Unified_Ideograph}+$/u.test(text))?'strata-tc':englishFonts[fontId]||def);
 const paths=[],commands=[],missing=new Set();
 let x=0,previous=null;
 const matchStore=['fluted','bath'].includes(profile.shape)&&(fontId==='product'||(profile.shape==='bath'&&fontId==='portrait-english'))&&/^[ -~]+$/.test(text);
 for(const ch of text){
  if(ch===' '||ch==='\u00a0'||ch==='\u3000'){x+=matchStore?regular.charToGlyph(' ').advanceWidth*100/regular.unitsPerEm:ch==='\u3000'?100:30;previous=null;continue;}
  const font=profile.shape==='bath'||regular.charToGlyphIndex(ch)?regular:getFont('strata-tc');
  if(!font.charToGlyphIndex(ch)){missing.add(ch);continue;}
  const g=font.charToGlyph(ch);
  if(matchStore&&previous)x+=regular.getKerningValue(previous,g)*100/regular.unitsPerEm;
  const path=g.getPath(x,0,100);
  if(!path.commands.length){missing.add(ch);continue;}
  commands.push(...path.commands);x+=(g.advanceWidth||font.unitsPerEm)*100/font.unitsPerEm+(matchStore?0:4);previous=g;
 }
 if(missing.size)throw Error('字型沒有「'+[...missing].join(' ')+'」的可印輪廓。請換字，或匯入包含該字的 TTF／OTF。');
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
 const h=Math.min(profile.limits[1],natural[1]*w/natural[0]*(matchStore?1:1.12));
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
export function tagPhone(input){
 const s=String(input??'').trim();
 if(!s)return '';
 if(!/^(?:09[0-9]{8}|09-[0-9]{3}-[0-9]{5})$/.test(s))throw Error('手機號格式請填 0912345678 或 09-123-45678。');
 const d=s.replaceAll('-','');return d.slice(0,2)+'-'+d.slice(2,5)+'-'+d.slice(5);
}
export function generateProduct(lib,{profileId,text='',textRight='',phone='',color,colorRight,inkColor='auto',mode,customFont,fontId=customFont?'local':'product'}){
 const p=productProfiles[profileId];
 if(!p)throw Error('找不到商品母版');
 if(p.shape==='dual')return generateDual(lib,p,text,textRight,color,colorRight,fontId,customFont,mode);
 const name=allowedText(p,text);
 if(p.shape==='bath'){
  if(mode&&mode!=='raised')throw Error('浴室收納架只支援原版同色凸字。');
  bathFontFamily(name,fontId);
  return generateBath(lib,profileId,p,name,tone(color,p.color),fontId);
 }
 const mobile=['ears','round'].includes(p.shape)?tagPhone(phone):'';
 mode=mode||(['bowl','arch','fluted'].includes(p.shape)?'engrave':p.shape==='portrait'?'inlay':'fused');
 if(!supportedFont(fontId))throw Error('請選擇字體。');
 if(fontId==='local'&&!customFont)throw Error('請先匯入字型，或切換到內建字體。');
 const bodyTone=tone(color,p.color);color=bodyTone.key;
 const inkTone=tone(inkColor,chooseInk(color));
 if(!['fused','inlay','engrave'].includes(mode)||(mode==='fused'&&p.shape==='portrait'))throw Error('請選擇可用的製作方式。');
 if(p.shape==='fluted'){
  if(mode!=='engrave')throw Error('直紋飼料碗只支援純凹刻。');
  return generateFluted(lib,p,name,bodyTone,inkTone,fontId,customFont);
 }
 if(p.shape==='arch'){
  if(mode!=='engrave')throw Error('拱門高碗座只支援純凹刻。');
  return generateArch(lib,p,name,bodyTone,inkTone,fontId,customFont);
 }
 if(p.shape==='bowl'){
  if(mode!=='engrave')throw Error('山稜高碗座只支援純凹刻。');
  return generateBowl(lib,p,name,bodyTone,inkTone,fontId,customFont);
 }
 const depth=mode==='engrave'?inlaySpec.engraving:inlaySpec.depth;
 return releaseLibrary(lib,keep=>{
  const isBase=p.shape==='portrait';
  const raw=keep(stlSolid(lib,p.stock));
  const scale35=[35/32,35/32,1];
  const src=isBase?raw:keep(raw.scale(scale35));validSolid(src);
  const originalPreset=isBase&&name==='Forever love'&&['product','portrait-english'].includes(fontId);
  const old=originalPreset&&mode==='engrave';
  const legacy=originalPreset?keep(stlSolid(lib,'portrait-original.stl')):null;
  const field=mobile?{...p,limits:[p.limits[0],p.shape==='ears'?6.1:5.25],glyphY:p.glyphY+1.65}:p;
  let textShape=originalPreset?keep(keep(keep(keep(keep(src.subtract(legacy)).rotate([-90,0,0])).slice(-.35)).translate([-77.5,-6])).intersect(keep(lib.CrossSection.square([100,10.2],true)))):keep(new lib.CrossSection(sketchFont(field,name,fontId,customFont),'NonZero'));
  if(mobile){
   const phoneField={shape:'phone',limits:[p.shape==='ears'?23.7:23.35,2.75],glyphY:p.glyphY-(p.shape==='ears'?4:3.1)};
   const digits=keep(new lib.CrossSection(sketchFont(phoneField,mobile,'product',null),'NonZero'));
   const heavy=keep(digits.offset(.045,'Round',2,12));
   if(keep(textShape.intersect(heavy)).area()>.001)throw Error('名稱與手機號重疊，請縮短名稱。');
   textShape=keep(textShape.add(heavy));
  }
  if(textShape.area()<=.10)throw Error('字形太細，無法製作。');
  const eroded=keep(textShape.offset(-.155,'Round',2,12));
  const warnings=[];
  if(mode!=='engrave'){const b=luma(bodyTone.hex),c=luma(inkTone.hex);if((Math.max(b,c)+.05)/(Math.min(b,c)+.05)<2.3)warnings.push('牌身與文字的顏色接近，成品可能不易辨識。');}
  const narrow=textShape.decompose().map(keep).some(section=>section.area()<.065||keep(section.offset(-.12,'Round',2,9)).isEmpty());
  if(narrow||eroded.area()<textShape.area()*.42||(p.shape!=='portrait'&&name.length>=8))
   warnings.push('字較細：請先確認切片沒有斷筆，再試印。');
  let letter=null;
  if(mode!=='engrave'){
   letter=keep(textShape.extrude(inlaySpec.letter));
   validSolid(letter);
  }
  const shape=mode==='inlay'?keep(textShape.offset(inlaySpec.gap,'Round',2,24)):textShape;
  if(shape.area()<=.1)throw Error('凹槽輪廓太小，未匯出。');
  const face=(o)=>isBase?keep(keep(o.rotate([90,0,0])).translate([77.5,0,6])):keep(o.translate([0,0,p.thickness]));
  const insert=mode==='fused'?face(keep(letter.translate([0,0,-depth]))):null;
  const cutter=insert||face(keep(keep(shape.extrude(depth+.35)).translate([0,0,-depth])));
  const plate=old?legacy:keep(src.subtract(cutter));
  validSolid(plate);
  const before=src.boundingBox(),after=plate.boundingBox();
  for(let j=0;j<3;j++)if(Math.abs(after.min[j]-before.min[j])>.02||Math.abs(after.max[j]-before.max[j])>.02)
   throw Error('母版外形尺寸異常，已停止匯出。');
  const lost=src.volume()-plate.volume(),expected=mode==='fused'?keep(src.intersect(insert)).volume():shape.area()*depth;
  if(lost<=.1||(!old&&Math.abs(lost-expected)>Math.max(.25,expected*.025)))
   throw Error('字槽碰到外緣或孔洞，請縮短名字。');
  if(mode==='fused'){
   // Shaped cavity is cut by the actual embedded letters; two watertight colors meet with no designed gap or overlap.
   const merged=keep(src.add(insert));validSolid(merged);
   const rebuilt=keep(plate.add(insert));validSolid(rebuilt);
   if(merged.decompose().map(keep).filter(s=>s.volume()>.005).length!==1)throw Error('有未與牌底接合的字，已停止匯出。');
   if(Math.abs(plate.volume()+insert.volume()-merged.volume())>.003||Math.abs(rebuilt.volume()-merged.volume())>.003)throw Error('兩色實體無法無縫組合，已停止匯出。');
   const surface=keep(src.slice(p.thickness-.04));
   if(keep(textShape.subtract(surface)).area()>.008)throw Error('有文字碰到吊孔或外緣，請縮短文字。');
   const joined=keep(plate.intersect(insert));
   if(!joined.isEmpty()&&joined.volume()>.001)throw Error('顏色實體發生交疊，已停止匯出。');
   if(lost<.35*shape.area()||lost>letter.volume()||Math.abs(merged.boundingBox().max[2]-p.thickness-inlaySpec.proud)>.002)throw Error('字槽或微凸高度異常，已停止匯出。');
  }
  if(letter&&mode!=='fused'){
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
   id:profileId,profile:p,name,phone:mobile,mode,color,ink:inkTone.key,bodyTone,inkTone,fontId,depth,warnings,old,
   plate:triangulated(plate),letter:letter?triangulated(letter):null,assembled:insert?triangulated(insert):null,
   // Stage contours use the same textShape / cavity paths as their exported solids.
   sketch:{plate:stockFace.toPolygons(),ink:keep(textShape.translate(isBase?[77.5,6]:[0,0])).toPolygons(),cut:keep(shape.translate(isBase?[77.5,6]:[0,0])).toPolygons()},
  };
 });
}
function hull2D(verts){
 const p=[];for(let i=0;i<verts.length;i+=3)p.push([verts[i],verts[i+2]]);
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=ps=>{const h=[];for(const v of ps){while(h.length>1&&cross(h[h.length-2],h[h.length-1],v)<=1e-9)h.pop();h.push(v);}h.pop();return h;};
 return half(p).concat(half(p.reverse()));
}
// The figure preview shades faces below the original surface. Do not serialize this into 3MF.
function engravedShadow(plate,blank,height){
 const a=blank.verts,indices=blank.tri,strips=Array.from({length:16},()=>[]);
 for(let i=0;i<indices.length;i+=3){
  const u=3*indices[i],v=3*indices[i+1],w=3*indices[i+2];
  const x=a[u],y=a[u+1],z=a[u+2],dx=a[v]-x,dz=a[v+2]-z,ex=a[w]-x,ez=a[w+2]-z;
  const det=dx*ez-dz*ex;
  const xmax=Math.max(x,x+dx,x+ex),xmin=Math.min(x,x+dx,x+ex);
  const lo=Math.min(z,z+dz,z+ez),hi=Math.max(z,z+dz,z+ez);
  if(Math.abs(det)<1e-8||xmin>30.2||xmax< -30.2||lo>height+7||hi<height-7||Math.min(y,a[v+1],a[w+1])> -66)continue;
  const rec={x,y,z,dx,dz,ex,ez,yv:a[v+1]-y,yw:a[w+1]-y,det,xmin,xmax};
  for(let b=Math.max(0,Math.floor(lo-height+8)); b<=Math.min(15,Math.floor(hi-height+8));b++)strips[b].push(rec);
 }
 const weights=new Float32Array(plate.tri.length/3).fill(1),p=plate.verts,t=plate.tri;
 for(let i=0;i<t.length;i+=3){
  const u=3*t[i],v=3*t[i+1],w=3*t[i+2];
  const x=(p[u]+p[v]+p[w])/3,y=(p[u+1]+p[v+1]+p[w+1])/3,z=(p[u+2]+p[v+2]+p[w+2])/3;
  if(Math.abs(x)>=30.2||Math.abs(z-height)>=7||y>=-66)continue;
  let front=Infinity;
  for(const q of strips[Math.floor(z-height+8)]){
   if(x<q.xmin-1e-5||x>q.xmax+1e-5)continue;
   const X=x-q.x,Z=z-q.z,alpha=(X*q.ez-Z*q.ex)/q.det,beta=(q.dx*Z-q.dz*X)/q.det;
   if(alpha>=-1e-6&&beta>=-1e-6&&alpha+beta<=1+1e-6)front=Math.min(front,q.y+alpha*q.yv+beta*q.yw);
  }
  const d=y-front;
  if(d>.14&&d<1.17)weights[i/3]=1-.63*Math.min(1,(d-.14)/.80);
 }
 return weights;
}
function generateBowl(lib,profile,name,bodyTone,inkTone,fontId,customFont){
 return releaseLibrary(lib,keep=>{
  const src=keep(stlSolid(lib,profile.stock));validSolid(src);
  if(!name){
   const plate=triangulated(src);
   return {id:'bowl',profile,name,mode:'engrave',color:bodyTone.key,ink:inkTone.key,bodyTone,inkTone,fontId,depth:profile.engraveDepth,plate,letter:null,assembled:null,warnings:[],sketch:{plate:[hull2D(plate.verts)],ink:[],cut:[]}};
  }
  const shell=keep(stlSolid(lib,'bowl-shell.stl'));validSolid(shell);
  const textShape=keep(new lib.CrossSection(sketchFont(profile,name,fontId,customFont),'NonZero'));
  if(textShape.isEmpty()||textShape.area()<.1)throw Error('字形太細，無法製作。');
  const textPrism=keep(keep(keep(textShape.extrude(52)).rotate([90,0,0])).translate([0,-58,0]));
  const cutter=keep(textPrism.intersect(shell));validSolid(cutter);
  const cut=keep(src.subtract(cutter));validSolid(cut);
  const before=src.boundingBox(),after=cut.boundingBox();
  for(let j=0;j<3;j++)if(Math.abs(after.min[j]-before.min[j])>.02||Math.abs(after.max[j]-before.max[j])>.02)
   throw Error('碗座外形尺寸異常，已停止匯出。');
  const removed=src.volume()-cut.volume(),mean=removed/textShape.area();
  if(mean<profile.engraveDepth-.18||mean>profile.engraveDepth+.26)throw Error('凹刻碰到外緣或孔位，請縮短文字。');
  if(cut.decompose().map(keep).filter(x=>x.volume()>.005).length!==1)
   throw Error('凹刻後的上座未形成一個實體，已停止匯出。');
  const thin=textShape.decompose().map(keep).some(x=>keep(x.offset(-.15,'Round',2,12)).isEmpty());
  const ink=textShape.toPolygons(),plate=triangulated(cut),previewShadow=engravedShadow(plate,triangulated(src),profile.glyphY);
  return {id:'bowl',profile,name,mode:'engrave',color:bodyTone.key,ink:inkTone.key,bodyTone,inkTone,fontId,depth:profile.engraveDepth,plate,previewShadow,letter:null,assembled:null,
   warnings:thin?['部分筆畫較細，請先確認切片再列印。']:[],
   sketch:{plate:[hull2D(plate.verts)],ink,cut:ink}};
 });
}
function generateArch(lib,profile,name,bodyTone,inkTone,fontId,customFont){
 return releaseLibrary(lib,keep=>{
  const src=keep(stlSolid(lib,profile.stock));validSolid(src);
  let part=src,polys=[],thin=false;
  if(name){
   const interior=keep(stlSolid(lib,'arch-depth.stl'));validSolid(interior);
   const glyph=keep(new lib.CrossSection(sketchFont(profile,name,fontId,customFont),'NonZero'));
   if(glyph.isEmpty()||glyph.area()<.1)throw Error('字形太細，無法製作。');
   const prism=keep(keep(keep(keep(glyph.extrude(38)).rotate([90,0,0])).mirror([0,1,0])).translate([0,-98,0]));
   const cutter=keep(prism.subtract(interior));
   part=keep(src.subtract(cutter));validSolid(part);
   const a=src.boundingBox(),b=part.boundingBox();
   if(![0,1,2].every(i=>Math.abs(a.min[i]-b.min[i])<.02&&Math.abs(a.max[i]-b.max[i])<.02))
    throw Error('碗座外形尺寸異常，未匯出。');
   const depth=(src.volume()-part.volume())/glyph.area();
   if(Math.abs(depth-profile.engraveDepth)>.05)throw Error('文字超出凹刻安全區，請縮短名稱。');
   if(part.decompose().map(keep).filter(x=>x.volume()>.005).length!==1)
    throw Error('凹刻後未形成一個實體，未匯出。');
   thin=glyph.decompose().map(keep).some(x=>keep(x.offset(-.18,'Round',2,12)).isEmpty());
   polys=glyph.toPolygons();
  }
  const plate=triangulated(part);
  return {id:'arch',profile,name,mode:'engrave',color:bodyTone.key,ink:inkTone.key,bodyTone,inkTone,fontId,depth:profile.engraveDepth,
   plate,letter:null,assembled:null,warnings:thin?['部分筆畫較細，請先確認切片再列印。']:[],
   sketch:{plate:[hull2D(plate.verts)],ink:polys,cut:polys}};
 });
}
// OpenSCAD V5 storefront render NANI outlines (same Liberation Serif bold, exact sample placement).
const flutedStoreNani=[[[-4.62646,55.02359],[-5.79089,55.20638],[-4.95821,57.55551],[-1.47178,57.55551],[-0.605239,55.20638],[-1.65458,55.02359],[-1.65458,54.52942],[2.3871,54.52942],[2.3871,55.02359],[1.69657,55.20638],[-1.5191,63.68227],[-3.48238,63.68227],[-6.71155,55.20638],[-7.38861,55.02359],[-7.38861,54.52942],[-4.62646,54.52942]],[[-4.68067,58.300261],[-3.18449,62.31468],[-1.72894,58.300261]],[[-13.8093,55.02359],[-15.0278,55.20638],[-15.0278,61.8273],[-9.42918,54.52942],[-8.63711,54.52942],[-8.63711,62.93752],[-7.47268,63.11353],[-7.47268,63.60779],[-10.7019,63.60779],[-10.7019,63.11353],[-9.48339,62.93752],[-9.48339,57.806],[-13.9311,63.60779],[-17.0384,63.60779],[-17.0384,63.11353],[-15.8741,62.93752],[-15.8741,55.20638],[-17.0384,55.02359],[-17.0384,54.52942],[-13.8093,54.52942]],[[5.74775,55.02359],[4.5292,55.20638],[4.5292,61.8273],[10.1279,54.52942],[10.9199,54.52942],[10.9199,62.93752],[12.0844,63.11353],[12.0844,63.60779],[8.85511,63.60779],[8.85511,63.11353],[10.0736,62.93752],[10.0736,57.806],[5.62596,63.60779],[2.5186,63.60779],[2.5186,63.11353],[3.68293,62.93752],[3.68293,55.20638],[2.5186,55.02359],[2.5186,54.52942],[5.74775,54.52942]],[[16.9616,55.03038],[15.7971,55.20638],[15.7971,62.93074],[16.9616,63.11353],[16.9616,63.60779],[12.5002,63.60779],[12.5002,63.11353],[13.6646,62.93074],[13.6646,55.20638],[12.5002,55.03038],[12.5002,54.52942],[16.9616,54.52942]]];
function generateFluted(lib,profile,name,bodyTone,inkTone,fontId,customFont){
 return releaseLibrary(lib,keep=>{
  // Same blank as the shop model, including the underside logo and pad pockets.
  const src=keep(stlSolid(lib,profile.stock));validSolid(src);
  let part=src,polys=[],thin=false;
  if(name){
   const outlines=name==='NANI'&&fontId==='product'?flutedStoreNani:sketchFont(profile,name,fontId,customFont);
   const glyph=keep(new lib.CrossSection(outlines,'NonZero'));
   if(glyph.isEmpty()||glyph.area()<.1)throw Error('字形太細，無法製作。');
   // Exact V5 tapered depth envelope (radius 66.10 at Z43, 60.70 at Z77.30).
   const envelope=keep(keep(lib.Manifold.cylinder(34.3,66.10,60.70,864)).translate([0,0,43]));
   const prism=keep(keep(keep(glyph.extrude(52)).rotate([90,0,0])).translate([0,-33,0]));
   const cutter=keep(prism.subtract(envelope));validSolid(cutter);
   part=keep(src.subtract(cutter));validSolid(part);
   const a=src.boundingBox(),b=part.boundingBox(),depth=(src.volume()-part.volume())/glyph.area();
   if(![0,1,2].every(i=>Math.abs(a.min[i]-b.min[i])<.02&&Math.abs(a.max[i]-b.max[i])<.02)||
      depth<.90||depth>1.18||part.decompose().map(keep).filter(x=>x.volume()>.005).length!==1)
    throw Error('文字超出凹刻安全區，未匯出。');
   thin=glyph.decompose().map(keep).some(x=>keep(x.offset(-.15,'Round',2,12)).isEmpty());
   polys=glyph.toPolygons();
  }
  const plate=triangulated(part);
  return {id:'fluted',profile,name,mode:'engrave',color:bodyTone.key,ink:inkTone.key,bodyTone,inkTone,fontId,depth:profile.engraveDepth,
   plate,letter:null,assembled:null,warnings:thin?['部分筆畫較細，請先確認切片再列印。']:[],
   sketch:{plate:[hull2D(plate.verts)],ink:polys,cut:polys}};
 });
}
// Original storefront horizontal raised-name strip (x=-47.5, y=-37.34, floor Z=4).
// A separate plate remains identical to the chosen original screw/adhesive geometry.
function generateBath(lib,id,profile,name,bodyTone,fontId){
 return releaseLibrary(lib,keep=>{
  const src=keep(stlSolid(lib,profile.stock));validSolid(src);
  let part=src,polys=[],thin=false;
  const floor=4,proud=profile.raisedHeight;
  if(name){
   const raw=keep(new lib.CrossSection(sketchFont(profile,name,fontId,null),'NonZero'));
   const glyph=keep(raw.translate([-47.5,0]));
   if(glyph.isEmpty()||glyph.area()<.1)throw Error('字形太細，無法製作。');
   const support=keep(src.slice(floor-.02));
   if(keep(glyph.subtract(support)).area()>.008)throw Error('文字碰到排水孔或外緣，請縮短名字。');
   const prism=keep(keep(glyph.extrude(proud+.05)).translate([0,0,floor-.05]));
   part=keep(src.add(prism));validSolid(part);
   const before=src.boundingBox(),after=part.boundingBox();
   for(let j=0;j<3;j++)if(Math.abs(before.min[j]-after.min[j])>.02||Math.abs(before.max[j]-after.max[j])>.02)
    throw Error('原版外形尺寸異常，未匯出。');
   const expected=glyph.area()*proud,added=part.volume()-src.volume();
   if(Math.abs(added-expected)>Math.max(.15,expected*.015)||part.decompose().map(keep).filter(x=>x.volume()>.005).length!==1)
    throw Error('文字未與底座完全接合，未匯出。');
   thin=glyph.decompose().map(keep).some(x=>keep(x.offset(-.16,'Round',2,12)).isEmpty());
   polys=glyph.toPolygons();
  }
  const mount=profile.mount?keep(stlSolid(lib,profile.mount)):null;
  if(mount)validSolid(mount);
  const plate=triangulated(part);
  return {id,profile,name,mode:'raised',color:bodyTone.key,ink:bodyTone.key,bodyTone,inkTone:bodyTone,fontId,depth:proud,
   plate,mount:mount?triangulated(mount):null,letter:null,assembled:null,
   warnings:thin?['部分筆畫較細，請先確認切片再列印。']:[],
   sketch:{plate:keep(src.slice(floor-.02)).toPolygons(),ink:polys,cut:polys}};
 });
}
function mountForPrint(m){
 const v=m.verts.map((n,i,a)=>i%3===0?n:i%3===1?-a[i+1]:a[i-1]),b=m.bounds;
 return {...m,verts:v,bounds:{min:[b.min[0],-b.max[2],b.min[1]],max:[b.max[0],-b.min[2],b.max[1]]}};
}
function bowlForPrint(mesh){
 const top=mesh.bounds.max[2],v=mesh.verts.map((n,i)=>i%3===1?-n:i%3===2?top-n:n);
 const bb=mesh.bounds;
 return {...mesh,verts:v,bounds:{min:[bb.min[0],-bb.max[1],0],max:[bb.max[0],-bb.min[1],top-bb.min[2]]}};
}
function dualName(value,side){
 const src=String(value??'').normalize('NFC');
 if(/[\p{Cc}\p{Cf}\p{Cs}]/u.test(src))throw Error(side+'請使用單行文字。');
 const v=src.trim();
 if(!v)return '';
 if(/^[A-Za-z0-9](?:[A-Za-z0-9 ]{0,10}[A-Za-z0-9])?$/.test(v)||
    /^\p{Unified_Ideograph}{1,5}$/u.test(v))return v;
 throw Error(side+'限 12 個英文字母／數字（含字間空格），或 5 個中文字；可留白。');
}
function generateDual(lib,profile,left,right,color,colorRight,fontId,customFont,mode){
 if(mode&&mode!=='engrave')throw Error('雙石拼接碗只支援凹刻。');
 if(!supportedFont(fontId)||(fontId==='local'&&!customFont))
  throw Error('請選擇已載入的字體。');
 const names=[dualName(left,'左座'),dualName(right,'右座')];
 return releaseLibrary(lib,keep=>{
  const env=names.some(Boolean)?keep(stlSolid(lib,'dual-depth-envelope.stl')):null;
  const sides=names.map((name,i)=>{
   const side=i?'右座':'左座',key=i?'right':'left',toneEntry=i?tone(colorRight,profile.colorRight):tone(color,profile.color);
   const src=keep(stlSolid(lib,'dual-'+key+'-blank.stl'));validSolid(src);
   let part=src,warnings=[];
   if(name){
    let contours;
    try{contours=sketchFont(profile,name,fontId,customFont);}catch(e){throw Error(side+'：'+e.message);}
    const glyph=keep(new lib.CrossSection(contours,'NonZero'));
    if(glyph.area()<=.1)throw Error(side+'字形太細。');
       // Rotate the positive extrusion toward +Y but keep the glyph upright.
    const lens=keep(keep(keep(keep(glyph.extrude(34)).rotate([90,0,0])).mirror([0,1,0])).translate([0,-100,0]));
    const cutter=keep(lens.subtract(env));
    part=keep(src.subtract(cutter));validSolid(part);
    const before=src.boundingBox(),after=part.boundingBox();
    for(let j=0;j<3;j++)if(Math.abs(after.min[j]-before.min[j])>.02||Math.abs(after.max[j]-before.max[j])>.02)
     throw Error(side+'外形尺寸不符，未匯出。');
    const mean=(src.volume()-part.volume())/glyph.area();
    if(Math.abs(mean-profile.engraveDepth)>.03)throw Error(side+'文字超出凹刻區，請縮短文字。');
    if(part.decompose().map(keep).filter(x=>x.volume()>.005).length!==1)
     throw Error(side+'凹刻後未形成一個實體，未匯出。');
    if(glyph.decompose().map(keep).some(x=>keep(x.offset(-.18,'Round',2,12)).isEmpty()))
     warnings.push(side+'有較細筆畫，請先確認切片。');
   }
   const plate=triangulated(part),previewShadow=name?engravedShadow(plate,triangulated(src),profile.glyphY):null;
   return {id:'dual-side',side,key,name,profile:{...profile,title:profile.title+'・'+side},mode:'engrave',
      bodyTone:toneEntry,inkTone:toneEntry,color:toneEntry.key,depth:profile.engraveDepth,warnings,plate,previewShadow};
  });
  return {id:'dual',profile,names,sides,mode:'engrave',depth:profile.engraveDepth,warnings:sides.flatMap(x=>x.warnings)};
 });
}
export function exportDualZip(item){
 if(item.id!=='dual'||item.sides.length!==2)throw Error('尚未完成左右座。');
 const files={};
 for(const s of item.sides)files['Dual_110_Clip_'+(s.key==='left'?'Left':'Right')+'_'+(s.name||'Blank')+'.3mf']=export3mf(s);
 const [left,right]=item.sides;
 files['README.txt']=strToU8('雙石拼接碗 110 mm｜雙座卡扣版・1 mm 名字凹刻\n左右座底面均有層物所 LOGO 凹刻。名字留白時仍保留底面 LOGO。\nL 左座（公扣）'+(left.name||'不刻字')+'｜'+left.bodyTone.name+' '+left.bodyTone.hex+'\nR 右座（母槽）'+(right.name||'不刻字')+'｜'+right.bodyTone.name+' '+right.bodyTone.hex+'\nZIP 只有兩個 3MF 和此說明，兩件各自平底朝下。匯入切片軟體後，請分別選實際耗材；檔案色為顯示參考。沿側面接合，不需磁鐵或額外配件。右座母槽為較鬆版，兩孔直徑名義間隙 0.24 mm。首次請先試裝再強壓，接合鬆緊依耗材及列印公差而異。\n');
 return zipSync(files,{level:0});
}
export function printParts(item){
 if(item.profile.shape==='bath'){
  const m=item.plate,b=m.bounds;
  const make=(title,mesh,centerX,centerY)=>({title,mesh,color:item.color,hex:item.bodyTone.hex,
    shift:[centerX-(mesh.bounds.min[0]+mesh.bounds.max[0])/2,centerY-(mesh.bounds.min[1]+mesh.bounds.max[1])/2,-mesh.bounds.min[2]]});
  const parts=[make(item.profile.title+'・主體'+(item.name?'・'+item.name:''),m,128,item.mount?70:128)];
  if(item.mount)parts.push(make('獨立固定板・'+(item.profile.mount.includes('screw')?'螺絲鎖牆':'雙面膠'),mountForPrint(item.mount),128,164));
  return parts;
 }
 const mesh=item.id==='bowl'?bowlForPrint(item.plate):item.plate;
 const p=mesh.bounds;
 const centerPlate=['bowl','dual-side','arch','fluted'].includes(item.id);
 const y=centerPlate?128-(p.max[1]-p.min[1])/2:42, center=centerPlate?128:118;
 const stock={cleanEngravePreview:item.mode==='engrave',title:item.profile.title+(item.mode==='fused'?'・牌身色':item.mode==='inlay'?'・字槽底件':'・凹刻底件'),mesh,color:item.color,hex:item.bodyTone.hex,
  shift:[center-(p.min[0]+p.max[0])/2,y-p.min[1],-p.min[2]]};
 if(!item.letter)return [stock];
 if(item.mode==='fused')return [stock,{title:'文字色・'+item.name,mesh:item.assembled,color:item.ink,hex:item.inkTone.hex,shift:stock.shift}];
 const l=item.letter.bounds;
 return [stock,{title:'名字・'+item.name,mesh:item.letter,color:item.ink,hex:item.inkTone.hex,shift:[center-(l.min[0]+l.max[0])/2,y+(p.max[1]-p.min[1])+11-l.min[1],-l.min[2]]}];
}
const xesc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export function export3mf(item){
 const parts=printParts(item);
 const palette=parts.map((p,i)=>'<base name="'+xesc((item.profile.shape==='bath'?(i?'固定板・':'主體・'):i?'文字・':item.id==='dual-side'?item.side+'・':'牌身・')+(i?item.inkTone.name:item.bodyTone.name))+'" displaycolor="'+p.hex+'FF"/>').join('');
 const res=parts.map((p,i)=>{
  const v=p.mesh.verts, t=p.mesh.tri;
  const vp=[],tp=[];
  for(let j=0;j<v.length;j+=3)vp.push('<vertex x="'+v[j]+'" y="'+v[j+1]+'" z="'+v[j+2]+'"/>');
  for(let j=0;j<t.length;j+=3)tp.push('<triangle v1="'+t[j]+'" v2="'+t[j+1]+'" v3="'+t[j+2]+'"/>');
  return '<object id="'+(i+2)+'" type="model" name="'+xesc(p.title)+'" pid="1" pindex="'+i+'"><mesh><vertices>'+vp.join('')+'</vertices><triangles>'+tp.join('')+'</triangles></mesh></object>';
 }).join('');
 const partBuilds=parts.map((p,i)=>'<item objectid="'+(i+2)+'" transform="1 0 0 0 1 0 0 0 1 '+p.shift.join(' ')+'"/>').join('');
 const fused=item.mode==='fused';
 const assembly=fused?'<object id="4" type="model" name="'+xesc(item.profile.title+(item.name?'・'+item.name:''))+'"><components><component objectid="2"/><component objectid="3"/></components></object>':'';
 const builds=fused?'<item objectid="4" transform="1 0 0 0 1 0 0 0 1 '+parts[0].shift.join(' ')+'"/>':partBuilds;
 return zipSync({
 '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
 '_rels/.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>'),
 '3D/3dmodel.model':strToU8('<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">'+xesc(item.profile.title+(item.name?'・'+item.name:''))+'</metadata><resources><basematerials id="1">'+palette+'</basematerials>'+res+assembly+'</resources><build>'+builds+'</build></model>')
 },{level:6});
}
