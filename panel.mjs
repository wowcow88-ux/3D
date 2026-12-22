import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadKernel,loadBowlAssets,loadDualAssets,loadArchAssets,loadFlutedAssets,loadBathAssets,loadEnglishFont,exportDualZip,parseLocalFont,generateProduct,export3mf,printParts,productProfiles,tones,flutedTones,bathTones,bathFonts,chooseInk} from './core.mjs?v=bath-no-bottom-logo-v3';
export function initStrataPanel({addModels,onClose}){
 const el=id=>document.getElementById(id);
 const dialog=el('strataProductModal'),profile=el('strataProfile'),name=el('strataName'),mode=el('strataMode'),color=el('strataColor'),status=el('strataResult'),prev=el('strataPreview'),note=el('strataNote'),down=el('strataDownload'),add=el('strataAdd');
 const phone=el('strataPhone');
 const nameRight=el('strataDualRight'),colorRight=el('strataDualRightColor'),rightHex=el('strataDualRightHex');
 const dualState={leftChoice:'almond',leftHex:'#d6b990',rightChoice:'green',rightHex:'#6a8268'};
 const inkChoice=el('strataInk'),bodyHex=el('strataBodyHex'),inkHex=el('strataInkHex'),fontChoice=el('strataFontChoice');
 const flutedState={choice:'fluted-olive'},bathState={choice:'bath-oat',name:'',font:'product'};
 const opt=(value,textContent)=>Object.assign(document.createElement('option'),{value,textContent});
 color.append(...Object.keys(tones).map(k=>opt(k,tones[k][0])),opt('custom','自訂色'));
 colorRight.append(...Object.keys(tones).map(k=>opt(k,tones[k][0])),opt('custom','自訂色'));
 colorRight.value=dualState.rightChoice;
 inkChoice.append(opt('auto','自動黑／白'),...Object.keys(tones).map(k=>opt(k,tones[k][0])),opt('custom','自訂色'));
 const bodyValue=()=>color.value==='custom'?bodyHex.value:color.value;
 const rightValue=()=>colorRight.value==='custom'?rightHex.value:colorRight.value;
 const inkValue=()=>inkChoice.value==='custom'?inkHex.value:inkChoice.value;
 function updateBathFonts(){
  const isBath=productProfiles[profile.value]?.shape==='bath';
  const cjk=isBath&&/\p{Unified_Ideograph}/u.test(name.value);
  fontChoice.querySelector('optgroup').label=isBath?'英文字體（僅英數）':'英文字體（中文字用思源黑體）';
  for(const o of fontChoice.options){
   o.disabled=o.value==='local'?isBath||!customFont:isBath&&(!bathFonts.includes(o.value)||(cjk&&o.value.endsWith('-english')));
  }
  if(fontChoice.selectedOptions[0]?.disabled)fontChoice.value='product';
 }
 function updateSwatches(){
  updateBathFonts();
  bodyHex.hidden=color.value!=='custom';
  rightHex.hidden=colorRight.value!=='custom';
  if(profile.value==='fluted')flutedState.choice=color.value;
  if(productProfiles[profile.value]?.shape==='bath')Object.assign(bathState,{choice:color.value,name:name.value,font:fontChoice.value});
  if(profile.value==='dual')Object.assign(dualState,{leftChoice:color.value,leftHex:bodyHex.value,rightChoice:colorRight.value,rightHex:rightHex.value});
  inkChoice.disabled=['engrave','raised'].includes(mode.value);
  inkHex.hidden=inkChoice.value!=='custom'||inkChoice.disabled;
  if(inkChoice.value==='auto')inkChoice.options[0].textContent='自動・'+tones[chooseInk(bodyValue())][0];
 }
 let result,last='',counter=0,timer,oldFocus,customFont=null,fontRevision=0,composing=false;
 const svgNS='http://www.w3.org/2000/svg';
 const dataPath=polys=>polys.map(p=>p.length?'M'+p.map(c=>c[0].toFixed(4)+','+(-c[1]).toFixed(4)).join(' L')+'Z':'').join(' ');
 const desc=()=>{
  const details=productProfiles[profile.value];
  note.textContent=details.measures+'｜'+(details.shape==='bath'?'前方同色凸字高 1.2 mm，可選字體；英數（含字間空格）最多 12 字，或繁體中文字最多 6 字（內建字型有字才可匯出），留白不加字。保留 Ø32 牙刷槽、Ø84 杯槽、膠囊瀝水孔、槽內層物所 LOGO 與原版卡扣；底面無刻字、保留止滑墊凹槽；'+(details.mount?'主體與固定板分件、3MF 內各自平放。':'無背板、主體平底朝下。'):details.shape==='fluted'?'正面名字凹刻約 1 mm，留白不刻名字；底面 LOGO 和四個止滑墊凹槽都保留。匯出只含一體成形碗座，不含不鏽鋼內碗。':details.shape==='arch'?'正面名字凹刻 1 mm；留白不刻名字，底面仍有層物所 LOGO。碗槽、取碗孔與止滑孔維持原尺寸。':details.shape==='dual'?'左右各自配色、刻字或留白，兩座底面皆保留層物所 LOGO。每側限 12 個英數字元（含空格）或 5 個中文字。左公扣、右母槽（較鬆版），兩座可直接拼合，不必裝磁鐵。':details.shape==='bowl'?'上座名字可留白，保留兩側膠囊取碗孔。110 mm 上座採較鬆配合；請另下載附層物所 LOGO 的匹配下座，下座卡榫不變。':details.shape==='portrait'?'保留原版長槽；不包含人像主體。':'保留商品圓角與吊孔。字面及底色依圖示分配。');
 };
 const key=()=>[profile.value,name.value,phone.value,profile.value==='dual'?nameRight.value:'',mode.value,bodyValue(),profile.value==='dual'?rightValue():'',inkValue(),fontChoice.value,fontRevision].join('\u0000');
 function showSvg(first){
  const fig=document.createElement('figure'),cap=document.createElement('figcaption');cap.textContent=result.profile.shape==='bath'?'前方文字與原版底座輪廓':['arch','fluted'].includes(result.id)?(result.name?'正面文字輪廓':'原版無字外形'):result.id==='bowl'?'正面文字輪廓':first?'成品正面示意':result.mode==='fused'?'雙色嵌合輪廓':result.letter?'字槽對位示意':'底件凹刻';
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',cap.textContent);
  const detail=['bowl','arch','fluted'].includes(result.id)&&result.sketch.cut.length;
  const stk=(detail?result.sketch.cut:result.sketch.plate).flat();
  const x1=Math.min(...stk.map(x=>x[0])),x2=Math.max(...stk.map(x=>x[0])),y1=Math.min(...stk.map(x=>x[1])),y2=Math.max(...stk.map(x=>x[1]));
  const pad=detail?Math.max(4,(x2-x1)*.10):(x2-x1)*.055;
  svg.setAttribute('viewBox',[x1-pad,-y2-pad,x2-x1+2*pad,y2-y1+2*pad].join(' '));
  function path(polys,fill,stroke='',width=0){
   const p=document.createElementNS(svgNS,'path');p.setAttribute('d',dataPath(polys));p.setAttribute('fill-rule','evenodd');p.setAttribute('fill',fill);
   if(stroke){p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',width);}
   svg.append(p);
  }
  const material=result.bodyTone.hex,ink=result.inkTone.hex;
  if(detail){
   // Uniform face behind the close-up, with no outline outside the cropped view.
   path([[[x1-pad,y1-pad],[x2+pad,y1-pad],[x2+pad,y2+pad],[x1-pad,y2+pad]]],material);
  }else path(result.sketch.plate,material,result.color==='black'?'#201918':'#a28c76',.23);
  // The outline card shows the exact cut region; a stroke would add width outside the glyphs.
  path(result.sketch.cut,result.color==='black'?'#151313':result.color==='white'?'#c9beb1':'#ad9273',
       detail?'':result.color==='black'?'#594b43':'#8d755b',detail?0:.12);
  if(first&&result.letter)path(result.sketch.ink,ink);
  fig.append(svg,cap);return fig;
 }
 let bowlRenderer,bowlCloseUp=false,flutedUnder=false,bathRear=false;
 function applyEngravingShadow(geometry,mask){
  if(!mask)return;
  const rgb=new Float32Array(mask.length*9);
  for(let i=0;i<mask.length;i++)rgb.fill(mask[i],i*9,i*9+9);
  geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
 }
 function showBowl(){
  try{
   bowlRenderer||=new THREE.WebGLRenderer({antialias:true,alpha:true});
   bowlRenderer.setSize(450,280,false);
   const arch=result.id==='arch',fluted=result.id==='fluted',under=fluted&&flutedUnder,scene=new THREE.Scene();
   const focus=fluted?new THREE.Vector3(0,0,under?12:36):new THREE.Vector3(0,bowlCloseUp?(arch?-78:-81):0,bowlCloseUp?(arch?92:78):(arch?65:71));
   const aspect=450/280;
   const glyphXs=result.sketch.cut.flat().map(p=>p[0]);
   const span=Math.max(48,Math.max(...glyphXs)-Math.min(...glyphXs)+15);
   const camera=bowlCloseUp?new THREE.OrthographicCamera(-span/2,span/2,span/aspect/2,-span/aspect/2,1,1600):new THREE.PerspectiveCamera(32,aspect,1,1600);
   if(fluted)camera.position.set(...(under?[25,-145,-235]:[24,-275,139]));
   else if(arch){if(bowlCloseUp)camera.position.set(6,-205,108);else camera.position.set(47,-330,158);}
   else if(bowlCloseUp)camera.position.set(27,-205,97);else camera.position.set(110,-320,181);
   camera.up.set(0,0,1);camera.lookAt(focus);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(result.plate.verts,3));g.setIndex(result.plate.tri);
   const clean=toCreasedNormals(g,.30);
   if(arch&&result.name){
    const a=clean.getAttribute('position'),rgb=new Float32Array(a.count*3).fill(1);
    for(let v=0;v<a.count;v+=3){
     const x=(a.getX(v)+a.getX(v+1)+a.getX(v+2))/3;
     const y=(a.getY(v)+a.getY(v+1)+a.getY(v+2))/3;
     const z=(a.getZ(v)+a.getZ(v+1)+a.getZ(v+2))/3;
     if(Math.abs(x)>30.1||z<85.0||z>99.3)continue;
     const t=(z-84)/15,rx=z<=99?83.25-1.8*t:81.45-(z-99)*1.4/13,ry=z<=99?80.3-1.15*t:79.15-(z-99)*1.15/13,recess=y+ry*Math.sqrt(1-x*x/(rx*rx));
     if(recess>.23&&recess<1.2)rgb.fill(.34,v*3,(v+3)*3);
    }
    clean.setAttribute('color',new THREE.BufferAttribute(rgb,3));
   }
   if(fluted&&result.name){
    const a=clean.getAttribute('position'),rgb=new Float32Array(a.count*3).fill(1);
    for(let i=0;i<a.count;i+=3){
     const x=(a.getX(i)+a.getX(i+1)+a.getX(i+2))/3;
     const y=(a.getY(i)+a.getY(i+1)+a.getY(i+2))/3;
     const z=(a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3;
     if(Math.abs(x)>17.06||y> -57||z<51.45||z>66.55)continue;
     const t=(z-43)/34.3,recess=67.1-5.4*t-Math.hypot(x,y);
     if(recess>.16&&recess<1.12)rgb.fill(.53,i*3,(i+3)*3);
    }
    clean.setAttribute('color',new THREE.BufferAttribute(rgb,3));
   }
   if(!arch&&!fluted)applyEngravingShadow(clean,result.previewShadow);
   const m=new THREE.MeshStandardMaterial({color:result.bodyTone.hex,roughness:.67,vertexColors:arch||fluted?!!result.name:!!result.previewShadow});
   scene.add(new THREE.Mesh(clean,m));scene.add(new THREE.HemisphereLight(0xfffbf7,0xb5a89b,bowlCloseUp?1.35:2.5));
   const light=new THREE.DirectionalLight(0xfff7ec,bowlCloseUp?3.3:2.3);
   if(under)light.position.set(-80,-100,-150);else if(bowlCloseUp)light.position.set(-260,-120,148);else light.position.set(-130,-120,240);
   scene.add(light);
   try{
    bowlRenderer.render(scene,camera);
    const fig=document.createElement('figure'),cap=document.createElement('figcaption');cap.textContent=fluted?(under?'底部 LOGO 與止滑凹槽':'直紋飼料碗座預覽'):bowlCloseUp?'凹刻模型近照':arch?'拱門碗座模型預覽':'上座模型預覽';
    const canvas=document.createElement('canvas');canvas.width=450;canvas.height=280;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',cap.textContent);
    canvas.getContext('2d').drawImage(bowlRenderer.domElement,0,0);
    const toggle=document.createElement('button');
    toggle.type='button';toggle.className='pill light strata-bowl-view-toggle';
    toggle.id='strataBowlPreviewZoom';toggle.setAttribute('aria-pressed',String(fluted?under:bowlCloseUp));toggle.textContent=fluted?(under?'看碗座正面':'看底部 LOGO'):bowlCloseUp?(arch?'看碗座全貌':'看上座全貌'):'近看凹刻';
    toggle.onclick=()=>{if(!['bowl','arch','fluted'].includes(result?.id))return;if(fluted)flutedUnder=!flutedUnder;else bowlCloseUp=!bowlCloseUp;fig.replaceWith(showBowl());el('strataBowlPreviewZoom')?.focus({preventScroll:true});};
    fig.append(canvas,cap);if(result.name||fluted)fig.append(toggle);return fig;
   }finally{clean.dispose();g.dispose();m.dispose();}
  }catch{ return showSvg(true); }
 }
 function showBath(){
  const fig=document.createElement('figure'),cap=document.createElement('figcaption');
  cap.textContent=result.profile.title+'・'+(result.name?'凸字：'+result.name:'不加字')+'・'+result.bodyTone.name;
  try{
   bowlRenderer||=new THREE.WebGLRenderer({antialias:true,alpha:true});
   bowlRenderer.setSize(560,330,false);
   const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-120,120,120*330/560,-120*330/560,1,1600),resources=[];
   camera.position.set(...(bathRear?[112,270,160]:[-100,-250,215]));camera.up.set(0,0,1);camera.lookAt(0,0,26);
   function object(mesh){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(mesh.verts,3));g.setIndex(mesh.tri);
    const clean=toCreasedNormals(g,.35),material=new THREE.MeshStandardMaterial({color:result.bodyTone.hex,roughness:.65});
    resources.push(g,clean,material);const obj=new THREE.Mesh(clean,material);scene.add(obj);return obj;
   }
   object(result.plate);
   if(result.mount){const m=object(result.mount);m.scale.y=-1;m.position.set(0,bathRear?86:52,34-48.13695);}
   scene.add(new THREE.HemisphereLight(0xfffbf7,0xa88f79,1.4));
   const light=new THREE.DirectionalLight(0xfff7ec,3);light.position.set(-180,bathRear?150:-220,200);scene.add(light);
   try{
    bowlRenderer.render(scene,camera);
    const canvas=document.createElement('canvas');canvas.width=560;canvas.height=330;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',bathRear?'主體與固定板背面分解預覽':'客製同色凸字 3D 預覽');
    canvas.getContext('2d').drawImage(bowlRenderer.domElement,0,0);fig.append(canvas,cap);
    if(result.mount){const toggle=document.createElement('button');toggle.type='button';toggle.className='pill light strata-bowl-view-toggle';toggle.textContent=bathRear?'看正面凸字':'看背面分解固定板';toggle.setAttribute('aria-pressed',String(bathRear));toggle.onclick=()=>{bathRear=!bathRear;fig.replaceWith(showBath());};fig.append(toggle);}
    return fig;
   }finally{resources.forEach(x=>x.dispose());}
  }catch{return showSvg(true);}
 }
 function showDual(){
  const fig=document.createElement('figure'),cap=document.createElement('figcaption');
  const names=document.createElement('div');names.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;overflow-wrap:anywhere';
  result.sides.forEach(x=>{const label=document.createElement('span');label.textContent=x.side+'：'+(x.name||'不刻字')+'・'+x.bodyTone.name;
   const swatch=document.createElement('i');swatch.setAttribute('aria-hidden','true');swatch.style.cssText='display:inline-block;width:10px;height:10px;border:1px solid #6f6357;border-radius:50%;margin-right:5px;background:'+x.bodyTone.hex;
   label.prepend(swatch);names.append(label);});
  cap.append(names);
  try{
   bowlRenderer||=new THREE.WebGLRenderer({antialias:true,alpha:true});
   bowlRenderer.setSize(560,270,false);
   const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-157,157,157*270/560,-157*270/560,1,1600),resources=[];
   camera.position.set(0,-530,204);camera.up.set(0,0,1);camera.lookAt(0,0,43);
   result.sides.forEach((side,i)=>{
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(side.plate.verts,3));g.setIndex(side.plate.tri);
    const clean=toCreasedNormals(g,.30);
    applyEngravingShadow(clean,side.previewShadow);
    const material=new THREE.MeshStandardMaterial({color:side.bodyTone.hex,roughness:.67,vertexColors:!!side.previewShadow});
    resources.push(g,clean,material);
    const obj=new THREE.Mesh(clean,material);obj.position.x=i?67.01:-67.01;scene.add(obj);
   });
   scene.add(new THREE.HemisphereLight(0xfffbf7,0xa88f79,1.35));
   const light=new THREE.DirectionalLight(0xfff7ec,3);light.position.set(-260,-160,180);scene.add(light);
   try{
    bowlRenderer.render(scene,camera);
    const canvas=document.createElement('canvas');canvas.width=560;canvas.height=270;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','左座與右座組裝預覽');
    canvas.getContext('2d').drawImage(bowlRenderer.domElement,0,0);fig.append(canvas);
   }finally{resources.forEach(x=>x.dispose());}
  }catch{}
  fig.append(cap);return fig;
 }
 async function generate(){
  const k=key(),version=++counter;result=null;down.disabled=add.disabled=true;status.dataset.error='no';
  desc();status.textContent='正在驗證母版、計算字槽…';
  const ui={profileId:profile.value,text:name.value,phone:phone.value,textRight:nameRight.value,color:bodyValue(),colorRight:profile.value==='dual'?rightValue():undefined,inkColor:inkValue(),mode:mode.value,fontId:fontChoice.value,customFont};
  try{
   const [lib]=await Promise.all([loadKernel(),ui.profileId==='bowl'?loadBowlAssets():ui.profileId==='dual'?loadDualAssets():ui.profileId==='arch'?loadArchAssets():ui.profileId==='fluted'?loadFlutedAssets():productProfiles[ui.profileId]?.shape==='bath'?loadBathAssets():null,loadEnglishFont(ui.fontId)]);
   if(version!==counter||key()!==k)return;
   const r=generateProduct(lib,ui);
   if(version!==counter||key()!==k)return;
   result=r;last=k;if(r.id==='dual')prev.replaceChildren(showDual());else if(r.profile.shape==='bath')prev.replaceChildren(showBath());else prev.replaceChildren(['bowl','arch','fluted'].includes(r.id)?showBowl():showSvg(true),showSvg(false));
   status.textContent=(r.profile.shape==='bath'?((r.name?'所選字體同色凸字 1.2 mm。':'前方無字。')+(r.mount?'主體與獨立固定板皆已平放於 3MF。':'主體 3MF 已平底朝下。')):r.id==='fluted'?((r.name?'凹刻約 1 mm，只刻文字輪廓。':'正面無字。')+'保留底部 LOGO，3MF 已平底朝下。'):r.id==='arch'?(r.name?'正面凹刻 1.00 mm，只刻文字輪廓。3MF 已平底朝下。':'無文字，3MF 為原版碗座，平底朝下。'):r.id==='dual'?((r.names.some(Boolean)?'有填寫的碗座凹刻 '+r.depth.toFixed(2)+' mm；':'兩座皆無字；')+'ZIP 內含左座公扣與右座母槽兩個 3MF，保留各自配色。'):r.mode==='fused'?'一個成品、兩個顏色零件。字嵌入 0.60 mm，表面凸出約 0.30 mm。不需膠黏。請用本視窗下載 3MF，保留兩色對位。':r.letter?'字槽深 0.60 mm，單邊間隙 0.20 mm，字面微凸約 0.30 mm。':r.id==='bowl'?((r.name?'凹刻 '+r.depth.toFixed(2)+' mm（名義深度），只刻文字輪廓。':'無文字，匯出原版上座。')+'上座 3MF 已擺成碗口朝下。'):'凹刻深 0.90 mm，單一底件。')+(r.warnings.length?' '+r.warnings.join(' '):'');
   status.dataset.error='no';down.disabled=false;
   add.disabled=r.mode==='fused'||r.id==='dual';add.title=r.id==='dual'?'左右座需分開列印，請下載 ZIP。':r.mode==='fused'?'直接下載 3MF 才能保留兩色對位。':'加入畫布';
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
  const p=productProfiles[profile.value],isBase=p.shape==='portrait',isBowl=p.shape==='bowl',isDual=p.shape==='dual',isArch=p.shape==='arch',isFluted=p.shape==='fluted',isBath=p.shape==='bath',engraveOnly=isBowl||isDual||isArch||isFluted,lockedMode=engraveOnly||isBath;
  const palette=isBath?bathTones:isFluted?flutedTones:tones,selection=color.value;
  color.replaceChildren(...Object.keys(palette).map(k=>opt(k,palette[k][0])),...(isFluted||isBath?[]:[opt('custom','自訂色')]));
  color.value=isBath?bathState.choice:isFluted?flutedState.choice:([...(color.options)].some(o=>o.value===selection)?selection:p.color);
  fusedOption.disabled=fusedOption.hidden=isBase||lockedMode;
  const inlay=mode.querySelector('option[value="inlay"]');
  inlay.hidden=inlay.disabled=lockedMode;
  const engrave=mode.querySelector('option[value="engrave"]');
  const raised=mode.querySelector('option[value="raised"]');
  engrave.hidden=engrave.disabled=isBath;raised.hidden=raised.disabled=!isBath;
  mode.disabled=lockedMode;
  fontChoice.disabled=false;
  if(isBath)fontChoice.value=bathState.font;
  el('strataFontBox').hidden=isBath;
  el('strataBowlLower').hidden=!isBowl;
  prev.classList.toggle('strata-bowl-preview',isBowl||isArch||isFluted);
  prev.classList.toggle('strata-dual-preview',isDual||isBath);
  el('strataDualRightRow').hidden=!isDual;
  el('strataDualRightColorRow').hidden=!isDual;
  el('strataInkRow').hidden=isDual||isFluted||isBath;
  el('strataPhoneRow').hidden=!['ears','round'].includes(p.shape);
  el('strataNameLabel').textContent=isDual?'左座名稱':'客製文字';
  el('strataDownloadLabel').textContent=isDual?'下載左右座 ZIP':'下載 3MF';
  el('strataStockColorTitle').textContent=isDual?'左座顏色':isBowl?'上座顏色':isFluted?'碗座顏色':isBath?'收納架顏色':'牌身顏色';
  if(setName){
   name.value=isBath?bathState.name:isBase?'':p.sample;
   phone.value='';
   nameRight.value=isDual?p.sampleRight:'';
   mode.value=isBath?'raised':engraveOnly?'engrave':isBase?'inlay':'fused';
   color.value=isBath?bathState.choice:isDual?dualState.leftChoice:isFluted?flutedState.choice:p.color;
   if(isDual){
    bodyHex.value=dualState.leftHex;
    colorRight.value=dualState.rightChoice;
    rightHex.value=dualState.rightHex;
   }
   inkChoice.value='auto';
  }else if(isBath)mode.value='raised';
  else if(engraveOnly)mode.value='engrave';
  else if(isBase&&['fused','raised'].includes(mode.value))mode.value='inlay';
  else if(mode.value==='raised')mode.value='fused';
  updateBathFonts();
  name.maxLength=p.n*2;
  name.placeholder=isBath?'留白不加字，例如 Mei 或 娜妮':isDual||isArch||isFluted?'留白不刻字':isBase?'留空：Forever love':'例如 娜妮 ♥、JODO + 7';
 }
 profile.onchange=()=>{bowlCloseUp=false;flutedUnder=false;bathRear=false;updateProfile(true);desc();queue();};
 for(const input of [name,nameRight]){input.addEventListener('compositionstart',()=>{composing=true;queue();});input.addEventListener('compositionend',()=>{composing=false;queue();});}
 nameRight.oninput=phone.oninput=queue;
 name.oninput=queue;mode.onchange=queue;color.onchange=queue;colorRight.onchange=queue;inkChoice.onchange=queue;fontChoice.onchange=queue;
 bodyHex.oninput=queue;rightHex.oninput=queue;inkHex.oninput=queue;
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
  const p=result,isDual=p.id==='dual',b=new Blob([isDual?exportDualZip(p):export3mf(p)],{type:isDual?'application/zip':'model/3mf'}),u=URL.createObjectURL(b),a=document.createElement('a');
  const kind=p.profile.shape==='bath'?'直紋浴室收納架_190mm_'+(p.id==='bath-adhesive'?'雙面膠壁掛':p.id==='bath-screw'?'螺絲鎖牆':'桌面'):p.id==='fluted'?'直紋飼料碗_110mm':p.id==='arch'?'拱門高碗座_140mm':p.id==='bowl'?'山稜高碗座_110mm_較鬆上座':p.id==='portrait'?'鏤空立座底座':p.id==='ears'?'耳朵款':'圓弧款';
  a.href=u;a.download=isDual?'雙石拼接碗_110mm_左右卡扣座.zip':kind+'_'+(p.name||'無字').replace(/[<>:\x22/\\|?*]/g,'_')+'_'+(p.profile.shape==='bath'?(p.name?'同色凸字_'+p.fontId:'無字原版'):p.mode==='fused'?'一體雙色':p.letter?'半嵌分件':'純凹刻')+'.3mf';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),5000);
 };
 add.onclick=()=>{if(!result||key()!==last||result.mode==='fused'||result.id==='dual')return;if(addModels(printParts(result)))close();};
 return {open(){
  oldFocus=document.activeElement;dialog.classList.remove('hidden');
  updateProfile();
  name.focus({preventScroll:true});desc();queue();
 }};
}
