/* D222. Manufacturer-derived exterior tile reference geometry.
 * Domino/Mikado: documented cross sections, longitudinal sections and laid
 * rotations in roof-products.js. Coordinates are visual registration only;
 * this is neither fabrication geometry nor a selected complete roof system.
 * Colour is photographic/illustrative, never a calibrated product sample.
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('roof-canvas');
  const status = $('render-status');
  const shared=typeof garageSharedModel==='undefined'?null:garageSharedModel;
  const roofGarageModel=shared?Object.fromEntries(Object.entries(shared.objects).filter(([id])=>!shared.bindings[id].conceptAlternative)):undefined;
  const roofReferencePlanes=shared?.roofReferencePlanes;
  if(!window.GarageRoof){status.textContent='Tagvisningen kunne ikke indlæses. Her er en gemt visning fra vejen.';document.querySelector('.navigation-help').hidden=true;for(const b of document.querySelectorAll('[data-roof-view],.zoom-controls button'))b.disabled=true;return;}
  const choices=window.GarageRoof.choices;
  const query = new URLSearchParams(location.search);
  let selected = Object.hasOwn(choices,query.get('roof'))?query.get('roof'):'domino';
  let laying = query.get('laying')==='straight'?'straight':'staggered';
  let currentView = 'front';
  let renderSelection = () => {};
  let navigation;
  const fallbackRoot = $('roof-fallback').src.replace(/roof-domino\.webp(?:\?.*)?$/, '');
  function choose(id) {
    if (!Object.hasOwn(choices,id)) return;
    selected = id;
    for(const link of document.querySelectorAll('[data-model-overview]')){const url=new URL(link.href);url.searchParams.set('roof',id);url.searchParams.set('laying',laying);link.href=url.href;}
    const info = choices[id];
    for (const button of document.querySelectorAll('[data-roof-material]')) button.setAttribute('aria-pressed',String(button.dataset.roofMaterial === id));
    $('choice-name').textContent = info.name;
    $('choice-look').textContent = info.look;
    $('material-label').textContent = info.label + (id==='decra'?'':laying==='straight'?' · lige fuger':' · forskudte fuger');
    const permission = $('choice-permission');
    permission.classList.toggle('conditional',id === 'decra'||id==='domino-copper');
    permission.textContent = id === 'decra'
      ? 'Stål kræver dispensation fra lokalplanens materialekrav. Rød farve gør det ikke til tegl; godkendelse er ikke afklaret.'
      : id==='domino-copper' ? 'Kobberrød er en rød teglvariant. Lokalplanen kræver røde teglsten; den konkrete udformning skal indgå i den samlede byggesag. Engoben har oplyst glansværdi 5.' : 'Naturrød tegl svarer til lokalplanens materialekrav. Den samlede tagløsning og bæring skal stadig afklares.';
    $('choice-cost').textContent = id === 'decra'
      ? 'Plader, specialprofiler, underlag, fastgørelse, spild, levering og montage skal med. Besparelsen på en komplet pakke er endnu ikke dokumenteret.'
      : 'Stenprisen alene er ikke prisen for et færdigt tag. Specialsten, undertag, lægter, fastgørelse, spild, levering og montage skal med.';
    $('roof-fallback').src = fallbackRoot + 'roof-' + id + (id!=='decra'&&laying==='straight'?'-straight':'') + '.webp';
    $('roof-fallback').alt = 'Gemt visning fra vejen med ' + info.label + (id==='decra'?'.':laying==='straight'?' og lige fuger.':' og forskudte fuger.');
    updateLaying();
    renderSelection(info);
    updateSection(id);
  }
  function updateLaying(){
    const group=$('laying-controls');group.hidden=selected==='decra';
    for(const button of document.querySelectorAll('[data-roof-laying]'))button.setAttribute('aria-pressed',String(button.dataset.roofLaying===laying));
    $('laying-note').textContent=laying==='straight'
      ? 'Lige fuger: stenene står på række. Overlappet mellem rækkerne er bevaret. Undertaget, som leder indtrængende vand væk under stenene, skal afstemmes med læggemønster og taghældning.'
      : 'Forskudte fuger: hver anden række flyttes en halv sten. Vand fra en fuge ledes ud på stenfladen nedenunder. Overlappet mellem rækkerne er bevaret.';
  }
  for(const button of document.querySelectorAll('[data-roof-laying]')){
    button.disabled=false;
    button.onclick=()=>{laying=button.dataset.roofLaying;choose(selected);};
  }
  function updateSection(id){
    const p=typeof roofProducts==='undefined'?null:roofProducts[choices[id].profile||id];
    const box=$('tile-section');if(!box)return;
    box.hidden=!p;if(!p)return;
    const angle=p.tilt*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
    const path=(row)=>[...p.upper,...[...p.lower].reverse()].map(([q,n],i)=>`${i?'L':'M'}${(s*n-c*q+row*p.repeat[1]).toFixed(2)},${(-c*n-s*q).toFixed(2)}`).join(' ')+'Z';
    $('tile-section-paths').innerHTML=[0,1,2].map(row=>`<path d="${path(row)}" fill="#${choices[id].color.toString(16)}" stroke="#623b2c" stroke-width="1"/>`).join('');
    $('tile-section-note').textContent=`${choices[id].name}: Tre sten set fra siden. Den øverste række dækker hovedet på rækken nedenunder. I producentens viste oplægning hælder stenfladen cirka ${(25-p.tilt).toFixed(1).replace('.',',')}°, når tagplanet hælder 25°. Tykkelse og fodkant kommer fra producentens snittegning.`;
  }
  for (const button of document.querySelectorAll('[data-roof-material]')) {button.disabled=false;button.addEventListener('click',() => choose(button.dataset.roofMaterial));}
  function fallback() {
    document.body.classList.remove('webgl-ready');
    currentView = 'front';
    renderSelection = () => {};
    $('view-label').textContent = 'Gemt visning fra vejen';
    $('view-label').nextElementSibling.textContent = 'Porten vender mod dig · haven ligger bag garagen';
    for (const button of document.querySelectorAll('[data-roof-view]')) {button.setAttribute('aria-pressed',String(button.dataset.roofView === 'front'));button.disabled=true;button.onclick=null;}
    for(const id of ['roof-in','roof-out','roof-reset']){$(id).disabled=true;$(id).onclick=null;}
    canvas.tabIndex=-1;navigation?.disable();
    document.querySelector('.navigation-help').hidden=true;
    choose(selected);
    status.textContent = '3D er ikke tilgængelig her. Du kan stadig skifte mellem de gemte visninger og læse om produkterne.';
  }
  const T = window.GarageThree;
  choose(selected);
  if (!T || !window.GarageNavigation || typeof roofGarageModel === 'undefined' || typeof roofReferencePlanes === 'undefined') { fallback(); return; }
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
  light.shadow.mapSize.set(4096,4096);
  Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:40});
  light.shadow.normalBias = .001;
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
    if (GarageOutlet.omit(object)) continue;
    for (const [row,[color,points,indices]] of rows.entries()) {
      if(object!=='C_low' && (roofReferencePlanes.replace_model_rows[object]||[]).includes(row)) continue;
      const rawIndices=decode(indices,Uint32Array);
      const visibleIndices=object==='lamp'&&row===0?rawIndices.slice(144):rawIndices;
      const m = new T.Mesh(geometry(decode(points,Float32Array),visibleIndices),new T.MeshStandardMaterial({color:'#'+color,roughness:.85,flatShading:true,side:T.DoubleSide}));
      m.name = object;
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      sourceMeshes.push(m);
    }
  }
  sourceMeshes.push(...GarageOutlet.create(T,scene));
  const portJack = window.GaragePortJoint.create(T, scene, garagePortJointData,
    sourceMeshes.find(mesh => mesh.name === 'frontJacks'), false);
  sourceMeshes.push(portJack);
  // Same exterior illustrations as the main viewer; garden fixture follows D178.
  for(const [x,z] of [[-3,-.47],[3,-2.04]]){
    const house=new T.Mesh(new T.BoxGeometry(.09,.21,.144),new T.MeshStandardMaterial({color:0x24292e}));
    house.position.set(x+Math.sign(x)*.045,1.82,z);house.castShadow=house.receiveShadow=true;scene.add(house);
    const lens=new T.Mesh(new T.BoxGeometry(.068,.022,.114),new T.MeshStandardMaterial({color:0xe9e1d1}));
    lens.position.set(x+Math.sign(x)*.045,1.704,z);scene.add(lens);
  }
  const roofVisual=window.GarageRoof.create({T,renderer,reference:roofReferencePlanes,products:roofProducts});
  scene.add(roofVisual.root);
  const {apex,corners,runs}=roofVisual.anchors;
  const draw=()=>renderer.render(scene,camera);
  navigation=window.GarageNavigation.create({T,camera,canvas,onChange:()=>{if(currentView==='free')freeCaption();draw();},onMove:markFreeView,onReset:()=>view('front')});
  const controls=navigation.controls;
  function freeCaption() {
    const p=camera.position.clone().sub(controls.target);
    let title,note;
    if(Math.abs(p.x)>Math.abs(p.z)) {
      title=p.x>0?'ved havedøren':'ved indgangen';
      note=p.x>0?'Havedøren er i denne langside · porten vender mod vejen':'Glasdør og tre vinduer er på indgangssiden · porten vender mod vejen';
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
  const viewpoints = {
    front:{pos:[-11,8,14],target:[0,1.9,0],zoom:1,label:'Set fra vejen',note:'Porten vender mod dig · haven ligger bag garagen'},
    garden:{pos:[9,7,-14],target:[0,1.9,0],zoom:1,label:'Set fra haven',note:'Gavlvinduet sidder over arbejdsbænken · porten er på modsatte side'},
    above:{pos:[-1,18,3],target:[0,1.9,0],zoom:1,label:'Set ovenfra',note:'Den skrå valm vender mod porten · det lave tag ligger bagtil'},
    detail:{pos:[-10,9,10],target:[-.7,3.8,0],zoom:2.4,label:'Tæt på tagfladen',note:'Se stenmønster og overflade · zoom ud for hele garagen'},
    junction:{pos:apex.clone().add(new T.Vector3(-3,6,6)).toArray(),target:apex.toArray(),zoom:3,label:'Mødet over valmen · under rettelse',note:'Her skal trevejsstenen dække rygningen og begge grater · porten er nedenfor'},
    hipend:{pos:corners[0].clone().add(new T.Vector3(corners[0].x>0?5:-5,3,5)).toArray(),target:corners[0].toArray(),zoom:3,label:'Nederste gratende ved tagrenden',note:'Én af to afslutninger ved portens hjørner · endestykke og montage undersøges'},
    ridgeend:{pos:runs[0].start.clone().add(new T.Vector3(3,3,-6)).toArray(),target:runs[0].start.toArray(),zoom:3,label:'Rygenden mod haven',note:'Her mødes rygning og gavlkanter · afslutningen er under rettelse'}
  };
  function view(id) {
    if(!Object.hasOwn(viewpoints,id))return;
    const v=viewpoints[id];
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
  function zoom(factor) { navigation.zoom(factor); }
  $('roof-in').onclick=()=>zoom(1.2);
  $('roof-out').onclick=()=>zoom(1/1.2);
  $('roof-reset').onclick=()=>view('front');
  for(const b of document.querySelectorAll('[data-roof-view]'))b.onclick=()=>{view(b.dataset.roofView);if(b.closest('#tagafslutninger'))canvas.scrollIntoView({block:'center',behavior:'smooth'});};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
  renderSelection=()=>{roofVisual.update(selected,laying);draw();};
  // Read-only QA state: no private sources, persistence, APIs or automatic choice.
  window.roofStudy={get state(){return {revision:shared.revision,portJoint:garagePortJointData.revision,material:selected,laying,view:currentView,camera:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,light:light.position.toArray(),...roofVisual.state,sourceMeshes:sourceMeshes.length,ready:document.body.classList.contains('webgl-ready')}}};
  document.body.classList.add('webgl-ready');
  view(Object.hasOwn(viewpoints,query.get('view'))?query.get('view'):'front');choose(selected);fit();renderer.shadowMap.needsUpdate=true;draw();
  new ResizeObserver(fit).observe(canvas);
  status.textContent='3D er klar. Samme betjening som garagens hovedvisning: drej, flyt og zoom. Tagvalg bevarer din udsigt og lyset.';
})();
