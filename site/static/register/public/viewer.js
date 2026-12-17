/* The public page and the sections below the sketch work without WebGL. */
(() => {
  const section = document.querySelector('#garage-3d');
  const get = selector => section.querySelector(selector);
  const canvas = get('canvas');
  const selector = get('#part');
  const description = get('#explanation');
  const more = get('#more');
  const views = {
    start: [-10, 7, 14], front: [0, 1, 16], rear: [0, 1, -16],
    left: [-16, 1, 0], right: [16, 1, 0], top: [0, 16, .01],
    recess: [-15, 5, -8], service: [-5, 1.4, -15], ducts: [-9, 12, 12], corner: [-10, 8, -14], work: [-4, 14, 8]
  };
  // Human labels, descriptions, detail anchors and suggested viewpoints.
  const parts = {
    roof: ['Ståltag', 'Valmen skråner ned mod porten. Kipbjælken løber fra valmen tilbage til gavlen.', 'tagvalg', 'start'],
    low: ['Lavt tag', 'Det lave felt giver plads til husets udhæng. Overgangen skal både være tæt og kunne renses.', 'tagvalg', 'corner'],
    rain: ['Tagrender og nedløb', 'To nedløb står ved porten. Det lave tag har sit eget udløb.', 'regnvand', 'start'],
    front: ['Væg ved porten', 'En bjælke over porten skal føre lasten ud til stolperne i siderne.', 'vaeglag', 'front'],
    gate: ['Garageport', 'Her er der ruder i øverste led. Der skal være plads til skinnerne under loftet.', 'billeder', 'front'],
    left: ['Venstre væg', 'To vinduer og glas i døren giver dagslys og efterlader plads til ophæng.', 'vaeglag', 'left'],
    glass: ['Glasdør og sidevinduer', 'Karmene flugter foroven. Vælg Skelet for at se træet omkring åbningerne.', 'karme', 'left'],
    right: ['Højre væg', 'Døren sidder i sidevæggen, så filebænken kan fortsætte langs hele bagvæggen.', 'vaeglag', 'right'],
    door: ['Havedør', 'Vi undersøger, om døren kan åbne udad med hængslerne tættest på porten.', 'karme', 'right'],
    back: ['Gavl mod haven', 'Gavlen bærer enden af kipbjælken. Tilslutningen til huset er forenklet.', 'vaeglag', 'rear'],
    window: ['Gavlvindue', 'Det brede vindue giver dagslys ved filebænken. Stolpen under kippen står ved siden af vinduet.', 'karme', 'rear'],
    rafters: ['Spær og kipbjælke', 'Den blå bjælke bærer spærene langs kippen. Ved porten følger de skrå spær valmen.', 'spaer', 'start'],
    frame: ['Vægskelet', 'Se stolperne ved porten og træet omkring vinduerne. Samlinger og bæreevne skal beregnes.', 'vaeglag', 'start'],
    floor: ['Gulv', 'Der skal være plads til gulvets afsluttende overflade ved port og døre.', 'billeder', 'work'],
    passage: ['Bryggersåbning', 'Se åbningen under det lave tag. Det grå trin fører ned i garagen. Huset og dørbladet er udeladt.', 'hjoerne', 'service'],
    notch: ['Indrykket hjørne', 'De lyse stolper følger indhakket i gulvet. Den blågrønne stolpe står under det lave tag.', 'hjoerne', 'recess'],
    brace: ['Forslag til skråstøtte', 'Den skrå støtte er vist med rødt. Den skal undersøges som alternativ til en stolpe uden for gulvet.', 'hjoerne', 'recess'],
    airI: ['Tilluft', 'Blå viser et muligt luftindtag i væggen med to vinduer. Det tredje vindue ville optage samme plads.', 'luft', 'ducts'],
    airG: ['Rumudsugning', 'Grøn viser et muligt afkast for garagens rumluft. Luft fra garagen skal holdes adskilt fra boligen.', 'luft', 'ducts'],
    airP: ['Filamentprinter', 'Lilla viser en mulig føring fra et lukket printerkabinet til et separat afkast.', 'luft', 'ducts'],
    airM: ['Metalbearbejdning', 'Orange viser en mulig separat føring fra CNC-maskinen. Behovet afhænger af spåner, støv og kølemiddel.', 'luft', 'ducts'],
    work: ['Filebænk', 'Den lange bordplade ligger under vinduet mod haven.', 'billeder', 'work']
  };
  const labels = {
    hjoerne: 'Læs om indhakket', luft: 'Se principper for ventilation',
    vaeglag: 'Se væggens lag', regnvand: 'Læs om regnvand', karme: 'Se karmmål',
    spaer: 'Sammenlign spær', tagvalg: 'Sammenlign tagene A–E', billeder: 'Se billeder og detaljer'
  };
  const shell = ['front', 'left', 'right', 'back'];
  const roof = ['roof', 'low', 'rain'];
  const inside = ['rafters', 'work', 'floor'];
  const summary = {
    air: 'Stiplede linjer viser mulige føringer. Vælg en farve for at se, hvad den betyder.',
    outside: 'Drej skitsen for at se alle sider. Vælg Uden tag for at se spærene.',
    open: 'Taget og tagrenderne er skjult. Vælg Ovenfra for at se kipbjælken og det lave tag.',
    frame: 'Her er beklædningen fjernet. Træet viser princippet for bæringen. Dimensionerne er foreløbige.'
  };
  const nav = [...document.querySelectorAll('.masthead a[href^="#"]:not(.wordmark)')];
  function markSection() {
    const current = nav.filter(a => document.querySelector(a.hash).getBoundingClientRect().top <= 155).pop() || nav[0];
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
  window.addEventListener('scroll', markSection, {passive: true});
  window.addEventListener('hashchange', visitDetail);
  more.addEventListener('click', () => {
    if (location.hash === more.hash) visitDetail();
  });
  visitDetail();
  if (!window.GarageThree || typeof garageSketch === 'undefined' || !canvas.getContext('webgl2', {alpha:true, antialias:true})) return;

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
  scene.add(light, new T.HemisphereLight(0xf4f8ff, 0xf2e5d6, 1.99));
  const ground = new T.Mesh(new T.PlaneGeometry(60,60), new T.ShadowMaterial({opacity:.15}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.19;
  ground.receiveShadow = true;
  scene.add(ground);

  const items = [];
  function unpack(data, type) {
    return new type(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
  }
  for (const [key, [title]] of Object.entries(parts)) {
    selector.add(new Option(title, key));
    for (const [color, points, indices] of garageSketch[key]) {
      const geometry = new T.BufferGeometry();
      const p = Float32Array.from(unpack(points, Int16Array), v => v / 487);
      geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geometry.setIndex(Array.from(unpack(indices, Uint16Array)));
      const material = new T.MeshStandardMaterial({
        color: '#' + color, flatShading:true, side:T.DoubleSide, roughness:.84
      });
      const obj = new T.Mesh(geometry, material);
      obj.name = key;
      obj.castShadow = obj.receiveShadow = true;
      items.push(obj);
      scene.add(obj);
    }
  }
  const controls = new T.OrbitControls(camera, canvas);
  controls.minPolarAngle = .0001;
  controls.maxPolarAngle = Math.PI / 2;
  controls.minZoom = .65;
  controls.maxZoom = 4;
  controls.enableZoom = false;
  controls.rotateSpeed = .65;
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);
  canvas.addEventListener('focus', () => controls.enableZoom = true);
  canvas.addEventListener('blur', () => controls.enableZoom = false);
  canvas.addEventListener('pointerdown', () => {
    canvas.focus({preventScroll:true});
    controls.enableZoom = true;
  }, true);
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const half = Math.max(4.5, 5.95 * h / w);
    Object.assign(camera, {left:-half*w/h, right:half*w/h, top:half, bottom:-half});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    draw();
  }
  function angle(key) {
    controls.target.set(0, 1.82, 0);
    if (key === 'recess') controls.target.set(-2.51, 1.49, -2.04);
    if (key === 'service') controls.target.set(-2.085, 1.44, -3.6);
    camera.position.set(...views[key]).add(controls.target);
    camera.zoom = key === 'recess' ? 2.45 : key === 'service' ? 2.15 : 1;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function zoom(factor) {
    camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * factor));
    camera.updateProjectionMatrix();
    draw();
  }
  let mode = 'outside';
  function show(next, key = '') {
    const wasAir = mode === 'air';
    mode = next;
    get('#air-key').hidden = mode !== 'air';
    const framing = mode === 'frame' || mode === 'air';
    if (mode === "air" && (!wasAir || !key)) angle("ducts");
    selector.value = key;
    for (const b of section.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    for (const mesh of items) {
      const name = mesh.name;
      mesh.visible = roof.includes(name) ? mode === 'outside'
        : name.startsWith('air') ? mode === 'air'
        : shell.includes(name) ? !framing
        : ['frame','brace','notch'].includes(name) ? framing
        : name === 'rafters' ? mode !== 'outside' : true;
      mesh.material.emissive.set(name === key && !name.startsWith('air') ? 0x482510 : 0);
      if (mode === 'air') {
        mesh.material.transparent = name !== 'floor' && (key.startsWith('air') ? key !== name : !name.startsWith('air'));
        mesh.material.opacity = mesh.material.transparent ? .22 : 1;
        mesh.material.depthWrite = !mesh.material.transparent;
      } else {
        mesh.material.transparent = false;
        mesh.material.opacity = 1;
        mesh.material.depthWrite = true;
      }
    }
    description.textContent = key ? parts[key][1] : summary[mode];
    const link = key ? parts[key][2] : {outside:'tagvalg',open:'spaer',frame:'hjoerne',air:'luft'}[mode];
    more.href = '#' + link;
    more.textContent = labels[link] + ' →';
    renderer.shadowMap.needsUpdate = true;
    draw();
  }
  for (const button of section.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      if (["passage","brace","notch"].includes(selector.value) || mode === "air") angle("start");
      show(button.dataset.mode);
    };
  }
  for (const button of section.querySelectorAll('[data-angle]')) {
    button.onclick = () => angle(button.dataset.angle);
  }
  for (const button of section.querySelectorAll('[data-detail], [data-route]')) {
    button.onclick = () => {
      selector.value = button.dataset.detail || button.dataset.route;
      selector.onchange();
    };
  }
  selector.onchange = () => {
    const key = selector.value;
    if (!key) return show(mode);
    const next = key.startsWith('air') ? 'air' : key === 'passage' ? 'outside' : ['notch','brace','frame'].includes(key) ? 'frame' : inside.includes(key) ? 'open'
      : shell.includes(key) || roof.includes(key) ? 'outside' : mode;
    show(next,key);
    angle(parts[key][3]);
  };
  get('#bigger').onclick = () => zoom(1.2);
  get('#smaller').onclick = () => zoom(1/1.2);
  get('#reset').onclick = () => { angle('start'); show('outside'); };
  canvas.onkeydown = event => {
    const key = event.key;
    if (key === 'Home') angle('start');
    else if (['+', '=', '-'].includes(key)) zoom(key === '-' ? 1/1.2 : 1.2);
    else if (key.startsWith('Arrow')) {
      const x = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft');
      const y = Number(key === 'ArrowUp') - Number(key === 'ArrowDown');
      if (event.shiftKey) {
        const step = new T.Vector3(x, y, 0).applyQuaternion(camera.quaternion).multiplyScalar(.35);
        camera.position.add(step);
        controls.target.add(step);
      } else {
        const orbit = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        orbit.theta += x * Math.PI / 12;
        orbit.phi = Math.min(Math.PI / 2, Math.max(.001, orbit.phi - y * .14));
        camera.position.setFromSpherical(orbit).add(controls.target);
      }
      controls.update();
    } else return;
    event.preventDefault();
  };
  const ray = new T.Raycaster();
  let start;
  canvas.addEventListener('pointerdown', e => start = e.isPrimary && [e.clientX,e.clientY]);
  canvas.addEventListener('pointerup', e => {
    if (!start || e.button !== 0 || Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5) return;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(
      2*(e.clientX-box.left)/box.width-1, 1-2*(e.clientY-box.top)/box.height
    ),camera);
    const hit = ray.intersectObjects(items.filter(m => m.visible && (mode !== 'air' || m.name.startsWith('air'))), false)[0];
    show(mode, hit ? hit.object.name : '');
  });
  canvas.addEventListener('webglcontextlost', () => section.classList.remove('interactive'));
  canvas.addEventListener('webglcontextrestored', () => {
    section.classList.add('interactive');
    show(mode,selector.value);
    fit();
  });
  angle('start');
  show('outside');
  section.classList.add('interactive');
  fit();
  new ResizeObserver(fit).observe(canvas);
})();
