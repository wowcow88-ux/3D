import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadKernel,loadBowlAssets,parseLocalFont,generateProduct,export3mf,printParts,productProfiles,tones,chooseInk} from './core.mjs';
export function initStrataPanel({addModels,onClose}){
 const el=id=>document.getElementById(id);
 const dialog=el('strataProductModal'),profile=el('strataProfile'),name=el('strataName'),mode=el('strataMode'),color=el('strataColor'),status=el('strataResult'),prev=el('strataPreview'),note=el('strataNote'),down=el('strataDownload'),add=el('strataAdd');
 const inkChoice=el('strataInk'),bodyHex=el('strataBodyHex'),inkHex=el('strataInkHex'),fontChoice=el('strataFontChoice');
 const opt=(value,textContent)=>Object.assign(document.createElement('option'),{value,textContent});
 color.append(...Object.keys(tones).map(k=>opt(k,tones[k][0])),opt('custom','自訂色'));
 inkChoice.append(opt('auto','自動黑／白'),...Object.keys(tones).map(k=>opt(k,tones[k][0])),opt('custom','自訂色'));
 const bodyValue=()=>color.value==='custom'?bodyHex.value:color.value;
 const inkValue=()=>inkChoice.value==='custom'?inkHex.value:inkChoice.value;
 function updateSwatches(){
  bodyHex.hidden=color.value!=='custom';
  inkChoice.disabled=mode.value==='engrave';
  inkHex.hidden=inkChoice.value!=='custom'||inkChoice.disabled;
  if(inkChoice.value==='auto')inkChoice.options[0].textContent='自動・'+tones[chooseInk(bodyValue())][0];
 }
 let result,last='',counter=0,timer,oldFocus,customFont=null,fontRevision=0,composing=false;
 const svgNS='http://www.w3.org/2000/svg';
 const dataPath=polys=>polys.map(p=>p.length?'M'+p.map(c=>c[0].toFixed(4)+','+(-c[1]).toFixed(4)).join(' L')+'Z':'').join(' ');
 const desc=()=>{
  const details=productProfiles[profile.value];
  note.textContent=details.measures+'｜'+(details.shape==='bowl'?'只有文字凹刻；膠囊取碗孔與四點卡榫不變。上座與原版直紋下座分開列印。':details.shape==='portrait'?'保留原版長槽；不包含人像主體。':'保留商品圓角與吊孔。字面及底色依圖示分配。');
 };
 const key=()=>[profile.value,name.value,mode.value,bodyValue(),inkValue(),fontChoice.value,fontRevision].join('\u0000');
 function showSvg(first){
  const fig=document.createElement('figure'),cap=document.createElement('figcaption');cap.textContent=result.id==='bowl'?'正面文字輪廓':first?'成品正面示意':result.mode==='fused'?'雙色嵌合輪廓':result.letter?'字槽對位示意':'底件凹刻';
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',cap.textContent);
  const stk=(result.id==='bowl'?result.sketch.cut:result.sketch.plate).flat();
  const x1=Math.min(...stk.map(x=>x[0])),x2=Math.max(...stk.map(x=>x[0])),y1=Math.min(...stk.map(x=>x[1])),y2=Math.max(...stk.map(x=>x[1]));
  const pad=result.id==='bowl'?Math.max(4,(x2-x1)*.10):(x2-x1)*.055;
  svg.setAttribute('viewBox',[x1-pad,-y2-pad,x2-x1+2*pad,y2-y1+2*pad].join(' '));
  function path(polys,fill,stroke='',width=0){
   const p=document.createElementNS(svgNS,'path');p.setAttribute('d',dataPath(polys));p.setAttribute('fill-rule','evenodd');p.setAttribute('fill',fill);
   if(stroke){p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',width);}
   svg.append(p);
  }
  const material=result.bodyTone.hex,ink=result.inkTone.hex;
  if(result.id==='bowl'){
   // Uniform face behind the close-up, with no outline outside the cropped view.
   path([[[x1-pad,y1-pad],[x2+pad,y1-pad],[x2+pad,y2+pad],[x1-pad,y2+pad]]],material);
  }else path(result.sketch.plate,material,result.color==='black'?'#201918':'#a28c76',.23);
  // The outline card shows the exact cut region; a stroke would add width outside the glyphs.
  path(result.sketch.cut,result.color==='black'?'#151313':result.color==='white'?'#c9beb1':'#ad9273',
       result.id==='bowl'?'':result.color==='black'?'#594b43':'#8d755b',result.id==='bowl'?0:.12);
  if(first&&result.letter)path(result.sketch.ink,ink);
  fig.append(svg,cap);return fig;
 }
 let bowlRenderer,bowlCloseUp=false;
 function showBowl(){
  try{
   bowlRenderer||=new THREE.WebGLRenderer({antialias:true,alpha:true});
   bowlRenderer.setSize(450,280,false);
   const scene=new THREE.Scene(),focus=new THREE.Vector3(0,bowlCloseUp?-81:0,bowlCloseUp?78:71);
   const aspect=450/280;
   const glyphXs=result.sketch.cut.flat().map(p=>p[0]);
   const span=Math.max(48,Math.max(...glyphXs)-Math.min(...glyphXs)+15);
   const camera=bowlCloseUp?new THREE.OrthographicCamera(-span/2,span/2,span/aspect/2,-span/aspect/2,1,1600):new THREE.PerspectiveCamera(32,aspect,1,1600);
   if(bowlCloseUp)camera.position.set(27,-205,97);else camera.position.set(110,-320,181);
   camera.up.set(0,0,1);camera.lookAt(focus);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(result.plate.verts,3));g.setIndex(result.plate.tri);
   const clean=toCreasedNormals(g,.30),m=new THREE.MeshStandardMaterial({color:result.bodyTone.hex,roughness:.67});
   scene.add(new THREE.Mesh(clean,m));scene.add(new THREE.HemisphereLight(0xfffbf7,0xb5a89b,bowlCloseUp?1.35:2.5));
   const light=new THREE.DirectionalLight(0xfff7ec,bowlCloseUp?3.3:2.3);
   if(bowlCloseUp)light.position.set(-260,-120,148);else light.position.set(-130,-120,240);
   scene.add(light);
   try{
    bowlRenderer.render(scene,camera);
    const fig=document.createElement('figure'),cap=document.createElement('figcaption');cap.textContent=bowlCloseUp?'凹刻模型近照':'上座模型預覽';
    const canvas=document.createElement('canvas');canvas.width=450;canvas.height=280;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',cap.textContent);
    canvas.getContext('2d').drawImage(bowlRenderer.domElement,0,0);
    const toggle=document.createElement('button');
    toggle.type='button';toggle.className='pill light strata-bowl-view-toggle';
    toggle.id='strataBowlPreviewZoom';toggle.setAttribute('aria-pressed',String(bowlCloseUp));toggle.textContent=bowlCloseUp?'看上座全貌':'近看凹刻';
    toggle.onclick=()=>{if(result?.id!=='bowl')return;bowlCloseUp=!bowlCloseUp;fig.replaceWith(showBowl());el('strataBowlPreviewZoom')?.focus({preventScroll:true});};
    fig.append(canvas,cap,toggle);return fig;
   }finally{clean.dispose();g.dispose();m.dispose();}
  }catch{ return showSvg(true); }
 }
 async function generate(){
  const k=key(),version=++counter;result=null;down.disabled=add.disabled=true;status.dataset.error='no';
  desc();status.textContent='正在驗證母版、計算字槽…';
  const ui={profileId:profile.value,text:name.value,color:bodyValue(),inkColor:inkValue(),mode:mode.value,fontId:fontChoice.value,customFont};
  try{
   const [lib]=await Promise.all([loadKernel(),ui.profileId==='bowl'?loadBowlAssets():null]);
   if(version!==counter||key()!==k)return;
   const r=generateProduct(lib,ui);
   if(version!==counter||key()!==k)return;
   result=r;last=k;prev.replaceChildren(r.id==='bowl'?showBowl():showSvg(true),showSvg(false));
   status.textContent=(r.mode==='fused'?'一個成品、兩個顏色零件。字嵌入 0.60 mm，表面凸出約 0.30 mm。不需膠黏。請用本視窗下載 3MF，保留兩色對位。':r.letter?'字槽深 0.60 mm，單邊間隙 0.20 mm，字面微凸約 0.30 mm。':r.id==='bowl'?('凹刻約 '+r.depth.toFixed(2)+' mm，只刻文字輪廓。上座 3MF 已擺成碗口朝下。'):'凹刻深 0.90 mm，單一底件。')+(r.warnings.length?' '+r.warnings.join(' '):'');
   status.dataset.error='no';down.disabled=false;
   add.disabled=r.mode==='fused';add.title=r.mode==='fused'?'直接下載 3MF 才能保留兩色對位。':'加入畫布';
  }catch(e){
   if(version===counter&&key()===k){status.dataset.error='yes';status.textContent=e.message||'無法製作，請重新選擇。';prev.replaceChildren();}
  }
 }
 function queue(){
  updateSwatches();clearTimeout(timer);counter++;result=null;down.disabled=add.disabled=true;
  status.textContent='正在更新預覽…';status.dataset.error='no';
  if(!composing)timer=setTimeout(generate,155);
 }
 const fusedOption=mode.querySelector('option[value="fused"]');
 function updateProfile(setName=false){
  const p=productProfiles[profile.value],isBase=p.shape==='portrait',isBowl=p.shape==='bowl';
  fusedOption.disabled=fusedOption.hidden=isBase||isBowl;
  const inlay=mode.querySelector('option[value="inlay"]');
  inlay.hidden=inlay.disabled=isBowl;
  mode.disabled=isBowl;
  el('strataBowlLower').hidden=!isBowl;
  prev.classList.toggle('strata-bowl-preview',isBowl);
  el('strataStockColorTitle').textContent=isBowl?'上座顏色':'牌身顏色';
  if(setName){
   name.value=isBase?'':p.sample;
   mode.value=isBowl?'engrave':isBase?'inlay':'fused';
   color.value=p.color;inkChoice.value='auto';
  }else if(isBowl)mode.value='engrave';
  else if(isBase&&mode.value==='fused')mode.value='inlay';
  name.maxLength=p.n*2;
  name.placeholder=isBase?'留空：Forever love':'例如 娜妮 ♥、JODO + 7';
 }
 profile.onchange=()=>{bowlCloseUp=false;updateProfile(true);desc();queue();};
 name.addEventListener('compositionstart',()=>{composing=true;queue();});
 name.addEventListener('compositionend',()=>{composing=false;queue();});
 name.oninput=queue;mode.onchange=queue;color.onchange=queue;inkChoice.onchange=queue;fontChoice.onchange=queue;
 bodyHex.oninput=queue;inkHex.oninput=queue;
 const file=el('strataFont'),fontStatus=el('strataFontStatus');
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  const revision=++fontRevision;clearTimeout(timer);++counter;result=null;down.disabled=add.disabled=true;
  fontStatus.textContent='正在讀取字型…';
  try{
   if(f.size>20*1024**2)throw Error('字型不得大於 20 MB。');
   const parsed=parseLocalFont(await f.arrayBuffer());if(revision!==fontRevision)return;
   customFont=parsed;fontChoice.querySelector('[value=local]').disabled=false;fontChoice.value='local';fontStatus.textContent='已載入：'+f.name;
  }catch(e){if(revision!==fontRevision)return;fontStatus.textContent=e.message;}
  queue();
 };
 el('strataFontClear').onclick=()=>{fontRevision++;file.value='';customFont=null;fontChoice.querySelector('[value=local]').disabled=true;fontChoice.value='product';fontStatus.textContent='已使用商品預設字體。';queue();};
 function close(){clearTimeout(timer);++counter;dialog.classList.add('hidden');onClose?.();oldFocus?.focus({preventScroll:true});}
 el('strataClose').onclick=close;
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
 down.onclick=()=>{if(!result||key()!==last)return;
  const p=result,b=new Blob([export3mf(p)],{type:'model/3mf'}),u=URL.createObjectURL(b),a=document.createElement('a');
  const kind=p.id==='bowl'?'山稜高碗座上座':p.id==='portrait'?'鏤空立座底座':p.id==='ears'?'耳朵款':'圓弧款';
  a.href=u;a.download=kind+'_'+p.name.replace(/[<>:\x22/\\|?*]/g,'_')+'_'+(p.mode==='fused'?'一體雙色':p.letter?'半嵌分件':'純凹刻')+'.3mf';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),5000);
 };
 add.onclick=()=>{if(!result||key()!==last||result.mode==='fused')return;if(addModels(printParts(result)))close();};
 return {open(){
  oldFocus=document.activeElement;dialog.classList.remove('hidden');
  updateProfile();
  name.focus({preventScroll:true});desc();queue();
 }};
}
