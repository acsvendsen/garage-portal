/* Shared product-reference roof geometry. Same source shapes in both views.
 * D222/D225 limits apply: exterior reference, unfinished endings, no mounting approval. */
window.GarageRoof = (() => {
  const choices = {
    domino: {profile:'domino',kind:0, repeat:[.225,.348], name:'Domino', label:'Domino · naturrød tegl', look:'En bred, flad sten med tydelig fodkant. Prøv både lige og forskudte fuger på den samme garage.', color:0xce7046},
    'domino-copper': {profile:'domino',kind:0,repeat:[.225,.348],name:'Domino · kobberrød',label:'Domino · kobberrød engoberet',look:'Samme stenform som naturrød, med en mørkere rødbrun farveretning. Engobe er en indbrændt keramisk farvebehandling. Farven her er en fotoafledt tilnærmelse; se produktkilden og en fysisk prøve.',color:0x99412d},
    mikado: {kind:1, repeat:[.229,.357], name:'Mikado', label:'Mikado · naturrød tegl', look:'Også en bred, flad teglflade, med en diskret skrå fodkant. Stenrytmen er lidt større end Domino. Forskellen ses bedst tæt på. Mikado kan vises med både lige og forskudte fuger.', color:0xb67550},
    decra: {kind:2, repeat:[.18,.369], name:'Decra Classic', label:'Decra Classic · skematisk profil', look:'Dette valg er stadig en skematisk overfladevisning. Decras fulde fysiske bølgeprofil er endnu ikke dokumenteret og er derfor ikke rettet til en faktisk 3D-plade. Tydelige bølger og en kornet overflade. Bølgesporene flugter mellem rækkerne. Det er stål belagt med stengranulat; profilsporene er ikke pladernes montagesamlinger.', color:0x9d5a40}
  };
  function create({T, renderer, reference, products}) {
    const scene=new T.Scene(),roofReferencePlanes=reference,roofProducts=products;
    let laying='staggered';
  function geometry(p,i,uv) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    if(uv) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(Array.from(i));
    g.computeVertexNormals();
    return g;
  }
  const pattern = `
    varying vec2 vRoofUv;
    uniform vec2 roofRepeat;
    uniform float roofKind;
    float roofRandom(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    vec3 roofPattern(vec2 uv) {
      vec2 q=uv/roofRepeat;
      float row=floor(q.y);
      float isSteel=step(1.5,roofKind);
      q.x+=mod(row,2.0)*.5*(1.0-isSteel);
      vec2 f=fract(q);
      vec2 aa=max(fwidth(q),vec2(.001));
      float seamX=1.0-smoothstep(.005,.012+aa.x,min(f.x,1.0-f.x));
      float seamY=1.0-smoothstep(.006,.026+aa.y,f.y);
      float tone=1.0;
      float relief=0.0;
      if(roofKind<1.5) {
        float tile=roofRandom(vec2(floor(q.x),row));
        tone=.96+.08*tile;
        tone*=1.0-.20*seamX;
        tone*=1.0-.30*seamY;
        float foot=roofKind<.5 ? .028 : .085;
        float edge=(1.0-smoothstep(foot,foot+aa.y,f.y))*smoothstep(.012,.024+aa.y,f.y);
        tone+=edge*(roofKind<.5?.055:.10);
        relief=(1.0-seamY)*.045+(1.0-seamX)*.013+edge*.018;
      } else {
        // Scalloped row outline and aligned wave channels, as seen in the
        // official Danish red laid-field photograph. No physical depth.
        float wave=.5-.5*cos(f.x*6.28318530718);
        float fy=fract(q.y+wave*.09);
        float lap=1.0-smoothstep(.008,.04+aa.y,fy);
        tone=(.90+.13*wave)*(1.0-.30*lap);
        relief=wave*.18+(1.0-lap)*.045;
      }
      float grain=roofRandom(floor(uv*(roofKind>1.5?1600.0:800.0)))-.5;
      float grainVisibility=1.0-smoothstep(.001,.006,length(fwidth(uv)));
      tone+=grain*grainVisibility*(roofKind>1.5?.14:.022);
      // Suppress subpixel patterning at grazing angles; a distant field must
      // not become a dense false grid or a dark strip along the far slope.
      float readable=1.0-smoothstep(.15,.55,max(aa.x,aa.y));
      tone=mix(.96,tone,readable);relief*=readable;
      return vec3(tone,relief,0.0);
    }
  `;
  const uniformState = {roofRepeat:{value:new T.Vector2(...choices.domino.repeat)},roofKind:{value:0}};
  const roofMaterial = new T.MeshStandardMaterial({color:choices.domino.color,roughness:.88,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  roofMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniformState);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRoofUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRoofUv=uv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+pattern).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=roofPattern(vRoofUv).x;');
    // View-space derivative shading only; no displacement and no depth input.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 q=vRoofUv/roofRepeat;
      if(roofKind<1.5)q.x+=mod(floor(q.y),2.0)*.5;
      vec2 f=fract(q),filterWidth=max(fwidth(q),vec2(.002));
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
      vec2 ux=dFdx(vRoofUv),uy=dFdy(vRoofUv);
      float handed=sign(ux.x*uy.y-ux.y*uy.x);
      vec3 tangentU=normalize(px*uy.y-py*ux.y)*handed;
      vec3 tangentV=normalize(py*ux.x-px*uy.x)*handed;
      float slopeU=0.0,slopeV=0.0;
      if(roofKind<1.5){
        float foot=roofKind<.5?.028:.085;
        slopeV=(roofKind<.5?.24:.48)*(1.0-smoothstep(foot,foot+filterWidth.y,f.y));
        slopeU=sign(f.x-.5)*.10*(1.0-smoothstep(.008,.025+filterWidth.x,min(f.x,1.0-f.x)));
      }else{
        slopeU=sin(f.x*6.28318530718)*.65;
        slopeV=.32*(1.0-smoothstep(.02,.07+filterWidth.y,f.y));
      }
      float visibleRelief=1.0-smoothstep(.12,.45,max(filterWidth.x,filterWidth.y));
      normal=normalize(normal-(tangentU*slopeU+tangentV*slopeV)*visibleRelief);
    `);
  };
  roofMaterial.customProgramCacheKey=()=> 'garage-roof-visual-d221-v1';
  const surfaceMeshes = [];
  // The exporter supplies top polygons and source-derived surface coordinates.
  for (const [id,plane] of Object.entries(roofReferencePlanes.planes)) {
    if (id === 'low') continue;
    const minV=Math.min(...plane.uv_m.map(uv=>uv[1]));
    const uv=plane.uv_m.flatMap(([u,v])=>[u,v-minV]);
    const m = new T.Mesh(geometry(plane.coords_m.flat(),plane.triangleIndices,uv),roofMaterial);
    m.name = 'roof-surface-'+id;
    m.receiveShadow=true;
    m.castShadow=false;
    scene.add(m);
    surfaceMeshes.push(m);
  }
  // D222: actual exterior tile meshes in source-derived laid orientation.
  // A roof face is a visual registration plane, NOT an approved layer height.
  const fieldGroup=new T.Scene();scene.add(fieldGroup);
  let fieldStats=[];
  const fieldCache={};
  function interpolate(list,x){
    if(x<=list[0][0])return list[0][1];
    for(let i=1;i<list.length;i++)if(x<=list[i][0]){const a=list[i-1],b=list[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}
    return list[list.length-1][1];
  }
  function hull(points){
    const p=[...new Map(points.map(v=>[v.join(','),v])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const lower=[],upper=[];
    for(const v of p){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),v)<=0)lower.pop();lower.push(v);}
    for(const v of [...p].reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),v)<=0)upper.pop();upper.push(v);}
    return lower.slice(0,-1).concat(upper.slice(0,-1));
  }
  function clip(polygon,boundary){
    let poly=polygon;
    for(let j=0;j<boundary.length;j++){
      const a=boundary[j],b=boundary[(j+1)%boundary.length],dx=b[0]-a[0],dy=b[1]-a[1];
      const distance=p=>dx*(p[1]-a[1])-dy*(p[0]-a[0]);
      const out=[];
      for(let k=0;k<poly.length;k++){
        const p=poly[k],q=poly[(k+1)%poly.length],dp=distance(p),dq=distance(q);
        if(dp>=-1e-10)out.push(p);
        if((dp<0)!==(dq<0)){const t=dp/(dp-dq);out.push(p.map((v,i)=>v+(q[i]-v)*t));}
      }
      poly=out;if(poly.length<3)return [];
    }
    return poly;
  }
  function planeBasis(plane){
    const uv=plane.uv_m,p=plane.coords_m.map(v=>new T.Vector3(...v));
    const a=uv[0],b=uv[1],c=uv[2];
    const du=b[0]-a[0],dv=b[1]-a[1],eu=c[0]-a[0],ev=c[1]-a[1],det=du*ev-eu*dv;
    const ab=p[1].clone().sub(p[0]),ac=p[2].clone().sub(p[0]);
    const u=ab.clone().multiplyScalar(ev/det).addScaledVector(ac,-dv/det);
    const v=ac.clone().multiplyScalar(du/det).addScaledVector(ab,-eu/det);
    const n=u.clone().cross(v).normalize();if(n.y<0)n.negate();
    const origin=p[0].clone().addScaledVector(u,-a[0]).addScaledVector(v,-a[1]);
    return {u,v,n,origin,boundary:hull(uv),minV:Math.min(...uv.map(v=>v[1])),maxV:Math.max(...uv.map(v=>v[1]))};
  }
  function buildTiles(id){
    const spec=roofProducts[choices[id].profile||id],result=[],stats=[];
    for(const [planeId,plane] of Object.entries(roofReferencePlanes.planes)){
      if(planeId==='low')continue;
      const basis=planeBasis(plane),positions=[],colors=[];
      const width=spec.width/1000,dx=spec.repeat[0]/1000,dy=spec.repeat[1]/1000;
      const minU=Math.min(...plane.uv_m.map(v=>v[0])),maxU=Math.max(...plane.uv_m.map(v=>v[0]));
      const xs=[...new Set([0,...spec.crossTop.map(v=>v[0]),spec.width])].sort((a,b)=>a-b);
      const qs=[...new Set([...spec.upper,...spec.lower].map(v=>v[0]))].sort((a,b)=>a-b);
      const eaveAngle=spec.eavesTilt*Math.PI/180;
      // Place the source first-course toe on the existing visual eave line.
      const firstAnchor=-Math.min(...spec.upper.map(([q,n])=>(Math.sin(eaveAngle)*n-Math.cos(eaveAngle)*q)/1000));
      const [toeQ,toeN]=spec.lower.at(-1);
      // Rigid visual registration: source eave-toe underside meets the existing eave finish line.
      // The translation is source-derived, not an added flashing or physical layer choice.
      const toeRegistration=(Math.cos(eaveAngle)*toeN+Math.sin(eaveAngle)*toeQ)/1000;
      let tiles=0,rows=0,minN=Infinity,maxN=-Infinity;
      const rowCount=Math.ceil((basis.maxV-basis.minV)/dy)+1;
      for(let row=0;row<rowCount;row++){
        const angle=(row===0?spec.eavesTilt:spec.tilt)*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle);
        const anchor=basis.minV+firstAnchor+row*dy;
        let rowTiles=0;
        for(let col=Math.floor(minU/dx)-2;col<=Math.ceil(maxU/dx)+1;col++){
          const left=col*dx+(laying==='staggered'?(row%2)*dx/2:0);
          const seed=Math.sin((row+17)*78.23+(col+41)*17.91)*43758.54;
          const tint=.98+.04*(seed-Math.floor(seed));
          const color=new T.Color(choices[id].color).multiplyScalar(tint);
          const before=positions.length;
          const point=(x,q,top)=>{
            const n=interpolate(top?spec.upper:spec.lower,q)+interpolate(spec.crossTop,x);
            return [left+x/1000,anchor+(sin*n-cos*q)/1000,(cos*n+sin*q)/1000-toeRegistration];
          };
          // q increases down the slope. Flip upper, x-min and q-max faces
          // outward by changing triangle order only; keep all source positions.
          function face(vertices,reverse=false){
            const poly=clip(vertices,basis.boundary);
            for(let k=1;k+1<poly.length;k++){
              const tri=reverse?[poly[0],poly[k+1],poly[k]]:[poly[0],poly[k],poly[k+1]];
              const cross=new T.Vector3(...tri[1]).sub(new T.Vector3(...tri[0])).cross(new T.Vector3(...tri[2]).sub(new T.Vector3(...tri[0])));
              if(cross.lengthSq()<1e-20)continue;
              for(const [u,v,n] of tri){
                positions.push(...basis.origin.clone().addScaledVector(basis.u,u).addScaledVector(basis.v,v).addScaledVector(basis.n,n).toArray());
                colors.push(color.r,color.g,color.b);minN=Math.min(minN,n);maxN=Math.max(maxN,n);
              }
            }
          }
          for(const top of [true,false]){
            const section=top?spec.upper:spec.lower;
            const across=top?xs:[0,spec.width];
            for(let x=0;x+1<across.length;x++)for(let q=0;q+1<section.length;q++){
              const a=across[x],b=across[x+1],c=section[q][0],d=section[q+1][0];
              face([point(a,c,top),point(b,c,top),point(b,d,top),point(a,d,top)],top);
            }
          }
          for(const x of [0,spec.width])for(let q=0;q+1<qs.length;q++)face([point(x,qs[q],true),point(x,qs[q+1],true),point(x,qs[q+1],false),point(x,qs[q],false)],x===0);
          for(const q of [qs[0],qs.at(-1)])for(let x=0;x+1<xs.length;x++)face([point(xs[x],q,true),point(xs[x+1],q,true),point(xs[x+1],q,false),point(xs[x],q,false)],q===qs.at(-1));
          if(positions.length>before){tiles++;rowTiles++;}
        }
        if(rowTiles)rows++;
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:id==='domino-copper'?.7:.84,side:T.DoubleSide}));m.name='Faktiske-sten-'+planeId;m.castShadow=m.receiveShadow=true;
      result.push(m);stats.push({plane:planeId,tiles,rows,triangles:positions.length/9,minN,maxN,mainFaceAngle:25-spec.tilt,eavesFaceAngle:25-spec.eavesTilt,toeRegistration,rowOffsets:Array.from({length:rows},(_,row)=>laying==='staggered'?(row%2)*dx/2:0)});
    }
    return {meshes:result,stats};
  }
  function updateField(id){
    for(const child of [...fieldGroup.children])fieldGroup.remove(child);
    for(const m of surfaceMeshes)m.visible=id==='decra';
    if(id==='decra'){fieldStats=[];return;}
    const cacheKey=id+':'+laying;
    if(!fieldCache[cacheKey]){for(const key of Object.keys(fieldCache)){for(const m of fieldCache[key].meshes){m.geometry.dispose();m.material.dispose();}delete fieldCache[key];}fieldCache[cacheKey]=buildTiles(id);}
    for(const m of fieldCache[cacheKey].meshes)fieldGroup.add(m);
    fieldStats=fieldCache[cacheKey].stats;
    renderer.shadowMap.needsUpdate=true;
  }

  // D225: actual main-shell PD/PI cross sections from manufacturer DXF.
  // Hidden overlap tongues and mounting parts are not reconstructed here.
  // Decra: French IKO 01/2025 p16, 205 x 110, cover400 mm;
  // Danish accessory equivalence is explicitly unconfirmed in the page.
  const profiles = {
    decra:{width:.205,height:.110,repeat:.400,outline:Array.from({length:25},(_,i)=>[i/24,Math.sin(Math.PI*i/24)])}
  };
  for(const id of ['domino','mikado']){
    const p=roofProducts[id].cap;
    profiles[id]={width:p.width/1000,height:p.height/1000,repeat:p.cover/1000,section:p.section,triangles:p.triangles};
  }
  const caps = new T.Scene();scene.add(caps);
  const roofPlanes=Object.fromEntries(Object.entries(roofReferencePlanes.planes).map(([id,p])=>{const [a,b,c]=p.coords_m.map(v=>new T.Vector3(...v));const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(n.y<0)n.negate();return [id,{...p,normal:n.toArray()}];}));
  const hip=roofPlanes.hip;
  const apex=new T.Vector3(...hip.coords_m.reduce((a,b)=>a[1]>b[1]?a:b));
  const corners=hip.coords_m.filter(p=>p[1]<apex.y-.1).map(p=>new T.Vector3(...p));
  const farZ=Math.max(...['left','right'].map(id=>Math.min(...roofPlanes[id].coords_m.filter(p=>Math.abs(p[1]-apex.y)<.001).map(p=>p[2]))));
  const runs=[{start:new T.Vector3(apex.x,apex.y,farZ),end:apex.clone(),faces:['left','right']},...corners.map(p=>({start:p,end:apex.clone(),faces:[p.x>0?'right':'left','hip']}))];
  function capGeometry(run,profile) {
    const dir=run.end.clone().sub(run.start).normalize();
    const up=run.faces.reduce((sum,id)=>sum.add(new T.Vector3(...roofPlanes[id].normal)),new T.Vector3()).normalize();
    const side=new T.Vector3().crossVectors(dir,up).normalize();
    const rise=run.faces.map(id=>Math.abs(new T.Vector3(...roofPlanes[id].normal).dot(side)/new T.Vector3(...roofPlanes[id].normal).dot(up)));
    const fieldHeight=Math.max(0,...fieldStats.filter(s=>run.faces.includes(s.plane)).map(s=>s.maxN));
    const registration=fieldHeight/Math.min(...run.faces.map(id=>new T.Vector3(...roofPlanes[id].normal).dot(up)));
    const base=registration-Math.max(...rise)*profile.width/2;
    const length=run.start.distanceTo(run.end),positions=[],indices=[];
    const outline=profile.section||profile.outline.map(([x,y])=>[(x-.5)*profile.width*1000,y*profile.height*1000]);
    // Physical main-shell thickness for clay; no generic taper or guessed gap.
    for(let d=0;d<length-.0001;d+=profile.repeat){
      const end=Math.min(d+profile.repeat,length),offset=positions.length/3;
      for(const at of [d,end])for(const [x,y] of outline){
        const p=run.start.clone().addScaledVector(dir,at).addScaledVector(side,x/1000).addScaledVector(up,base+y/1000);
        positions.push(...p.toArray());
      }
      for(let j=0;j<outline.length-1;j++){const a=offset+j,b=a+1,c=a+outline.length,e=b+outline.length;indices.push(a,b,c,b,e,c);}
      if(profile.section){
        const a=offset+outline.length-1,b=offset,c=a+outline.length,e=b+outline.length;indices.push(a,b,c,b,e,c);
        for(const [a,b,c] of profile.triangles){indices.push(offset+c,offset+b,offset+a,offset+outline.length+a,offset+outline.length+b,offset+outline.length+c);}
      }
    }
    return geometry(positions,indices);
  }
  function updateCaps(id) {
    for(const verge of verges.children){const id=verge.name.split('-')[1];const h=fieldStats.find(s=>s.plane===id)?.maxN||0;verge.position.copy(new T.Vector3(...roofPlanes[id].normal).multiplyScalar(h));}
    for(const child of [...caps.children]){caps.remove(child);child.geometry.dispose();child.material.dispose();}
    const p=profiles[choices[id].profile||id];
    runs.forEach((run,i)=>{
      const mat=new T.MeshStandardMaterial({color:choices[id].color,roughness:id==='decra'?.94:.8,side:T.DoubleSide,flatShading:id!=='decra'});
      // Cover seams remain subtle, unlike an unbroken extruded rail.
      mat.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 capPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\ncapPosition=position;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 capPosition;').replace('#include <color_fragment>',`#include <color_fragment>
          float along=dot(capPosition-vec3(${run.start.toArray().join(',')}),vec3(${run.end.clone().sub(run.start).normalize().toArray().join(',')}));
          float f=fract(along/${p.repeat});float aa=max(fwidth(along/${p.repeat}),.001);
          diffuseColor.rgb*=1.0-.22*(1.0-smoothstep(0.0,aa*1.5,min(f,1.0-f)));`);
      };
      mat.customProgramCacheKey=()=>`d221-cap-${id}-${i}`;
      const mesh=new T.Mesh(capGeometry(run,p),mat);mesh.name=i===0?'Rygning':'Grat-'+i;mesh.castShadow=mesh.receiveShadow=true;caps.add(mesh);
    });
    renderer.shadowMap.needsUpdate=true;
  }
  // D218 product example 25-95-95-25 mm. Exterior L-cover and downstand,
  // aligned to each actual free rear edge, not copied from the road eave.
  const verges=new T.Scene();scene.add(verges);
  for(const id of ['left','right']){
    const plane=roofPlanes[id],z=Math.min(...plane.coords_m.map(p=>p[2]));
    const pts=plane.coords_m.filter(p=>Math.abs(p[2]-z)<.001);
    const low=new T.Vector3(...pts.reduce((a,b)=>a[1]<b[1]?a:b)),high=new T.Vector3(...pts.reduce((a,b)=>a[1]>b[1]?a:b));
    const dir=high.clone().sub(low).normalize(),normal=new T.Vector3(...plane.normal);
    const across=new T.Vector3(0,0,-1),positions=[],indices=[];
    const section=[[-.095,-.025],[-.095,0],[0,0],[0,-.095],[.025,-.095]];
    for(const origin of [low,high])for(const [w,h] of section)positions.push(...origin.clone().addScaledVector(across,w).addScaledVector(normal,h).toArray());
    for(let j=0;j<section.length-1;j++){const a=j,b=j+1,c=j+section.length,d=c+1;indices.push(a,b,c,b,d,c);}
    const material=new T.MeshStandardMaterial({color:0x303b3c,roughness:.65,metalness:.25,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
    const mesh=new T.Mesh(geometry(positions,indices),material);mesh.name='Vindskede-'+id;mesh.castShadow=mesh.receiveShadow=true;verges.add(mesh);
  }

    return {root:scene,anchors:{apex,corners,runs},
      update(id,pattern='staggered'){
        if(!Object.hasOwn(choices,id))id='domino';
        laying=pattern==='straight'?'straight':'staggered';
        const info=choices[id];updateField(id);updateCaps(id);
        uniformState.roofRepeat.value.set(...info.repeat);uniformState.roofKind.value=info.kind;roofMaterial.color.set(info.color);
      },
      activeMeshes(){const result=[];scene.traverse(o=>{if(o.isMesh&&o.visible)result.push(o);});return result;},
      get state(){return {fieldGeometry:fieldStats,capRuns:caps.children.length,verges:verges.children.length,roofPlanes:surfaceMeshes.length};}
    };
  }
  return Object.freeze({choices,create});
})();
