/* The public page and the sections below the sketch work without WebGL. */
(() => {
  const section = document.querySelector('#garage-3d');
  const get = selector => section.querySelector(selector);
  const canvas = get('canvas');
  const savedQuery=new URLSearchParams(location.search),savedRoof=section.querySelector('[data-saved-roof]');
  const savedMaterial=['domino','domino-copper','mikado','decra'].includes(savedQuery.get('roof'))?savedQuery.get('roof'):'domino';
  const roofChoice=savedMaterial,roofLaying=savedQuery.get('laying')==='straight'?'straight':'staggered';
  for(const link of document.querySelectorAll('a[href*="tagvalg.html"]')){const url=new URL(link.href);url.searchParams.set('roof',roofChoice);url.searchParams.set('laying',roofLaying);link.href=url.href;}
  if(savedRoof)savedRoof.href=savedRoof.href.replace(/roof-domino\.webp$/, 'roof-'+savedMaterial+(savedMaterial!=='decra'&&savedQuery.get('laying')==='straight'?'-straight':'')+'.webp');
  get('#current-roof-label').textContent='Tagvisning: '+(window.GarageRoof?.choices[savedMaterial]?.label||'gemt tagprøve')+(savedMaterial==='decra'?'':savedQuery.get('laying')==='straight'?' · lige fuger':' · forskudte fuger')+'.';
  const selector = get('#part');
  const description = get('#explanation');
  const more = get('#more');
  const views = {
    swing: [12, 8, -8], porch: [-13, 7, 7], workshop: [-6, 9, 15], rail: [-12, 12, 11],
    rearOpen: [7, 6, -13], step: [6, 14, 8], power: [0, 16, .3], lighting: [3, 17, 8], frontPipe: [6, 3, 14], pipe: [4, 2, -15],
    start: [-10, 7, 14], front: [0, 1, 16], rear: [0, 1, -16],
    left: [-16, 1, 0], right: [16, 1, 0], top: [0, 16, .01], outlets: [4, 5, -14],
    recess: [-15, 5, -8], service: [-5, 1.4, -15], ducts: [-9, 12, 12], corner: [-10, 8, -14], work: [-4, 14, 8]
  };
  // Human labels, descriptions, detail anchors and suggested viewpoints.
  const parts = {
    roof: ['Tagbelægning', 'Valmen skråner ned mod porten. Kipbjælken løber fra valmen tilbage til gavlen.', 'taglag', 'start'],
    low: ['Lavt tag', 'Garagens rende falder mod trappen. Et lige rør kan stå ved trinnet i modellen. Nødoverløb, fastgørelse og bæring er stadig åbne.', 'lavtag', 'corner'],
    rain: ['Tagrender og nedløb', 'To nedløb står ved porten. Ved trappen vises et kort hovedafløb. Nødoverløbet og røret videre fra den viste ende er stadig åbne.', 'regnvand', 'start'],
    front: ['Væg ved porten', 'En bjælke over porten skal føre lasten ud til stolperne i siderne.', 'vaeglag', 'front'],
    gate: ['Garageport', 'Her er der ruder i øverste led. Der skal være plads til skinnerne under loftet.', 'port', 'front'],
    left: ['Venstre væg', 'Tre bondehusvinduer med sprosser og hoveddør med glas øverst. Det tredje vindue er nærmest indgangen.', 'karme', 'left'],
    glass: ['Hoveddør og tre sidevinduer', 'Forslag: vinduesmodul 10×10 og dørmodul 10×21. Modulmål er ikke karmmål. Træet ved åbningerne skal tilpasses; dette er en udseendeprøve.', 'karme', 'left'],
    right: ['Højre væg', 'Døren sidder i sidevæggen, så filebænken kan fortsætte langs hele bagvæggen.', 'vaeglag', 'right'],
    door: ['Havedør', 'Døren er flyttet 88 cm mod porten. Modellen viser udadgående åbning; produkt, fastgørelse og passage ved hegnet skal afklares.', 'karme', 'right'],
    back: ['Gavl mod haven', 'Gavlen mod haven har gennemgående lodret bræddedeling. Vindskede og kantinddækning ved den skrå tagkant skal projekteres; tagvandet løber til siderenderne.', 'vaeglag', 'rear'],
    window: ['Gavlvindue', 'Det brede vindue giver dagslys ved filebænken. Stolpen under kippen står ved siden af vinduet.', 'karme', 'rear'],
    portJoint: ['Spæret over portens højre side', 'Reserveforslag med ét bredere spær og ni fuldgevindsskruer. Bæreevnen ved de skrå indføringer og hjørnebjælkens fastholdelse skal dokumenteres.', 'portspaer', 'front'],
    rafters: ['Spær og kipbjælke', 'Den blå del er den tegnede kipbjælke. Ved porten følger de skrå trædele valmen. Lastoverførsel, samlinger og bæreevne er endnu ikke eftervist.', 'skelet', 'start'],
    frame: ['Vægskelet', 'Se det tegnede træ omkring åbningerne. Samlinger, afstivning og lastvej til fundamentet skal eftervises; dette er ikke en montageanvisning.', 'skelet', 'start'],
    floor: ['Gulv', 'Der skal være plads til gulvets afsluttende overflade ved port og døre.', 'fundament', 'work'],
    passage: ['Bryggersåbning', 'Se åbningen under det lave tag. Det grå trin fører ned i garagen. Dørbladet viser åbningsretningen.', 'hjoerne', 'service'],
    notch: ['Indrykket hjørne', 'De lyse stolper følger indhakket i gulvet. Den blågrønne stolpe under lavtaget hører til en tidligere støtteprøve.', 'hjoerne', 'recess'],
    brace: ['Indhak · tegnet skråstøtte', 'Rødt viser den tidligere afprøvede trædel ved indhakket. Den er ikke dokumenteret som en brugbar støtte. Næste kontrol omfatter kræfter, samlinger og fundament.', 'hjoerne', 'recess'],
    airI: ['Tilluft', 'Blå viser den tidligere indtagsplacering. Det tredje sidevindue optager det gamle felt. Vi undersøger en højere placering eller feltet ved siden af døren. Ingen ny placering er fastlagt.', 'luft', 'ducts'],
    airG: ['Rumudsugning', 'Grøn viser et muligt afkast for garagens rumluft. Luft fra garagen skal holdes adskilt fra boligen.', 'luft', 'ducts'],
    airP: ['Printer og laser', 'Lilla viser en mulig føring fra et lukket printerkabinet til et separat afkast.', 'luft', 'ducts'],
    airM: ['Metalbearbejdning', 'Orange viser en mulig separat føring fra CNC-maskinen. Behovet afhænger af spåner, støv og kølemiddel.', 'luft', 'ducts'],
    plug: ['Stik inde', '14 dobbeltstik i forslaget. Fire ved bænken, fire på hver langvæg og to ved porten.', 'el', 'power'],
    external: ['Stik ude', 'Tre udendørs stik. Ét ved hver sidedør og ét ved porten.', 'el', 'power'],
    machinePower: ['Maskiner', 'Tre tilslutningssteder til to fræsere og en printer med laser. Kapacitet og grupper skal beregnes.', 'el', 'workshop'],
    carPower: ['Ladeboks', 'Prøv her først med trailer. Boksen står mellem bryggersdøren og filebænken. Tjek plads til stik og kabel.', 'el', 'workshop'],
    lamp: ['Lys', 'De seks blå loftarmaturer følger det skrå loft. Gult viser skinner og afstandsstykker under spærene. De to arbejdslys over bænken har egne vægbeslag. Fastgørelsen skal projekteres.', 'el', 'lighting'],
    work: ['Filebænk', 'Den hele egetræsplade er 4 m lang, 80 cm dyb og 38 mm tyk. Den ligger mod haven. Underbygning og maskinplads skal projekteres.', 'indretning', 'work']
  };
  const labels = {
    portspaer: 'Undersøg det korte spær', port: 'Læs om porten', taglag: 'Se tagets lag', lavtag: 'Se det lave tag og den nye rende', skelet: 'Læs om skelettet', fundament: 'Læs om gulvet',
    el: 'Læs om strøm og lys', hjoerne: 'Læs om indhakket', luft: 'Se principper for ventilation',
    vaeglag: 'Se væggens lag', regnvand: 'Læs om regnvand', karme: 'Se karmmål',
    spaer: 'Sammenlign spærprincipper', tagvalg: 'Se tidligere tagstudier', billeder: 'Se billedhistorikken', indretning: 'Læs om arbejdspladsen'
  };
  const shell = ['front', 'left', 'right', 'back'];
  const roof = ['roof', 'low', 'rain'];
  const inside = ['rafters', 'work', 'floor'];
  const power = ['plug','external','machinePower','carPower','lamp'];
  const summary = {
    power: 'Vælg en farve for at se placeringerne. Symbolerne er forslag. Kabler og grupper er endnu ikke tegnet.',
    air: 'Lilla og orange går op gennem taget. Vælg Via gavl for at se de korte rør.',
    outside: 'Tryk på porten, en dør eller et vindue for at åbne og lukke. Træk for at dreje garagen.',
    open: 'Taget og tagrenderne er skjult. Vælg Ovenfra for at se kipbjælken og det lave tag.',
    frame: 'Det grønne spær over højre side af porten viser reserveforslaget med ni skruer. Vælg spæret for at se samlingen. Samlinger, stabilitet og lastvej til fundamentet er ikke færdigberegnet. Den projekterende skal rette model og beregninger sammen.'
  };
  const nav = [...document.querySelectorAll('.masthead a[href^="#"]:not(.wordmark)')];
  for (const draft of document.querySelectorAll('.contact-guide blockquote')) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Kopiér udkast';
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(draft.textContent);
        status.textContent = 'Kopieret. Husk at udfylde felterne i [ ].';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(draft);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Brug Kopiér på den markerede tekst.';
      }
    };
    draft.after(copy, status);
  }
  const checks = document.getElementById('risici');
  const checkpoints = [...checks.querySelectorAll('.checkpoint')];
  const gate = checks.querySelector('#check-gate');
  const owner = checks.querySelector('#check-owner');
  const change = checks.querySelector('#check-change');
  const search = checks.querySelector('input[type=search]');
  const total = checks.querySelector('.check-bar p');
  const moreChecks = checks.querySelector('.check-more');
  const normalize = s => s.trim().toLocaleLowerCase('da-DK');
  const texts = checkpoints.map(card => normalize([...card.querySelectorAll(':scope>summary,.check-story')]
    .map(node => node.textContent).join(' ')));
  let limit = 6;
  function showChecks(reset = true) {
    if (reset) limit = 6;
    let matches = 0;
    const terms = normalize(search.value).split(/\s+/);
    checkpoints.forEach((card, i) => {
      const match = (!gate.value || card.dataset.gates.split(' ').includes(gate.value)) &&
        (!owner.value || card.dataset.owner === owner.value) &&
        (!change.value || card.dataset.changes.split(' ').includes(change.value)) &&
        terms.every(term => texts[i].includes(term));
      if (match) matches++;
      card.hidden = !match || matches > limit;
      const stage = card.querySelector('.check-stage');
      stage.textContent = gate.value ? gate.selectedOptions[0].textContent : stage.dataset.first;
    });
    total.textContent = matches ? 'Viser ' + Math.min(matches, limit) + ' af ' + matches + ' punkter' :
      'Ingen match. Prøv et andet ord eller nulstil filtre.';
    moreChecks.hidden = matches <= limit;
    moreChecks.textContent = 'Vis alle ' + matches + ' punkter';
  }
  function resetChecks() {
    gate.value = owner.value = change.value = search.value = '';
    showChecks();
  }
  function revealCheck() {
    const card = document.getElementById(location.hash.slice(1));
    if (!card?.classList.contains('checkpoint')) return;
    if (card.hidden) { resetChecks(); limit = checkpoints.length; showChecks(false); }
    card.open = true;
    card.scrollIntoView();
  }
  checks.querySelector('.check-tools').hidden = checks.querySelector('.check-bar').hidden = false;
  checks.querySelector('.check-reset').onclick = resetChecks;
  checks.querySelector('.check-now').onclick = () => {
    resetChecks();
    gate.value = 'nu';
    limit = checkpoints.length;
    showChecks(false);
  };
  for (const select of [gate, owner, change]) select.onchange = showChecks;
  search.oninput = showChecks;
  moreChecks.onclick = () => {
    const shown = checkpoints.filter(card => !card.hidden);
    limit = checkpoints.length;
    showChecks(false);
    checkpoints.find(card => !card.hidden && !shown.includes(card))?.querySelector('summary').focus();
  };
  for (const card of checkpoints) {
    const stage = card.querySelector('.check-stage');
    stage.dataset.first = stage.textContent;
  }
  for (const card of document.querySelectorAll('.task-launch')) {
    const buttons = card.querySelector('.check-buttons');
    const preview = card.querySelector('.check-preview');
    const text = preview.querySelector('p');
    // Only the approved text from the static snapshot. No local paths, user input or estimates.
    buttons.querySelector('a').href = 'codex://new?prompt=' + encodeURIComponent(text.textContent);
    buttons.hidden = false;
    buttons.querySelector('button').onclick = async () => {
      const status = card.querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(text.textContent);
        status.textContent = 'Opgave kopieret. Indsæt den i projektchatten og tryk Send.';
      } catch {
        preview.open = true;
        window.getSelection().selectAllChildren(text);
        status.textContent = 'Kopiér den markerede opgave til projektchatten.';
      }
    };
  }
  resetChecks();
  revealCheck();
  window.addEventListener('hashchange', revealCheck);
  function markSection() {
    const edge = document.querySelector('.site-header').getBoundingClientRect().bottom + 45;
    const active = nav.filter(a => document.querySelector(a.hash).getBoundingClientRect().top <= edge)
      .sort((a, b) => document.querySelector(a.hash).getBoundingClientRect().top - document.querySelector(b.hash).getBoundingClientRect().top);
    const inGuide = document.querySelector('#teknik').getBoundingClientRect();
    const current = inGuide.top <= edge && inGuide.bottom > edge
      ? nav.find(a => a.hash === '#emner') : active.pop() || nav[0];
    for (const a of nav) {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  function visitDetail() {
    const target = document.getElementById(location.hash.slice(1));
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
      target.scrollIntoView();
    }
    markSection();
  }
  const header = document.querySelector('.site-header');
  function setOffset() {
    document.documentElement.style.setProperty('--nav-height', (header.offsetHeight+12)+'px');
    markSection();
  }
  setOffset();
  new ResizeObserver(setOffset).observe(header);
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    if (link.hash) link.addEventListener('click', () => {
      if (location.hash === link.hash) visitDetail();
    });
  }
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('hashchange', visitDetail);
  visitDetail();
  if (!window.GarageThree || !window.GarageNavigation || !window.GarageRoof || typeof roofProducts === 'undefined' || typeof garageSharedModel === 'undefined' || !canvas.getContext('webgl2', {alpha:true, antialias:true})) return;

  const T = window.GarageThree;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-6, 6, 5, -5, .1, 120);
  const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const light = new T.DirectionalLight(0xfff1de, 2.15);
  light.position.set(-5, 11, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, {left:-9, right:9, top:9, bottom:-9, near:1, far:30});
  light.shadow.normalBias = .012;
  light.shadow.bias = -.00012;
  const sky = new T.HemisphereLight(0xf4f8ff, 0xf2e5d6, 1.99);
  scene.add(light, sky);
  const ground = new T.Mesh(new T.PlaneGeometry(60,60), new T.ShadowMaterial({opacity:.15}));
  ground.rotation.x = -Math.PI / 2;
  // D169: neutral display plane, not a surveyed terrain elevation.
  // The chosen building/floor geometry stays unchanged.
  const displayGroundY = -.005;
  ground.position.y = displayGroundY;
  ground.receiveShadow = true;
  scene.add(ground);

  // Schematic surroundings only. No private site/fence mesh, road-edge survey
  // or legal boundary is exported. D163: broad direction from the earlier
  // trials, not their old placement or M10 as a road edge.
  const surroundings = {road:[], fence:[]};
  const surroundingsOn = {road:true, fence:true};
  function contextBox(kind, size, position, color, opacity) {
    const material = new T.MeshStandardMaterial({color, roughness:1, transparent:opacity < 1, opacity, depthWrite:opacity === 1, polygonOffset:kind === 'road', polygonOffsetFactor:-1, polygonOffsetUnits:-1});
    const mesh = new T.Mesh(new T.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.renderOrder = kind === 'road' ? -1 : 0;
    mesh.castShadow = mesh.receiveShadow = kind === 'fence';
    surroundings[kind].push(mesh);
    scene.add(mesh);
    return mesh;
  }
  // Separate, unmeasured band in front of the gate. Feathered long edges
  // deliberately avoid representing a kerb, pavement edge or plot line.
  const roadBand=contextBox('road',[14,.008,1.8],[0,-.008,5.55],0x7f8888,.25);
  roadBand.rotation.y=.06;
  for (const sign of [-1,1]) for (let i=0;i<3;i++) {
    const offset=sign*(.9+(i+.5)*.12);
    const mesh=contextBox('road',[14,.008,.12],[Math.sin(.06)*offset,-.008,5.55+Math.cos(.06)*offset],0x7f8888,.18-i*.055);
    mesh.rotation.y=.06;
  }
  // A level visual connection removes the invented step. This is a
  // circulation principle, not a designed driveway slope or surface.
  const approachGeometry = new T.BufferGeometry();
  approachGeometry.setAttribute('position',new T.Float32BufferAttribute([
    -3,-.004,3.75, 3,-.004,3.75,
    3,-.004,4.78-Math.tan(.06)*3, -3,-.004,4.78+Math.tan(.06)*3
  ],3));
  approachGeometry.setIndex([0,2,1,0,3,2]);
  approachGeometry.computeVertexNormals();
  const approach = new T.Mesh(approachGeometry,new T.MeshStandardMaterial({color:0xd9d6cd,roughness:1,side:T.DoubleSide}));
  approach.receiveShadow=true;
  surroundings.road.push(approach);
  scene.add(approach);
  // D168: retain the earlier white board-fence appearance (A-T23).
  // Recreate only the garage-side section; no private site mesh is exported.
  // The inner post face stays on the same assumed line, x=3.92.
  function fenceBox(x0,x1,s0,s1,z0,z1,color) {
    contextBox('fence',[(x1-x0)/1000,(z1-z0)/1000,(s1-s0)/1000],
      [3.92+(x0+x1)/2000,.17+(z0+z1)/2000,(s0+s1)/2000-3.85],color,1);
  }
  for (let i=0;i<5;i++) {
    const s=450+i*1775;
    fenceBox(0,100,s,s+95,-174,1600,0xfaf9f0);
    fenceBox(0,100,s-7,s+102,1600,1640,0xf2ede1);
    if (i===4) continue;
    for (const z of [125,1380]) fenceBox(6,42,s+95,s+1775,z,z+97,0xfaf9f0);
    for (let j=0;j<14;j++) {
      const at=s+98+j*120;
      fenceBox(42,60,at,at+113,-80,1520,0xf2ede1);
    }
  }
  let mode = 'outside';
  const isJoint = value => value === 'jointLocation' || value === 'jointFasteners';
  function contextVisibility() {
    renderer.shadowMap.needsUpdate = true;
    for (const key of Object.keys(surroundings)) {
      for (const mesh of surroundings[key]) mesh.visible=surroundingsOn[key] && mode !== 'jointFasteners';
      const button=get('[data-context="'+key+'"]');
      if(button)button.setAttribute('aria-pressed',String(surroundingsOn[key]));
    }
  }

  // Four exterior lights from E101. Dimensions in metres, relative to the
  // centred model. The two front housings are already in the Blender export.
  const dayGround = ground.material;
  const nightGround = new T.MeshStandardMaterial({color:0x727882, roughness:1});
  const fittings = [], beams = [];
  let night = false, illuminated = true;
  const housing = new T.MeshStandardMaterial({color:0x24292e});
  const lens = new T.MeshStandardMaterial({color:0xe9e1d1, emissive:0xffc174, emissiveIntensity:0});
  function downlight(x,y,z,side) {
    const dx = Math.sign(x) * Number(side), dz = side ? 0 : 1;
    function fixture(width,height,depth,material,h) {
      const box = new T.Mesh(new T.BoxGeometry(width,height,depth),material);
      box.position.set(x+dx*.045,h,z+dz*.045);
      if (side) box.rotation.y = Math.PI/2;
      fittings.push(box);
      scene.add(box);
    }
    if (side) fixture(.144,.21,.09,housing,y);
    fixture(.114,.022,.068,lens,y-.116);
    const beam = new T.SpotLight(0xffbf79, 24, 4.9, Math.PI*.32, .62, 2);
    beam.position.set(x+dx*.086,y-.13,z+dz*.086);
    beam.target.position.set(x+dx*.58,displayGroundY,z+dz*.58);
    beam.castShadow = true;
    beam.shadow.mapSize.set(512,512);
    beam.shadow.camera.near = .025;
    beam.shadow.normalBias = .002;
    beam.shadow.bias = -.00012;
    beam.visible = false;
    beams.push(beam);
    scene.add(beam,beam.target);
  }
  downlight(-2.48,1.705,3.75,false);
  downlight(2.48,1.705,3.75,false);
  downlight(-3,1.82,-.47,true);
  downlight(...garageSharedModel.fixtureAnchors.gardenWall,true);
  function lighting() {
    const on = night && illuminated;
    light.color.set(night ? 0x94baff : 0xfff1de);
    light.intensity = night ? .34 : 2.15;
    sky.color.set(night ? 0xa2c3ff : 0xf4f8ff);
    sky.groundColor.set(night ? 0x566784 : 0xf2e5d6);
    sky.intensity = night ? .26 : 1.99;
    for (const beam of beams) beam.visible = on;
    for (const obj of fittings) obj.visible = mode === 'outside';
    lens.emissiveIntensity = on ? 3 : 0;
    ground.material = night ? nightGround : dayGround;
    get('.model-stage').classList.toggle('night', night);
    get('#night-note').hidden = !night;
    get('#sconces').setAttribute('aria-pressed',String(illuminated));
    get('#sconces').textContent = illuminated ? 'Udelys tændt' : 'Udelys slukket';
    for (const b of section.querySelectorAll('[data-time]')) {
      b.setAttribute('aria-pressed', String(night === (b.dataset.time === 'night')));
    }
    renderer.shadowMap.needsUpdate = true;
  }

  // Pivots are measured in mm in the same local X, s system as the sketch.
  // Mesh buffers are centred on the garage and use metres above its floor.
  const items = [];
  const movers = [];
  const panels = Array.from({length:garageSharedModel.motion.panels}, () => []);
  const panelHeight = garageSharedModel.motion.panelHeight, vertical = panelHeight * panels.length, radius = garageSharedModel.motion.railRadius, railZ = garageSharedModel.motion.railZ;
  const bendEnd = vertical + radius * Math.PI / 2;
  function rail(t) {
    if (t <= vertical) return [t, railZ];
    if (t >= bendEnd) return [vertical+radius, railZ-radius-(t-bendEnd)];
    const angle = (t-vertical)/radius;
    return [vertical + radius*Math.sin(angle), railZ - radius*(1-Math.cos(angle))];
  }
  // Solve the chord to the next hinge, keeping each section rigid around the bend.
  function lift(progress) {
    let t = progress * bendEnd;
    let [y,z] = rail(t);
    for (const section of panels) {
      let lo = t, hi = t + 2*panelHeight;
      for (let i=0; i<26; i++) {
        const mid = (lo+hi)/2, [u,v] = rail(mid);
        if (Math.hypot(u-y,v-z) < panelHeight) lo = mid;
        else hi = mid;
      }
      t = (lo+hi)/2;
      const [u,v] = rail(t);
      for (const obj of section) {
        obj.position.set(0,(y+u)/2,(z+v)/2);
        obj.rotation.x = Math.atan2(v-z,u-y);
      }
      y=u; z=v;
    }
  }
  function unpack(data, type) {
    return new type(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
  }
  const contextData = typeof garageSurroundings === 'undefined' ? null : garageSurroundings;
  const houseParts = ['bay','house','houseRoof','porch'];
  function loadHouse(objects, source = {}) {
    if(objects == null)return {status:'absent'};
    const staged=[];
    try {
      if(Object.keys(objects).sort().join()!==houseParts.join())throw new Error('house parts');
      let totalBytes=0;
      const rows=[];
      for(const name of houseParts) {
        const buffers=objects[name];
        if(!Array.isArray(buffers) || !buffers.length || buffers.length>32)throw new Error('rows');
        for(const row of buffers) {
          if(!Array.isArray(row) || row.length!==3)throw new Error('row');
          const [color,points,indices]=row;
          if(typeof color!=='string' || !/^[a-f0-9]{6}$/.test(color))throw new Error('color');
          for(const encoded of [points,indices]) {
            if(typeof encoded!=='string' || !encoded.length || encoded.length%4
              || (totalBytes+=encoded.length)>8000000
              || /[^A-Za-z0-9+/=]/.test(encoded))throw new Error('buffer');
          }
          const positions=unpack(points,Float32Array), faces=unpack(indices,Uint32Array);
          if(!positions.length || positions.length%3 || !faces.length || faces.length%3
            || positions.some(v=>!Number.isFinite(v) || Math.abs(v)>100)
            || faces.some(v=>v>=positions.length/3))throw new Error('geometry');
          rows.push({name,color,positions,faces});
        }
      }
      for(const {name,color,positions,faces} of rows) {
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geometry.setIndex(Array.from(faces));
        const material=new T.MeshStandardMaterial({color:'#'+color,flatShading:true,side:T.DoubleSide,roughness:.84});
        const mesh=new T.Mesh(geometry,material);
        mesh.name='context-'+name;
        mesh.userData.source=name;
        mesh.castShadow=mesh.receiveShadow=true;
        staged.push(mesh);
      }
      surroundings.house=staged;
      surroundingsOn.house=true;
      scene.add(...staged);
      const button=get('[data-context="house"]'), note=get('#house-context-note');
      if(button)button.hidden=false;
      if(note)note.hidden=false;
      return {status:'loaded',...source};
    } catch(error) {
      for(const mesh of staged){mesh.geometry.dispose();mesh.material.dispose();}
      return {status:'invalid'};
    }
  }
  function loadPrivateHouse(data) {
    if(data == null)return {status:'absent'};
    const fields=['coordinates','objects','revision','schema','sourceSha256','units'];
    if(Object.keys(data).sort().join()!==fields.join() || data.schema!=='garage-private-house-context-v1'
      || data.units!=='m' || data.coordinates!=='garage-web' || typeof data.revision!=='string'
      || !data.revision.length || data.revision.length>80 || !data.objects
      || typeof data.sourceSha256!=='string' || !/^[a-f0-9]{64}$/.test(data.sourceSha256))return {status:'invalid'};
    return loadHouse(data.objects,{revision:data.revision,sourceSha256:data.sourceSha256});
  }
  const houseContext=contextData ? loadHouse(contextData.house) : loadPrivateHouse(window.GarageContextModel);

  // The marker lies on the display plane. Its Y is not a measured ground level.
  function loadPrivateTree(data) {
    if(data == null)return {status:'absent'};
    try {
      const fields=['schema','revision','nativeSha256','units','ownerInputs','datum','webXZFromNativeXY_m','interpretation','unknown'];
      if(typeof data!=='object' || Object.keys(data).sort().join()!==fields.sort().join()
        || data.schema!=='garage-private-tree-position-v1' || data.units!=='mm'
        || typeof data.revision!=='string' || !/^[A-Za-z0-9._-]{1,60}$/.test(data.revision)
        || typeof data.nativeSha256!=='string' || !/^[a-f0-9]{64}$/.test(data.nativeSha256)
        || (houseContext.status==='loaded' && data.nativeSha256!==houseContext.sourceSha256)
        || data.interpretation!=='normal-distance-and-circular-section-at-common-unknown-height')throw new Error('schema');
      const m=data.ownerInputs,d=data.datum,u=data.unknown,transform=data.webXZFromNativeXY_m;
      const finite=(value,limit)=>typeof value==='number' && Number.isFinite(value) && Math.abs(value)<=limit;
      if(!m || Object.keys(m).sort().join()!=='diameter,leftWallToCentre,wallToNearSurface'
        || !Object.values(m).every(value=>finite(value,100000)) || m.wallToNearSurface<0 || m.leftWallToCentre<0 || m.diameter<=0
        || !d || Object.keys(d).sort().join()!=='frontWallY,leftWallX' || !Object.values(d).every(value=>finite(value,100000))
        || !Array.isArray(transform) || transform.length!==2 || transform.some(row=>!Array.isArray(row) || row.length!==3 || !row.every(value=>finite(value,1000)))
        || !u || Object.keys(u).sort().join()!=='crown,groundElevation,measurementHeight,roots,tiltVector,treeHeight'
        || Object.values(u).some(value=>value!==null))throw new Error('source contract');
      const nativeX=(d.leftWallX+m.leftWallToCentre)/1000,nativeY=(d.frontWallY-m.wallToNearSurface-m.diameter/2)/1000;
      const [x,z]=transform.map(row=>row[0]*nativeX+row[1]*nativeY+row[2]);
      if(![x,z].every(value=>finite(value,1000)))throw new Error('projection bounds');
      const format=value=>value.toLocaleString('da-DK',{maximumFractionDigits:2});
      const measurements=get('#tree-position-measurements');
      if(measurements)measurements.textContent='Ca. '+format(m.wallToNearSurface/1000)+' m fra husmuren til nærmeste side af stammen. Stammens midte ligger ca. '+format(m.leftWallToCentre/10)+' cm inden for husets venstre kant.';
      return loadTreeMarker({x,z,diameter:m.diameter/1000},data.revision);
    }catch(error){return {status:'invalid'};}
  }
  function loadTreeMarker(point,revision='surroundings') {
    if(!point || Object.keys(point).sort().join()!=='diameter,x,z')return {status:'invalid'};
    const {x,z,diameter}=point;
    if(![x,z,diameter].every(Number.isFinite) || Math.max(Math.abs(x),Math.abs(z))>1000
      || diameter<=0 || diameter>100)return {status:'invalid'};
    const radius=diameter/2, displayY=displayGroundY+.012;
    // The stroke is drawn inside the stated circle. Its width and crosshair
    // are graphic styling only; they add no physical clearance/zone.
    const positions=[],indices=[];
    for(let i=0;i<96;i++) {
      if(i%8===7)continue;
      const n=positions.length/3;
      for(const [a,r] of [[i,radius*.84],[i,radius],[i+1,radius],[i+1,radius*.84]])
        positions.push(x+Math.cos(a*Math.PI/48)*r,displayY,z+Math.sin(a*Math.PI/48)*r);
      indices.push(n,n+1,n+2,n,n+2,n+3);
    }
    for(const [dx,dz] of [[.11,.012],[.012,.11]]){
      const n=positions.length/3;
      positions.push(x-dx,displayY,z-dz,x+dx,displayY,z-dz,x+dx,displayY,z+dz,x-dx,displayY,z+dz);
      indices.push(n,n+1,n+2,n,n+2,n+3);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const material=new T.MeshStandardMaterial({color:0x5c1440,emissive:0x5c1440,emissiveIntensity:.15,roughness:1,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(geometry,material);mesh.name='tree-plan-projection';mesh.userData.source=revision+'-plan-projection';mesh.renderOrder=2;
    surroundings.tree=[mesh];surroundingsOn.tree=true;scene.add(mesh);
    for(const selector of ['[data-context="tree"]','#tree-position-note','#tree-overview']){const el=get(selector);if(el)el.hidden=false;}
    const label=get('#tree-position-label');
    if(label)label.textContent='Bevaret træ · ca. Ø '+(diameter*100).toLocaleString('da-DK',{maximumFractionDigits:1})+' cm';
    return {status:'loaded',revision,centerXZ_m:[x,z],diameter_m:diameter,displayPlaneY_m:displayY,measurementHeight_m:null,groundElevation_m:null,treeHeight_m:null,crown:null,roots:null,tiltVector:null};
  }
  const treeContext=contextData ? loadTreeMarker(contextData.tree) : loadPrivateTree(window.GarageTreePosition);
  const treeLabel=get('#tree-position-label');
  if(treeContext.status==='loaded')canvas.parentElement.style.position='relative';
  function updateTreeLabel(){
    if(!treeLabel)return;
    if(treeContext.status!=='loaded' || !surroundingsOn.tree || mode === 'jointFasteners'){treeLabel.hidden=true;return;}
    const [x,z]=treeContext.centerXZ_m,p=new T.Vector3(x,treeContext.displayPlaneY_m,z).project(camera);
    treeLabel.hidden=Math.abs(p.x)>1 || Math.abs(p.y)>1 || p.z<-1 || p.z>1;
    if(treeLabel.hidden)return;
    const width=canvas.clientWidth, height=canvas.clientHeight;
    const labelWidth=treeLabel.offsetWidth, labelHeight=treeLabel.offsetHeight;
    const markerX=(1+p.x)*width/2, markerY=(1-p.y)*height/2;
    const below=markerY+12, above=markerY-labelHeight-12;
    const top=below+labelHeight+4<=height ? below : Math.max(4,above);
    const center=Math.max(labelWidth/2+4,Math.min(width-labelWidth/2-4,markerX));
    treeLabel.style.left=(canvas.offsetLeft+center)+'px';
    treeLabel.style.top=(canvas.offsetTop+top)+'px';
  }

  for (const [key, [title]] of Object.entries(parts)) selector.add(new Option(title, key));
  // Both alternatives select the same machine. Only one pair is visible.
  const roomLights = typeof garageRoomLighting === 'undefined' ? {} : garageRoomLighting;
  for (const [id, buffers] of Object.entries({...garageSharedModel.objects,...roomLights})) {
    if (GarageOutlet.omit(id)) continue;
    const binding=Object.hasOwn(roomLights,id) ? {role:'lamp'} : garageSharedModel.bindings[id];
    const panel=binding.panel ?? -1;
    const key=binding.role, pivot=binding.pivot_m || (panel>=0?[0,(panel+.5)*panelHeight,railZ]:null);
    for (const [row,[color,points,indices]] of buffers.entries()) {
      if(id!=='C_low' && (garageSharedModel.roofReferencePlanes.replace_model_rows[id]||[]).includes(row))continue;
      const geometry=new T.BufferGeometry(), p=unpack(points,Float32Array);
      if(pivot)for(let i=0;i<p.length;i++)p[i]-=pivot[i%3];
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geometry.setIndex(Array.from(unpack(indices,Uint32Array)));
      const material=new T.MeshStandardMaterial({color:'#'+color,flatShading:true,side:T.DoubleSide,roughness:.84});
      const obj=new T.Mesh(geometry,material);obj.name=key;
      Object.assign(obj.userData,{source:id,drain:binding.drain,move:binding.move||'',exit:binding.exit,closedOnly:binding.closedOnly});
      if(Object.hasOwn(roomLights,id)){
        obj.userData.lightHardware=!id.startsWith('room diffuser');
        obj.userData.lightColor=color;
      }
      if(pivot)obj.position.set(...pivot);
      if(panel>=0)panels[panel].push(obj);
      if(binding.pivot_m)movers.push([obj,binding.move,binding.angle_radians]);
      obj.castShadow=obj.receiveShadow=true;items.push(obj);scene.add(obj);
    }
  }
  items.push(...GarageOutlet.create(T,scene));
  const portJoint = window.GaragePortJoint.create(T, scene, garagePortJointData,
    items.find(mesh => mesh.userData.source === 'frontJacks'));
  let jointAssembled = false;
  const jointNote = get('#joint-note'), defaultJointNote = jointNote.textContent;
  const jointNotes = {
    jointLocation: 'Reserveforslag set fra vejen. Det grønne spær sidder en halv meter inde fra højre portkarm. Vælg spæret eller “Se de ni skruer” for at komme tæt på.',
    jointFasteners: 'Reserveforslaget ses fra siden. Blå viser de ni skruer i det gennemsigtige træ. Den anden planke og spæret fra den anden tagflade sættes på bagefter.',
    assembled: 'Reserveforslagets samlede træ. Den anden planke og det modstående spær er på plads. Gennemlys træet for at se skruerne igen.'
  };
  const roofVisual=window.GarageRoof.create({T,renderer,reference:garageSharedModel.roofReferencePlanes,products:roofProducts});
  roofVisual.update(roofChoice,roofLaying);scene.add(roofVisual.root);
  for(const mesh of roofVisual.activeMeshes()){mesh.name='roof';mesh.userData.source='product-roof';items.push(mesh);}
  const draw = () => {renderer.render(scene, camera);updateTreeLabel();};
  const navigation = window.GarageNavigation.create({T,camera,canvas,onChange:draw,onReset:()=>{if (isJoint(mode)) show('outside'); angle(treeContext.status==='loaded'?'tree':'start');}});
  const controls = navigation.controls;
  let contextFraming=false,contextCorners=[];
  function frameTreeContext(fromAbove){
    // Bounds are used only to frame the camera, never as the wall datum.
    const corners=[];
    for(const mesh of [...items,...(surroundings.house||[]),...surroundings.tree]){
      mesh.geometry.computeBoundingBox();mesh.updateMatrixWorld(true);
      const b=mesh.geometry.boundingBox;if(!b)continue;
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])
        corners.push(new T.Vector3(x,y,z).applyMatrix4(mesh.matrixWorld));
    }
    contextCorners=corners;
    const mid=[0,1,2].map(i=>{const key=['x','y','z'][i],values=corners.map(p=>p[key]);return (Math.min(...values)+Math.max(...values))/2;});
    controls.target.set(...mid);
    camera.position.set(...(fromAbove ? views.top : [-15,18,24])).add(controls.target);
    camera.zoom=1;
    controls.update();fit();
  }
  function contextHalf(w,h){
    camera.updateMatrixWorld(true);
    let x=0,y=0;
    for(const point of contextCorners){const p=point.clone().applyMatrix4(camera.matrixWorldInverse);x=Math.max(x,Math.abs(p.x));y=Math.max(y,Math.abs(p.y));}
    return Math.max(y,x*h/w)*1.23;
  }
  const treeOverview=get('#tree-overview');
  if(treeOverview)treeOverview.onclick=()=>{
    if(treeContext.status!=='loaded')return;
    surroundingsOn.tree=true;
    contextVisibility();
    angle('treeTop');
  };
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    let half = contextFraming ? contextHalf(w,h) : Math.max(4.5, 5.95 * h / w);
    if (mode === 'jointFasteners') half = Math.max(.15, .20 * h / w);
    Object.assign(camera, {left:-half*w/h, right:half*w/h, top:half, bottom:-half});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    draw();
  }
  function angle(key) {
    contextFraming=(key==='tree' || key==='treeTop') && treeContext.status==='loaded';
    if(contextFraming){frameTreeContext(key==='treeTop');return;}
    if (mode === 'jointFasteners') {
      controls.target.copy(portJoint.center);
      const direction = key === 'jointFasteners' ? [.42, .42, -2.94] : views[key];
      camera.position.set(...direction).add(controls.target);
      camera.zoom = 1;
      controls.update();
      fit();
      return;
    }
    controls.target.set(0, 1.82, 0);
    if (key === 'recess') controls.target.set(-2.51, 1.49, -2.04);
    if (key === 'service') controls.target.set(-2.085, 1.44, -3.6);
    if (key === 'outlets') controls.target.set(1.37, 2.4, -3.06);
    const focus = {
      start: [0,1.4,.8,.88], top: [0,1.3,.8,.86], power: [0,1.3,0,1.02], lighting: [0,1.75,0,1.0], frontPipe: [2.48,1.45,3.8,2.45], rail: [0,1.25,2.2,1.24],
      swing: [2.4,1.3,-.82,1.68], porch: [-2,1.4,.15,1.32], rearOpen: [1.4,1.4,-3.3,1.58],
      step: [-2.08,.97,-3.17,2.25], pipe: [2.2,1.59,-3.7,2], workshop: [.41,1.3,-2.62,1.55]
    }[key];
    if (focus) controls.target.set(...focus.slice(0,3));
    if (key === 'jointLocation') controls.target.set(.5, 2, 1.8);
    camera.position.set(...(key === 'jointLocation' ? [3, 5, 10] : views[key])).add(controls.target);
    camera.zoom = key === 'jointLocation' ? 1.25 : focus ? focus[3] : key === 'recess' ? 2.45 : key === 'service' ? 2.15 : key === 'outlets' ? 1.55 : 1;
    camera.updateProjectionMatrix();
    controls.update();
    fit();
  }
  function zoom(factor) { navigation.zoom(factor); }
  let charger = 'back';
  let drain = 'flat', cutaway = false;
  const drainage = {
    round: 'To runde nedløb ved porten. Lavtagets hoved- og nødafløb undersøges særskilt.',
    flat: 'Ønsket form i skitsen er ca. 100 mm bred og 50 mm dyb. Vi mangler en dansk vare med dokumenteret kapacitet og mål inklusive beslag.',
    garden: 'Venstre rør bliver ved porten. Det højre flyttes om på gavlen, til venstre for vinduet set fra haven. Lavtagets hoved- og nødafløb undersøges særskilt.'
  };
  const moves = {
    gate: ['rail','Fem led følger skinnerne ind under loftet. Træk i skyderen for at standse undervejs. Beslag og motor er uafklarede.'],
    garden: ['swing','Havedør: hængsler til venstre set udefra, åbner udad. Samme størrelse og udtryk som hoveddøren. Fri plads mod hegn og passage mangler kontrol.'],
    entry: ['porch','Hoveddør: hængsler til højre set udefra, åbner udad. Samme størrelse og udtryk som havedøren. Trappen og passagen skal kontrolleres.'],
    utility: ['step','Bryggersdøren åbner ind i garagen med hængsler til højre, set fra garagen. Bladbredden er et skøn.'],
    third: ['porch','Det nye tredje sidevindue nærmest hoveddøren. Begge rammer åbner ud til 60° i skitsen. Friskluftindtaget skal flyttes fra sit gamle prøvefelt.'],
    middle: ['porch','Det midterste af de tre sidevinduer. Begge rammer åbner ud til 60° i dette forslag.'],
    near: ['porch','Vinduet nærmest porten. Begge rammer åbner ud til 60° i dette forslag.'],
    rear: ['rearOpen','Forslag til gavlvinduet. Begge rammer åbner ud til 60°. Undgå røgafkast tæt ved vinduet.']
  };
  function tools(name) {
    for (const [panel,button] of [['motion','movement'],['drains','drainage']]) {
      get('#'+panel).hidden = name !== panel;
      get('#'+button).setAttribute('aria-expanded', name === panel);
    }
  }
  const motionButtons = [...section.querySelectorAll('[data-move]')];
  const amounts = Object.fromEntries(Object.keys(moves).map(key => [key,0]));
  const targets = {...amounts};
  let frame, last;
  function pose() {
    lift(amounts.gate);
    for(const obj of items)if(obj.userData.closedOnly)obj.visible=obj.userData.modeVisible && obj.userData.closedOnly.every(key=>amounts[key]===0);
    for (const [object,key,angle] of movers) object.rotation.y = amounts[key]*angle;
    for (const b of motionButtons) b.setAttribute('aria-pressed',targets[b.dataset.move] > 0);
    const percent = Math.round(amounts.gate*100);
    get('#height').value = percent;
    get('#travel output').textContent = percent + ' %';
    renderer.shadowMap.needsUpdate = true;
    draw();
  }
  function advance(now) {
    const dt = Math.max(0,now-last);
    last = now;
    let running = false;
    for (const key of Object.keys(amounts)) {
      const remaining = targets[key]-amounts[key];
      const delta = dt/(key === 'gate' ? 2100 : 780);
      if (Math.abs(remaining) <= delta) amounts[key] = targets[key];
      else { amounts[key] += Math.sign(remaining)*delta; running = true; }
    }
    pose();
    frame = running ? requestAnimationFrame(advance) : null;
  }
  function animate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Object.assign(amounts,targets);
      pose();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(advance);
    }
  }
  function closeAll(immediate) {
    for (const key of Object.keys(targets)) targets[key] = 0;
    if (immediate) {
      cancelAnimationFrame(frame);
      frame = null;
      Object.assign(amounts,targets);
      pose();
    } else animate();
  }
  let exit = 'roof';
  const wallNotes = {
    airP: 'Printeren kan få et kort rør gennem gavlen. Afkastet er tæt på vinduet.',
    airM: 'CNC-røret skal til siden for at gå fri af vinduet. Behovet afhænger af metal og kølevæske.',
    all: 'De korte rør ender tæt på vinduet, hvor luften kan komme ind igen.'
  };
  function show(next, key = '') {
    const leavingJoint = isJoint(mode) && !isJoint(next);
    const wasAir = mode === 'air';
    const isPower = next === 'power';
    const lightSupports = isPower && (!key || key === 'lamp');
    if (next === 'air' || isPower || (next !== 'outside' && !get('#drains').hidden)) tools('');
    cutaway = next === 'open' && !get('#motion').hidden;
    get('#power-key').hidden = !isPower;
    get('#charger').hidden = !isPower || key !== 'carPower';
    for (const button of section.querySelectorAll('[data-charger]')) {
      button.setAttribute('aria-pressed',button.dataset.charger === charger);
    }
    for (const b of section.querySelectorAll('[data-power]')) b.setAttribute('aria-pressed', b.dataset.power === key);
    for (const b of section.querySelectorAll('[data-drain]')) b.setAttribute('aria-pressed', b.dataset.drain === drain);
    mode = next;
    if (next !== 'outside') night = false;
    lighting();
    get('#air-key').hidden = mode !== 'air';
    get('#outlets').hidden = mode !== 'air';
    for (const b of section.querySelectorAll('[data-exit]')) b.setAttribute('aria-pressed', b.dataset.exit === exit);
    for (const b of section.querySelectorAll('[data-route]')) b.setAttribute('aria-pressed', b.dataset.route === key);
    const framing = mode === 'frame' || mode === 'air' || mode === 'jointLocation';
    if (mode === 'air' && (!wasAir || !key)) angle(exit === 'wall' ? 'outlets' : 'ducts');
    if (isPower) angle(key && key !== 'carPower' ? parts[key][3] : 'power');
    selector.value = key;
    for (const b of section.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    for (const mesh of items) {
      const name = mesh.name;
      mesh.visible = power.includes(name) ? isPower && (!key || key === name)
        : roof.includes(name) ? mode === 'outside'
        : name.startsWith('air') ? mode === 'air' && (!mesh.userData.exit || mesh.userData.exit === exit)
        : shell.includes(name) ? !framing
        : ['frame','brace','notch'].includes(name) ? framing || (name === 'frame' && lightSupports)
        : name === 'rafters' ? mode !== 'outside' && !cutaway && (!isPower || lightSupports) : true;
      if (name === 'carPower') {
        // Rotate a 310 × 175 mm symbol from the rear wall to the left-hand wall.
        const side = charger === 'side';
        mesh.rotation.y = side ? Math.PI/2 : 0;
        mesh.position.set(side ? .75 : 0,0,side ? -1.67 : 0);
      }
      mesh.castShadow = !isPower;
      if (mesh.userData.drain && !mesh.userData.drain.includes(drain)) mesh.visible = false;
      mesh.material.emissive.set(!isPower && name !== 'rain' && name === key && !name.startsWith('air') ? 0x482510 : 0);
      if (mesh.userData.lightColor) {
        const schematic = mesh.userData.source.includes(' rail') || mesh.userData.source.includes(' pad') ? 'e8a441' : '006b83';
        mesh.material.color.set('#' + (key === 'lamp' ? schematic : mesh.userData.lightColor));
      }
      if (isPower) {
        mesh.material.transparent = name !== 'floor' && !power.includes(name);
        mesh.material.opacity = mesh.material.transparent ? (lightSupports && ['frame','rafters'].includes(name) ? .24 : .125) : 1;
        if (power.includes(name) && !mesh.userData.lightHardware && !(name === 'lamp' && mesh.material.color.getHexString() === '6d7775')) mesh.material.emissive.copy(mesh.material.color).multiplyScalar(.28);
        mesh.material.depthWrite = !mesh.material.transparent;
      } else if (mode === 'air') {
        mesh.material.transparent = name !== 'floor' && (key.startsWith('air') ? key !== name : !name.startsWith('air'));
        mesh.material.opacity = mesh.material.transparent ? .22 : 1;
        mesh.material.depthWrite = !mesh.material.transparent;
      } else {
        mesh.material.transparent = false;
        mesh.material.opacity = 1;
        mesh.material.depthWrite = true;
      }
    }
    if (mode === 'jointFasteners') for (const mesh of items) mesh.visible = false;
    portJoint.show(mode, jointAssembled);
    for (const button of section.querySelectorAll('[data-joint-view]')) {
      button.setAttribute('aria-pressed', String(mode === button.dataset.jointView));
    }
    get('#joint-back').hidden = !isJoint(mode);
    const assemble = get('#joint-assembled');
    assemble.hidden = mode !== 'jointFasteners';
    assemble.setAttribute('aria-pressed', String(jointAssembled));
    assemble.textContent = jointAssembled ? 'Gennemlys træet' : 'Vis samlet træ';
    jointNote.textContent = mode === 'jointFasteners' && jointAssembled ? jointNotes.assembled : jointNotes[mode] || defaultJointNote;
    get('.context-footer').hidden = mode === 'jointFasteners';
    ground.visible = mode !== 'jointFasteners';
    contextVisibility();
    if (leavingJoint && !isPower && mode !== 'air') angle('start');
    for(const obj of items){obj.userData.modeVisible=obj.visible;if(obj.userData.closedOnly)obj.visible=obj.visible && obj.userData.closedOnly.every(k=>amounts[k]===0);}
    description.textContent = key ? parts[key][1] : summary[mode];
    if (mode === 'air' && exit === 'wall' && (!key || wallNotes[key])) description.textContent = wallNotes[key || 'all'];
    if (cutaway && !key) description.textContent = 'Tag og spær er skjult, så du kan se bevægelserne. Luk panelet for at se spærene igen.';
    if (key === 'carPower' && charger === 'side') description.textContent =
      'Set fra vejen står boksen på venstre væg mellem glasdør og vinduer. Når bilen bakkes ind, vender ladestikket mod denne væg. Traileren kan stå i vejen.';
    if (key === 'rain') description.textContent = drainage[drain];
    const link = key ? parts[key][2] : {outside:'tagvalg',open:'spaer',frame:'hjoerne',air:'luft',power:'el'}[mode];
    more.href = '#' + link;
    more.textContent = labels[link] + ' →';
    renderer.shadowMap.needsUpdate = true;
    draw();
  }
  function inspectJoint(view) {
    tools('');
    jointAssembled = false;
    show(view, 'portJoint');
    angle(view);
  }
  for (const button of section.querySelectorAll('[data-joint-view]')) {
    button.onclick = () => inspectJoint(button.dataset.jointView);
  }
  get('#joint-assembled').onclick = () => {
    jointAssembled = !jointAssembled;
    show('jointFasteners', 'portJoint');
  };
  get('#joint-back').onclick = () => {
    show('outside');
    angle(treeContext.status === 'loaded' ? 'tree' : 'start');
    get('[data-joint-view="jointLocation"]').focus({preventScroll:true});
  };
  function focusMove(key, changeAngle) {
    tools('motion');
    if (!changeAngle && mode === 'open' && !cutaway) show(mode);
    const [view,note] = moves[key];
    const next = key === 'utility' || key === 'gate' ? 'open' : 'outside';
    if (changeAngle) {
      show(next);
      angle(view);
    }
    description.textContent = note;
    const link = key === 'gate' ? 'port' : key === 'utility' ? 'hjoerne' : 'karme';
    more.href = '#' + link;
    more.textContent = labels[link] + ' →';
  }
  function toggle(key, changeAngle) {
    focusMove(key,changeAngle);
    targets[key] = targets[key] === 1 ? 0 : 1;
    animate();
  }
  for (const button of motionButtons) button.onclick = () => toggle(button.dataset.move,true);
  get('#height').oninput = e => {
    const value = Number(e.target.value)/100;
    focusMove('gate', mode !== 'open');
    targets.gate = amounts.gate = value;
    pose();
  };
  get('#close-all').onclick = () => { closeAll(false); description.textContent = 'Alle døre, vinduer og porten lukkes.'; };
  get('#movement').onclick = () => {
    const open = get('#motion').hidden;
    tools(open ? 'motion' : '');
    if (isJoint(mode) || ['air','power'].includes(mode)) { show('outside'); angle('start'); }
    else show(mode);
    description.textContent = open ? 'Vælg en del for at åbne den. Tryk igen for at lukke. Du kan også trykke direkte på døre, vinduer og port.' : summary[mode];
  };
  function chooseDrain(choice) {
    tools('drains');
    drain = choice;
    show('outside','rain');
    angle(choice === 'garden' ? 'pipe' : 'frontPipe');
  }
  get('#drainage').onclick = () => {
    if (get('#drains').hidden) chooseDrain(drain);
    else { tools(''); show('outside'); angle('start'); }
  };
  for (const b of section.querySelectorAll('[data-drain]')) b.onclick = () => chooseDrain(b.dataset.drain);
  for (const b of section.querySelectorAll('[data-power]')) b.onclick = () => show('power',b.dataset.power);
  for (const b of section.querySelectorAll('[data-charger]')) b.onclick = () => {
    charger = b.dataset.charger;
    show('power','carPower');
  };
  for (const link of document.querySelectorAll('[data-inspect]')) link.onclick = () => {
    const key = link.dataset.inspect;
    if (key === 'gate') focusMove('gate', true);
    else if (key === 'low' || key === 'left') { selector.value = key; selector.onchange(); }
    else if (key === 'frame') { tools(''); show('frame'); angle('start'); }
    else show('power',key);
    canvas.focus({preventScroll:true});
  };
  function compare(choice) {
    exit = choice;
    const key = ['airP','airM'].includes(selector.value) ? selector.value : '';
    show('air',key);
    angle('outlets');
  }
  for (const button of section.querySelectorAll('[data-exit]')) {
    button.onclick = () => compare(button.dataset.exit);
  }
  for (const button of document.querySelectorAll('#luft [data-compare]')) {
    button.onclick = () => {
      selector.value = '';
      compare(button.dataset.compare);
      get('[data-exit="' + exit + '"]').focus({preventScroll:true});
      section.scrollIntoView();
    };
  }
  for (const button of section.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      if (button.dataset.mode === 'frame') tools('');
      if (["passage","brace","notch"].includes(selector.value) || mode === "air" || mode === "power") angle("start");
      show(button.dataset.mode);
    };
  }
  for (const button of section.querySelectorAll('[data-angle]')) {
    button.onclick = () => angle(button.dataset.angle==='top' && mode==='outside' && surroundingsOn.tree ? 'treeTop' : button.dataset.angle);
  }
  for (const button of section.querySelectorAll('[data-context]')) {
    button.onclick = () => {
      const key=button.dataset.context;
      if(!surroundings[key] || button.hidden)return;
      surroundingsOn[key]=!surroundingsOn[key];
      contextVisibility();
      if(key==='tree' && surroundingsOn.tree)angle('tree');
      else draw();
    };
  }
  for (const button of section.querySelectorAll('[data-detail], [data-route]')) {
    button.onclick = () => {
      selector.value = button.dataset.detail || button.dataset.route;
      selector.onchange();
    };
  }
  selector.onchange = () => {
    const key = selector.value;
    if (key === 'portJoint') return inspectJoint('jointLocation');
    if (!key) return show(isJoint(mode) ? 'outside' : mode);
    if (key === 'rafters' || key === 'frame') tools('');
    if (power.includes(key)) return show('power',key);
    if (key === 'rain') return chooseDrain(drain);
    const next = key.startsWith('air') ? 'air' : key === 'passage' ? 'outside' : ['notch','brace','frame'].includes(key) ? 'frame' : inside.includes(key) ? 'open'
      : shell.includes(key) || roof.includes(key) ? 'outside' : isJoint(mode) || ['power','air'].includes(mode) ? 'outside' : mode;
    show(next,key);
    angle(['airP','airM'].includes(key) ? 'outlets' : parts[key][3]);
  };
  get('#bigger').onclick = () => zoom(1.2);
  get('#smaller').onclick = () => zoom(1/1.2);
  for (const b of section.querySelectorAll('[data-time]')) b.onclick = () => {
    night = b.dataset.time === 'night';
    illuminated = true;
    if (mode !== 'outside' && night) { tools(''); show('outside'); angle('start'); }
    else { lighting(); draw(); }
  };
  get('#sconces').onclick = () => { illuminated = !illuminated; lighting(); draw(); };
  get('#reset').onclick = () => { night = false; illuminated = true; closeAll(true); charger = 'back'; drain = 'flat'; tools(''); exit = 'roof'; for(const key of Object.keys(surroundingsOn))surroundingsOn[key]=true; contextVisibility(); show('outside'); angle(treeContext.status==='loaded'?'tree':'start'); };
  const ray = new T.Raycaster();
  let start;
  canvas.addEventListener('pointerdown', e => start = e.isPrimary && [e.clientX,e.clientY]);
  canvas.addEventListener('pointerup', e => {
    if (!start || e.button !== 0 || Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5) return;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(
      2*(e.clientX-box.left)/box.width-1, 1-2*(e.clientY-box.top)/box.height
    ),camera);
    if (isJoint(mode)) {
      if (mode === 'jointLocation' && ray.intersectObject(portJoint.jack, false).length) inspectJoint('jointFasteners');
      return;
    }
    const pickable = items.filter(m => m.visible && (mode !== 'air' || m.name.startsWith('air')) && (mode !== 'power' || power.includes(m.name)));
    if (portJoint.jack.visible && (mode === 'frame' || mode === 'open')) pickable.push(portJoint.jack);
    const hit = ray.intersectObjects(pickable, false)[0];
    if (hit?.object === portJoint.jack) return inspectJoint('jointFasteners');
    const mesh = hit?.object;
    if (mesh?.userData.move) {
      show(mode,mesh.name);
      toggle(mesh.userData.move,false);
    } else if (mesh?.name === 'rain') chooseDrain(drain);
    else show(mode, mesh ? mesh.name : '');
  });
  canvas.addEventListener('webglcontextlost', () => section.classList.remove('interactive'));
  canvas.addEventListener('webglcontextrestored', () => {
    section.classList.add('interactive');
    show(mode,selector.value);
    fit();
  });
  contextVisibility();
  show('outside');
  angle(treeContext.status==='loaded'?'tree':'start');
  window.garageModelQA={get state(){return {revision:garageSharedModel.revision,roofChoice,roofLaying,roofGeometry:roofVisual.state,mode,night,amounts:{...amounts},surroundings:{...surroundingsOn},portJoint:{revision:garagePortJointData.revision,assembled:jointAssembled,...portJoint.state},privateContext:{...houseContext},treePosition:{...treeContext},contextFraming,contextMeshes:Object.fromEntries(Object.entries(surroundings).map(([key,meshes])=>[key,meshes.map(m=>({source:m.userData.source,visible:m.visible,position:m.position.toArray(),rotation:m.rotation.toArray().slice(0,3)}))])),panelMeshes:panels.map(a=>a.map(m=>m.userData.source)),items:items.map(m=>({source:m.userData.source,role:m.name,move:m.userData.move,visible:m.visible,position:m.position.toArray(),rotation:m.rotation.toArray().slice(0,3),closedOnly:m.userData.closedOnly})),fittings:fittings.map(m=>m.position.toArray())}}};
  section.classList.add('interactive');
  function openLinkedJoint() { if (location.hash === '#portspaer') inspectJoint('jointLocation'); }
  window.addEventListener('hashchange', openLinkedJoint);
  for (const link of document.querySelectorAll('a[href="#portspaer"]')) link.addEventListener('click', openLinkedJoint);
  openLinkedJoint();
  fit();
  new ResizeObserver(fit).observe(canvas);
})();
