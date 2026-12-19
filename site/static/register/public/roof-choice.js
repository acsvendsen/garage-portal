/* D219. Visual surface comparison, not physical tile or joint geometry.
 * Source repeat: Domino DK May 2026 224 x 348 mm (catalogue averages);
 * Mikado CREATON Sep 2026 229 x 357 mm (catalogue averages);
 * Decra Classic DK 2026 net 1260 x 369 mm. Seven visible wave fields
 * give a DERIVED 180 mm visual rhythm; this is not a sheet joint layout.
 * All edge, grain and relief intensities below are unitless illustration
 * controls. They are NOT thicknesses, gaps, manufacturer colours or fits.
 * Geometry stays on the source roof planes; no displacement or assembly
 * dimensions are created. Product photographs are linked, not republished.
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('roof-canvas');
  const status = $('render-status');
  const choices = {
    domino: {kind:0, repeat:[.224,.348], name:'Domino', label:'Domino · naturrød tegl', look:'Flade sten og forskudte fuger giver en rolig, vandret rytme. Producenten viser også lægning med lige fuger; her sammenlignes halvt forbandt.', color:0xb67550},
    mikado: {kind:1, repeat:[.229,.357], name:'Mikado', label:'Mikado · naturrød tegl', look:'Også en bred, flad teglflade, med en diskret skrå fodkant. Stenrytmen er lidt større end Domino. Forskellen ses bedst tæt på; begge vises i halvt forbandt.', color:0xb67550},
    decra: {kind:2, repeat:[.18,.369], name:'Decra Classic', label:'Decra Classic · rød med stengranulat', look:'Tydelige bølger og en kornet overflade. Bølgesporene flugter mellem rækkerne. Det er stål belagt med stengranulat; profilsporene er ikke pladernes montagesamlinger.', color:0x9d5a40}
  };
  let selected = 'domino';
  let currentView = 'front';
  let renderSelection = () => {};
  const fallbackRoot = $('roof-fallback').src.replace(/roof-domino\.webp(?:\?.*)?$/, '');
  function choose(id) {
    if (!choices[id]) return;
    selected = id;
    const info = choices[id];
    for (const button of document.querySelectorAll('[data-roof-material]')) button.setAttribute('aria-pressed',String(button.dataset.roofMaterial === id));
    $('choice-name').textContent = info.name;
    $('choice-look').textContent = info.look;
    $('material-label').textContent = info.label;
    const permission = $('choice-permission');
    permission.classList.toggle('conditional',id === 'decra');
    permission.textContent = id === 'decra'
      ? 'Stål kræver dispensation fra lokalplanens materialekrav. Rød farve gør det ikke til tegl; godkendelse er ikke afklaret.'
      : 'Naturrød tegl svarer til lokalplanens materialekrav. Den samlede tagløsning og bæring skal stadig afklares.';
    $('choice-cost').textContent = id === 'decra'
      ? 'Plader, specialprofiler, underlag, fastgørelse, spild, levering og montage skal med. Besparelsen på en komplet pakke er endnu ikke dokumenteret.'
      : 'Stenprisen alene er ikke prisen for et færdigt tag. Specialsten, undertag, lægter, fastgørelse, spild, levering og montage skal med.';
    $('roof-fallback').src = fallbackRoot + 'roof-' + id + '.webp';
    $('roof-fallback').alt = 'Gemt visning af garagen fra vejen med ' + info.label + '.';
    renderSelection(info);
  }
  for (const button of document.querySelectorAll('[data-roof-material]')) {button.disabled=false;button.addEventListener('click',() => choose(button.dataset.roofMaterial));}
  function fallback() {
    document.body.classList.remove('webgl-ready');
    currentView = 'front';
    renderSelection = () => {};
    $('view-label').textContent = 'Gemt visning fra vejen';
    $('view-label').nextElementSibling.textContent = 'Porten vender mod dig · haven ligger bag garagen';
    for (const button of document.querySelectorAll('[data-roof-view]')) button.setAttribute('aria-pressed',String(button.dataset.roofView === 'front'));
    status.textContent = '3D er ikke tilgængelig her. Du kan stadig skifte mellem de tre gemte visninger og læse om produkterne.';
  }
  const T = window.GarageThree;
  if (!T || typeof roofGarageModel === 'undefined' || typeof roofReferencePlanes === 'undefined') { fallback(); return; }
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  } catch (_) { fallback(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-7,7,5,-5,.05,100);
  const light = new T.DirectionalLight(0xfff0db,2.1);
  light.position.set(-5,11,8);
  light.castShadow = true;
  light.shadow.mapSize.set(2048,2048);
  Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:40});
  light.shadow.normalBias = .008;
  light.shadow.bias = -.00012;
  scene.add(light,new T.HemisphereLight(0xf4f8ff,0xd3c5a9,2.0));
  const ground = new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.16}));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -.006;
  ground.receiveShadow = true;
  scene.add(ground);
  function decode(s,type) { return new type(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer); }
  function geometry(p,i,uv) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    if(uv) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(Array.from(i));
    g.computeVertexNormals();
    return g;
  }
  const sourceMeshes = [];
  for (const [object,rows] of Object.entries(roofGarageModel)) {
    for (const [row,[color,points,indices]] of rows.entries()) {
      if(object!=='C_low' && (roofReferencePlanes.replace_model_rows[object]||[]).includes(row)) continue;
      const m = new T.Mesh(geometry(decode(points,Float32Array),decode(indices,Uint32Array)),new T.MeshStandardMaterial({color:'#'+color,roughness:.85,flatShading:true,side:T.DoubleSide}));
      m.name = object;
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      sourceMeshes.push(m);
    }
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
        tone*=1.0-.38*seamX;
        tone*=1.0-.48*seamY;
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
      vec2 dqdx=dFdx(vRoofUv/roofRepeat),dqdy=dFdy(vRoofUv/roofRepeat);
      vec3 tx=normalize(dFdx(-vViewPosition));
      vec3 ty=normalize(dFdy(-vViewPosition));
      float h=roofPattern(vRoofUv).y;
      float hx=dFdx(h)/max(length(dqdx),.02);
      float hy=dFdy(h)/max(length(dqdy),.02);
      float reliefLight=step(1.5,roofKind)*.35;
      normal=normalize(normal-tx*hx*reliefLight-ty*hy*reliefLight);
    `);
  };
  roofMaterial.customProgramCacheKey=()=> 'garage-roof-visual-d219-v1';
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
  const controls = new T.OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableZoom=false;
  controls.minPolarAngle=.04;
  controls.maxPolarAngle=Math.PI/2-.04;
  controls.minZoom=.65;
  controls.maxZoom=3.0;
  controls.rotateSpeed=.65;
  const draw=()=>renderer.render(scene,camera);
  function freeCaption() {
    const p=camera.position.clone().sub(controls.target);
    let title,note;
    if(Math.abs(p.x)>Math.abs(p.z)) {
      title=p.x>0?'ved havedøren':'ved indgangen';
      note=p.x>0?'Havedøren er i denne langside · porten vender mod vejen':'Glasdør og to vinduer er på indgangssiden · porten vender mod vejen';
    } else {
      title=p.z>0?'fra vejen':'fra haven';
      note=p.z>0?'Porten vender mod vejen · gavlvinduet er på modsatte side':'Gavlvinduet sidder over arbejdsbænken · porten er på modsatte side';
    }
    $('view-label').textContent='Fri udsigt · '+title;
    $('view-label').nextElementSibling.textContent=note;
  }
  function markFreeView() {
    currentView='free';
    for(const button of document.querySelectorAll('[data-roof-view]'))button.setAttribute('aria-pressed','false');
    freeCaption();
  }
  controls.addEventListener('start',markFreeView);
  controls.addEventListener('change',()=>{if(currentView==='free')freeCaption();draw();});
  const viewpoints = {
    front:{pos:[-11,8,14],target:[0,1.9,0],zoom:1,label:'Set fra vejen',note:'Porten vender mod dig · haven ligger bag garagen'},
    garden:{pos:[9,7,-14],target:[0,1.9,0],zoom:1,label:'Set fra haven',note:'Gavlvinduet sidder over arbejdsbænken · porten er på modsatte side'},
    above:{pos:[-1,18,3],target:[0,1.9,0],zoom:1,label:'Set ovenfra',note:'Den skrå valm vender mod porten · det lave tag ligger bagtil'},
    detail:{pos:[-10,9,10],target:[-.7,3.8,0],zoom:2.4,label:'Tæt på tagfladen',note:'Se stenmønster og overflade · zoom ud for hele garagen'}
  };
  function view(id) {
    const v=viewpoints[id]; if(!v)return;
    currentView=id;
    controls.target.set(...v.target);
    camera.position.set(...v.pos);
    camera.zoom=v.zoom;
    camera.updateProjectionMatrix();
    controls.update();
    $('view-label').textContent=v.label;
    $('view-label').nextElementSibling.textContent=v.note;
    for(const b of document.querySelectorAll('[data-roof-view]'))b.setAttribute('aria-pressed',String(b.dataset.roofView===id));
    draw();
  }
  function fit() {
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const half=Math.max(4.4,6.0*h/w);
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();
  }
  function zoom(factor) { camera.zoom=Math.max(.65,Math.min(3,camera.zoom*factor));camera.updateProjectionMatrix();draw(); }
  $('roof-in').onclick=()=>zoom(1.2);
  $('roof-out').onclick=()=>zoom(1/1.2);
  $('roof-reset').onclick=()=>view('front');
  for(const b of document.querySelectorAll('[data-roof-view]'))b.onclick=()=>view(b.dataset.roofView);
  canvas.addEventListener('keydown',e=>{
    if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')view('front');else zoom(e.key==='-'?1/1.2:1.2);return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    markFreeView();
    const offset=camera.position.clone().sub(controls.target),s=new T.Spherical().setFromVector3(offset);
    if(e.key==='ArrowLeft')s.theta-=.12;if(e.key==='ArrowRight')s.theta+=.12;
    if(e.key==='ArrowUp')s.phi=Math.max(.04,s.phi-.10);if(e.key==='ArrowDown')s.phi=Math.min(Math.PI/2-.04,s.phi+.10);
    camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));controls.update();draw();
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
  renderSelection=info=>{uniformState.roofRepeat.value.set(...info.repeat);uniformState.roofKind.value=info.kind;roofMaterial.color.set(info.color);draw();};
  // Read-only QA state: no private sources, persistence, APIs or automatic choice.
  window.roofStudy={get state(){return {material:selected,view:currentView,camera:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,light:light.position.toArray(),roofPlanes:surfaceMeshes.length,sourceMeshes:sourceMeshes.length,ready:document.body.classList.contains('webgl-ready')}}};
  document.body.classList.add('webgl-ready');
  view('front');choose('domino');fit();renderer.shadowMap.needsUpdate=true;draw();
  new ResizeObserver(fit).observe(canvas);
  status.textContent='3D er klar. Træk for at dreje, eller brug knapperne. Tagvalg bevarer din udsigt og lyset.';
})();
