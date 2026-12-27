(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const palette = {
    boards: ['#bf8251', '#825333'], timber: ['#e1ba7d', '#916f45'], air: ['#e9f4f3', '#78a4aa'],
    wind: ['#889da0', '#4b6266'], wool: ['#e3bf61', '#af8433'], seal: ['#39776d', '#1d544b'],
    service: ['#dfc384', '#a88a53'], board: ['#c5c6bb', '#83867d'], finish: ['#e4ded2', '#aba59b'],
    tile: ['#af583e', '#733e31'], weather: ['#536361', '#384540']
  };
  function add(parent, tag, attributes, value) {
    const node = document.createElementNS(ns, tag);
    for (const [key, val] of Object.entries(attributes)) node.setAttribute(key, val);
    if (value) node.textContent = value;
    parent.append(node);
    return node;
  }
  function pattern(defs, kind, material) {
    const [base, line] = palette[material];
    const id = 'cut-' + kind + '-' + material;
    const cell = add(defs, 'pattern', {id, width: 14, height: 14, patternUnits: 'userSpaceOnUse'});
    add(cell, 'rect', {width: 14, height: 14, fill: base});
    const marks = {
      boards: 'M3 0V14 M7 0C5 6 9 8 7 14', timber: 'M0 5C5 2 9 8 14 5',
      air: 'M1 7H6', wind: 'M0 13L4 9 M10 5L14 1', wool: 'M-2 8Q1 0 4 7T10 7T16 7',
      seal: '', service: 'M0 3L4 7L8 3 M8 10L12 14', board: 'M3 7h1 M10 2h1',
      finish: 'M4 10h1', tile: 'M0 3H14 M7 3v3', weather: 'M1 9L5 5'
    };
    if (marks[material]) add(cell, 'path', {d: marks[material], stroke: line, 'stroke-width': 1.1, fill: 'none'});
    return 'url(#' + id + ')';
  }
  function draw(svg, kind, layers) {
    const wall = kind === 'wall';
    const defs = add(svg, 'defs', {});
    const fills = {};
    for (const {material} of layers) {
      if (!fills[material]) fills[material] = pattern(defs, kind, material);
    }
    const label = (x, y, value, anchor='start') =>
      add(svg, 'text', {x, y, 'text-anchor': anchor, class: 'layer-cut__svg-label'}, value);
    const frame = add(svg, 'g', {transform: wall ? 'translate(91 42)' : 'translate(62 111) rotate(-25) scale(.86)'});
    // Graphic spacing, deliberately independent of any historical or proposed thickness.
    const sizes = wall ? [20, 22, 23, 12, 59, 7, 37, 15, 15] : [11, 12, 11, 5, 9, 12, 21, 5, 13, 9];
    const panels = [];
    let offset = 0;
    for (const [i, layer] of layers.entries()) {
      const size = sizes[i];
      const group = add(frame, 'g', {class: 'layer-cut__panel', 'data-cut-piece': i});
      const a = wall ? offset : 0, b = wall ? 0 : offset;
      const w = wall ? size : 253, h = wall ? 120 : size;
      add(group, 'rect', {x:a, y:b, width:w, height:h, fill:fills[layer.material],
        stroke:'#5c655c', 'stroke-width':.85});
      const side = wall
        ? [[a,b],[a+22,b-13],[a+w+22,b-13],[a+w,b]]
        : [[a+w,b],[a+w+14,b-7],[a+w+14,b+h-7],[a+w,b+h]];
      add(group, 'polygon', {points:side.map(p=>p.join(',')).join(' '),fill:palette[layer.material][0],
        stroke:'#5c655c','stroke-width':.85});
      if (layer.material === 'wool' || layer.material === 'service') {
        // A timber member and insulation share this single depth band.
        const timber = layer.material === 'wool' || wall;
        if (timber) add(group,'rect',{x:a+(wall?0:96), y:b+(wall?47:0), width:wall?w:12,
          height:wall?12:h, fill:'#c29862',stroke:'#826a48','stroke-width':.8});
      }
      panels.push(group);
      offset += size;
    }
    if (wall) {
      label(86,187,'Ude','end'); label(286,187,'Værksted');
    } else {
      add(svg, 'path', {d:'M78 77L64 105 M309 24L279 23', fill:'none', stroke:'#747769', 'stroke-width':1});
      label(68,72,'Tagfod','middle'); label(313,28,'Mod kip'); label(287,165,'Værksted','middle');
    }
    return panels;
  }
  for (const root of document.querySelectorAll('[data-layer-cut]')) {
    if (root.dataset.ready) continue;
    const kind = root.dataset.layerCut;
    const rows = [...root.querySelectorAll('.layer-cut__legend li')];
    const layers = rows.map(row=>({name:row.querySelector('b').textContent, role:row.querySelector('span').textContent,
      material:row.dataset.surface}));
    const svg = root.querySelector('.layer-cut__diagram');
    if (!['wall','roof'].includes(kind) || layers.length !== (kind === 'wall' ? 9 : 10)
        || layers.some(l=>!Object.hasOwn(palette,l.material))) continue;
    const pieces = draw(svg, kind, layers);
    const names = ['next','back','reset'];
    const buttons = Object.fromEntries(names.map(k=>[k,root.querySelector('[data-peel="'+k+'"]')]));
    let removed = 0;
    function update() {
      pieces.forEach((g,i)=>{
        g.style.display = i < removed ? 'none' : '';
        g.classList.toggle('layer-cut__panel--active', i === removed);
      });
      const current = layers[removed];
      root.querySelector('.layer-cut__progress').textContent = current
        ? 'Synligt yderst · lag ' + (removed+1) + ' af ' + layers.length : 'Alle ' + layers.length + ' lag er fjernet';
      root.querySelector('.layer-cut__name').textContent = current ? current.name : 'Inde i værkstedet';
      root.querySelector('.layer-cut__function').textContent = current ? current.role : 'Læg ét lag tilbage for at bygge op fra rummet, eller saml hele snittet.';
      buttons.next.setAttribute('aria-disabled', String(removed === layers.length));
      for (const key of ['back','reset']) buttons[key].setAttribute('aria-disabled', String(removed === 0));
    }
    for (const key of names) buttons[key].addEventListener('click', ()=>{
      if (buttons[key].getAttribute('aria-disabled') === 'true') return;
      removed = key === 'next' ? removed + 1 : key === 'back' ? removed - 1 : 0;
      update();
    });
    update();
    root.querySelector('.layer-cut__legend').open = false;
    root.querySelector('.layer-cut__interactive').hidden = false;
    root.dataset.ready = 'true';
  }
})();
