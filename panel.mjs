import {loadKernel,generateProduct,export3mf,printParts,productProfiles,tones} from './core.mjs';
export function initStrataPanel({addModels,onClose}){
 const el=id=>document.getElementById(id);
 const dialog=el('strataProductModal'),profile=el('strataProfile'),name=el('strataName'),mode=el('strataMode'),color=el('strataColor'),status=el('strataResult'),prev=el('strataPreview'),note=el('strataNote'),down=el('strataDownload'),add=el('strataAdd');
 let result,last='',counter=0,timer,oldFocus;
 const svgNS='http://www.w3.org/2000/svg';
 const dataPath=polys=>polys.map(p=>p.length?'M'+p.map(c=>c[0].toFixed(4)+','+(-c[1]).toFixed(4)).join(' L')+'Z':'').join(' ');
 const desc=()=>{
  const details=productProfiles[profile.value];
  note.textContent=details.measures+'｜'+(details.shape==='portrait'?'沿用原版長槽；只輸出底座及客製字，不包含人像主體。':'保留原版圓角及項圈掛孔。');
 };
 const key=()=>[profile.value,name.value,mode.value,color.value].join('\u0000');
 function showSvg(first){
  const fig=document.createElement('figure'),cap=document.createElement('figcaption');cap.textContent=first?'成品正面示意':result.letter?'字槽對位示意':'底件凹刻';
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',cap.textContent);
  const stk=result.sketch.plate.flat();
  const x1=Math.min(...stk.map(x=>x[0])),x2=Math.max(...stk.map(x=>x[0])),y1=Math.min(...stk.map(x=>x[1])),y2=Math.max(...stk.map(x=>x[1]));
  const pad=(x2-x1)*.055;
  svg.setAttribute('viewBox',[x1-pad,-y2-pad,x2-x1+2*pad,y2-y1+2*pad].join(' '));
  function path(polys,fill,stroke='',width=0){
   const p=document.createElementNS(svgNS,'path');p.setAttribute('d',dataPath(polys));p.setAttribute('fill-rule','evenodd');p.setAttribute('fill',fill);
   if(stroke){p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',width);}
   svg.append(p);
  }
  const material=tones[result.color][1],ink=tones[result.ink][1];
  path(result.sketch.plate,material,result.color==='black'?'#201918':'#a28c76',.23);
  path(result.sketch.cut,result.color==='black'?'#151313':result.color==='white'?'#c9beb1':'#ad9273',result.color==='black'?'#594b43':'#8d755b',.12);
  if(first&&result.letter)path(result.sketch.ink,ink);
  fig.append(svg,cap);return fig;
 }
 async function generate(){
  const k=key(),version=++counter;result=null;down.disabled=add.disabled=true;status.dataset.error='no';
  desc();status.textContent='正在驗證母版、計算字槽…';
  const ui={profileId:profile.value,text:name.value,color:color.value,mode:mode.value};
  try{
   const lib=await loadKernel();
   if(version!==counter||key()!==k)return;
   const r=generateProduct(lib,ui);
   if(version!==counter||key()!==k)return;
   result=r;last=k;prev.replaceChildren(showSvg(true),showSvg(false));
   status.textContent=(r.letter?'字槽 0.60 mm · 單邊間隙 0.20 mm · 名字凸出約 0.30 mm。':'凹刻 0.90 mm · 單一底件。')+' 已通過模型尺寸與裝配檢查。'+(r.warnings.length?' '+r.warnings.join(' '):'');
   status.dataset.error='no';down.disabled=add.disabled=false;
  }catch(e){
   if(version===counter&&key()===k){status.dataset.error='yes';status.textContent=e.message||'無法製作，請重新選擇。';prev.replaceChildren();}
  }
 }
 function queue(){
  clearTimeout(timer);counter++;result=null;down.disabled=add.disabled=true;
  status.textContent='正在更新預覽…';status.dataset.error='no';
  timer=setTimeout(generate,105);
 }
 profile.onchange=()=>{
  const p=productProfiles[profile.value];name.value=p.shape==='portrait'?'':p.sample;name.maxLength=p.n;
  name.placeholder=p.shape==='portrait'?'留空：Forever love':'輸入大寫英數';
  color.value=p.color;desc();queue();
 };
 name.oninput=queue;mode.onchange=queue;color.onchange=queue;
 function close(){clearTimeout(timer);++counter;dialog.classList.add('hidden');onClose?.();oldFocus?.focus({preventScroll:true});}
 el('strataClose').onclick=close;
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
 down.onclick=()=>{if(!result||key()!==last)return;
  const p=result,b=new Blob([export3mf(p)],{type:'model/3mf'}),u=URL.createObjectURL(b),a=document.createElement('a');
  const kind=p.id==='portrait'?'鏤空立座底座':p.id==='ears'?'耳朵款':'圓弧款';
  a.href=u;a.download=kind+'_'+p.name+'_'+(p.letter?'半嵌分件':'純凹刻')+'.3mf';a.click();
  setTimeout(()=>URL.revokeObjectURL(u),5000);
 };
 add.onclick=()=>{if(!result||key()!==last)return;if(addModels(printParts(result)))close();};
 return {open(){
  oldFocus=document.activeElement;dialog.classList.remove('hidden');
  const p=productProfiles[profile.value];name.maxLength=p.n;
  name.focus({preventScroll:true});desc();queue();
 }};
}
