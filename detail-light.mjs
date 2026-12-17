import {
 Color, CustomBlending, DepthFormat, DepthTexture, DstColorFactor,
 Mesh, MeshNormalMaterial, NearestFilter, NoBlending, OneFactor, OrthographicCamera,
 PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget, ZeroFactor
} from 'three';

// Screen-space occlusion from an opt-in, model-only depth/normal buffer.
export function createDetailLight(renderer,scene,camera,models){
 const normal=new MeshNormalMaterial({blending:NoBlending});
 const cleanNormal=new MeshNormalMaterial({blending:NoBlending,opacity:0,transparent:true});
 const depth=new DepthTexture(1,1,UnsignedIntType);
 depth.format=DepthFormat;depth.minFilter=NearestFilter;depth.magFilter=NearestFilter;
 const target=new WebGLRenderTarget(1,1,{minFilter:NearestFilter,magFilter:NearestFilter,depthTexture:depth,generateMipmaps:false});
 const fxScene=new Scene(), fxCamera=new OrthographicCamera(-1,1,1,-1,0,2);
 const material=new ShaderMaterial({
  uniforms:{nMap:{value:target.texture},depthMap:{value:depth},invP:{value:camera.projectionMatrixInverse},px:{value:new Vector2(1,1)}},
  vertexShader:`varying vec2 screenUV;
    void main(){screenUV=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
  fragmentShader:`varying vec2 screenUV;
    uniform sampler2D nMap,depthMap;
    uniform mat4 invP; uniform vec2 px;
    vec3 pos(vec2 uv,float depth){
     vec4 p=invP*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);
     return p.xyz/p.w;
    }
    vec2 texelCenter(vec2 uv){return (floor(uv/px)+0.5)*px;}
    void main(){
     vec2 uv0=texelCenter(screenUV);
     float z=texture2D(depthMap,uv0).x;
     if(z>=0.999999)discard;
     vec4 pixelNormal=texture2D(nMap,uv0);
     if(pixelNormal.a<0.5)discard; // clean engravings remain depth blockers, without a synthetic halo
     vec3 center=pos(uv0,z), n=normalize(pixelNormal.xyz*2.0-1.0);
     float unit=abs(pos(uv0+vec2(px.x,0.0),z).x-center.x);
     float limit=clamp(unit*37.0,1.15,28.0), ao=0.0;
     for(int j=0;j<10;j++){
      float angle=(float(j)+0.33)*0.62831853;
      vec2 axis=vec2(cos(angle),sin(angle))*px; float horizon=0.0;
      for(int k=0;k<3;k++){
       float r=k==0?2.2:(k==1?5.4:11.8);
       vec2 uv=texelCenter(uv0+axis*r);
       if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)continue;
       float d=texture2D(depthMap,uv).x;
       if(d>=0.999999)continue;
       vec3 v=pos(uv,d)-center;float dist=length(v);
       if(dist<max(0.035,unit*0.75)||dist>limit)continue;
       float rise=dot(n,v);
       if(rise<max(.105,unit*.27))continue;
       float cavity=max(0.0,(rise/dist-0.10))* (1.0-smoothstep(limit*.2,limit,dist));
       horizon=max(horizon,cavity);
      }
      ao+=horizon;
     }
     float shade=1.0-min(0.54,ao*0.19);
     gl_FragColor=vec4(vec3(shade),1.0);
    }`,
  transparent:true, toneMapped:false, depthTest:false, depthWrite:false,
  blending:CustomBlending, blendSrc:DstColorFactor, blendDst:ZeroFactor,
  blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor
 });
 const geom=new PlaneGeometry(2,2), quad=new Mesh(geom,material);quad.frustumCulled=false;fxScene.add(quad);
 const prevColor=new Color();
 let w=0,h=0;
 return {
  render(width,height){
   if(!width||!height||!models.children.length)return;
   const ratio=Math.min(1,1050/Math.max(width,height));
   const nextW=Math.max(1,Math.round(width*ratio)),nextH=Math.max(1,Math.round(height*ratio));
   if(w!==nextW||h!==nextH){w=nextW;h=nextH;target.setSize(w,h);material.uniforms.px.value.set(1/w,1/h);}
   const mask=camera.layers.mask, auto=renderer.autoClear, shadow=renderer.shadowMap.enabled, alpha=renderer.getClearAlpha(), prev=renderer.getRenderTarget(), oldMaterial=scene.overrideMaterial;
   renderer.getClearColor(prevColor);
   const masks=[];
   try{
    models.traverse(obj=>{
     if(!obj.isMesh||((obj.layers.mask&mask)===0))return;
     masks.push([obj,obj.layers.mask,obj.material]);
     obj.layers.enable(31);
     obj.material=obj.userData.cleanEngravePreview?cleanNormal:normal;
    });
    camera.layers.set(31);
    scene.overrideMaterial=null;
    renderer.autoClear=false;renderer.shadowMap.enabled=false;
    renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);
    renderer.clear();
    renderer.render(scene,camera);
    renderer.setRenderTarget(prev);
    renderer.render(fxScene,fxCamera);
   }finally{
    for(const [obj,old,material] of masks){obj.layers.mask=old;obj.material=material;}
    camera.layers.mask=mask;scene.overrideMaterial=oldMaterial;
    renderer.setRenderTarget(prev);renderer.setClearColor(prevColor,alpha);
    renderer.autoClear=auto;renderer.shadowMap.enabled=shadow;
   }
  },
  dispose(){target.dispose();normal.dispose();cleanNormal.dispose();material.dispose();geom.dispose();}
 };
}
