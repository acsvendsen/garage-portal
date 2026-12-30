/* D325 · Shared, schematic clearance study at the right edge of the steps.
   The short length stops at its own end. No presumed underground connection.
   Same project axes and geometry in the two exterior views and the inspector. */
window.GarageOutlet = (() => {
  const point = (T,x,s,z) => new T.Vector3((x-580)/1000,(z+170)/1000,(s-3850)/1000);
  const omit = id => id==='C_outlet'||id==='C_channel';

  function create(T,scene,inspect=false) {
    const world=(...p)=>point(T,...p);
    const parts=[], x=-2222.5, s=1420;
    const blue=inspect?0x1476bc:0x394751, steel=inspect?0x197065:0x566268;
    function add(geometry,material,name) {
      const m = new T.Mesh(geometry,new T.MeshStandardMaterial({color:material,side:T.DoubleSide,roughness:.8,flatShading:true}));
      m.name='rain';
      m.userData.source='D325-'+name;
      m.castShadow=m.receiveShadow=true;
      scene.add(m);
      parts.push(m);
      return m;
    }
    function surface(p,indices,c,name) {
      const geo=new T.BufferGeometry().setFromPoints(p.map(v=>world(...v)));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return add(geo,c,name);
    }
    function face(p) { surface(p,[0,1,2,0,2,3],blue,'channel'); }
    function round(d,z,Z,c,name) {
      const p=[],indices=[];
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24, k=i*2,j=(k+2)%96;
        for(const h of [z,Z])p.push([x+d/2*Math.cos(a),s+d/2*Math.sin(a),h]);
        indices.push(k,j,k+1,k+1,j,j+1);
        if(i>0&&i<47)indices.push(1,k+1,j+1);
      }
      surface(p,indices,c,name);
    }
    // Nominal D318 wet lines. Local fold and level 175 mm end per D324.
    const a=[-2120,1351.454,2205.998], b=[-2120,1501.386,2201.5];
    const c=[-2135,1495,2201.5], d=[-2135,1345,2201.5];
    const e=[-2310,1345,2201.5], f=[-2310,1495,2201.5];
    const g=[500,1353.025,2258.374], h=[500,1502.958,2253.876];
    face([a,b,c,d]);face([d,c,f,e]);face([a,g,h,b]);
    for(const [i,j] of [[a,d],[d,e],[e,f],[f,c],[c,b],[b,h]]) {
      face([i,j,[j[0],j[1],2331.5],[i[0],i[1],2331.5]]);
    }
    round(106,2201.5,2297.5,blue,'cover');
    round(53,2093.5,2201.5,steel,'neck');
    round(53,93.5,2093.5,blue,'pipe');
    round(64,2093.5,2136.5,inspect?0xc85518:steel,'socket');
    if(inspect){
      // Solid boxes represent spaces to keep free, not manufactured clip profiles.
      for(const z of [593.5,1593.5]) {
        const m=add(new T.BoxGeometry(.135,.035,.124),steel,'clip');
        m.position.copy(world(x+22.5,s,z));
      }
    }
    return parts;
  }
  return {create,omit,point};
})();

(() => {
  const root=document.getElementById('trappe');
  if(!root || !window.GarageThree || !window.GarageNavigation ||
      typeof garageSurroundings==='undefined'||typeof garageSharedModel==='undefined')return;
  const T=window.GarageThree, get=q=>root.querySelector(q);
  const panel=get('.drain-interactive'), canvas=get('canvas'), stage=get('.drain-stage');
  const world=(...p)=>GarageOutlet.point(T,...p);
  const dot=(text,...p)=>[text,world(...p)];
  const views={
    place: {target:[-2030,1400,1750],dir:[-14,16,16],size:[20,16.75],
      title:'Fra vejen mod huset',note:'Find hovedtrappen til venstre for garagen. Ved dens højre kant skal regnen fra garagens lave tag kunne løbe ned. Vælg Trappen for at se røret med garagevæggen skjult.',
      pins:[dot('Hovedtrappe',-3120,1580,-70),dot('T · Nyt afløb',-2222.5,1420,2202),dot('Port',580,7580,1150)]},
    step: {target:[-2310,1100,1220],dir:[-2,3,14],size:[4.75,3.8],
      title:'Fra vejen mod hoveddøren',note:'Garagen er skjult på nær det blå afløb. Husets hvide tagrende bliver siddende. Garagens rør slutter i modellen lidt over trinnet. Tilslutningen nederst mangler.',
      pins:[dot('Husets stolpe',-2355,1200,930),dot('T · Nyt rør',-2222.5,1420,1330),dot('Trin',-3150,1620,-70)]},
    fit: {target:[-2340,1420,1140],dir:[-1,2,13],size:[2.2,2.95],
      title:'Nyt rør ved trappens højre kant',note:'Se fra vejen. Skift mellem trinnene. Det orange stykke er rørets brede ende, som skal op om studsen under afløbet. De grønne felter viser pladsen til bøjler.',
      pins:[]},
    stop: {target:[-1120,1420,2200],dir:[0,10,4],size:[3.65,1.9],
      title:'Garagens rende set oppefra',note:'Huset ligger uden for billedet, foroven. Regnen skal fra højre mod venstre til trappen. Det røde mærke viser en tænkt prop i renden. Et ekstra hul til venstre for proppen vil heller ikke få vand. Under den modsatte ende ligger garagegulvet.',
      pins:[dot('T · Afløb',-2222.5,1420,2300),dot('Prop',-2120,1420,2332),dot('Over garagen',400,1420,2270)]},
    house: {target:[0,610,2520],dir:[-1,12,4],size:[2.9,2.05],
      title:'Hushjørnet til højre for bryggersdøren',note:'Se ned på husets hvide tagrende. Den grønne sugespids kan nå hen over kanten i modellen. Adgang med hele redskabet fra et sikkert ståsted mangler at blive prøvet.',
      pins:[dot('Sugespids',0,705,2880),dot('Husets rende',-730,705,2575),dot('Lavt garagetag',-180,960,2321)]}
  };
  function init() {
    let renderer;
    try{renderer=new T.WebGLRenderer({canvas,antialias:true});}catch{return;}
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,120),scene=new T.Scene();
    scene.background=new T.Color(0xe6eee9);
    scene.add(new T.HemisphereLight(0xfffcf6,0xc3cdc6,1.65));
    const sun=new T.DirectionalLight(0xfff4e3,2.1);
    sun.position.set(-5,9,6);scene.add(sun);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
    const base=[],outlet=GarageOutlet.create(T,scene,true);
    const decode=(b,t)=>new t(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);
    function load(rows,role){
      for(const [color,p,i] of rows){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(decode(p,Float32Array),3));
        g.setIndex(Array.from(decode(i,Uint32Array)));g.computeVertexNormals();
        const obj=new T.Mesh(g,new T.MeshStandardMaterial({color:'#'+color,side:T.DoubleSide,flatShading:true}));
        obj.name=role;scene.add(obj);base.push(obj);
      }
    }
    for(const [id,rows] of Object.entries(garageSharedModel.objects)){
      const role=garageSharedModel.bindings[id].role;
      if(['front','left','right','back','low','door','glass','window','gate','roof','floor','passage'].includes(role))load(rows,role);
    }
    for(const rows of Object.values(garageSurroundings.house))load(rows,'house');
    function marker(d,p,c){
      const m=new T.Mesh(new T.BoxGeometry(...d),new T.MeshStandardMaterial({color:c}));
      m.position.copy(world(...p));scene.add(m);return m;
    }
    const plug=marker([.023,.15,.152],[-2120,1426.5,2266],0xb82e13);
    const tool=marker([.05,.30,.05],[0,705,2730.1],0x058168);
    const label=get('.drain-labels');
    let active='place', step='on', close=false, pins=[];
    const ui=GarageNavigation.create({T,camera,canvas,onChange:draw,onMove:()=>{get('.drain-location').textContent='Fri vinkel · '+({place:'Hus og garage',step:'Hovedtrappe',fit:'T ved trappen',stop:'Garagens rende',house:'Hushjørnet'})[active];},onReset:()=>select('place')});
    function draw(){
      renderer.render(scene,camera);
      const used=[];
      for(const [element,p,i] of pins){
        const v=p.clone().project(camera),w=stage.clientWidth,h=stage.clientHeight;
        const x=(1+v.x)*w/2,y=(1-v.y)*h/2;
        element.hidden=x<0||x>w||y<0||y>h;
        if(element.hidden)continue;
        const text=element.lastChild;
        const right=active==='house'||(close&&step==='left') ? i!==1 : i===1;
        const dx=right ? 34 : -text.offsetWidth-30;
        const left=Math.max(4,Math.min(x+dx,w-text.offsetWidth-5));
        const above=active==='house' ? i!==2 : i===1;
        const top=[above?-66:36,36,-55,70,-90,0].map(t=>Math.max(4,Math.min(y+t,h-31)))
          .find(t=>used.every(r=>t+27<r.t||t>r.t+27||left>r.r||left+text.offsetWidth<r.l)) ?? 4;
        used.push({l:left,r:left+text.offsetWidth,t:top});
        element.style.left=x+'px';element.style.top=y+'px';
        text.style.left=left-x+'px';text.style.top=top-y+'px';
        const ux=left+text.offsetWidth/2-x, uy=top+12-y;
        element.firstChild.style.cssText='width:'+Math.hypot(ux,uy)+'px;transform:rotate('+Math.atan2(uy,ux)+'rad)';
      }
    }
    function resize(){
      const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      const [width,height]=close?[.93,.67]:views[active].size;
      const half=Math.max(height,width*h/w)/2;
      Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
      camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();
    }
    function select(name){
      active=name;if(name!=='fit')close=false;
      const view=views[name], fit=name==='fit', on=step==='on', dx=fit&&step==='left'?-300:0, dz=fit&&!on?-93.5:0;
      for(const m of base)m.visible=name==='place'||(m.name==='house'&&name!=='stop')||(name==='house'&&m.name==='low');
      for(const m of outlet){
        const kind=m.userData.source;
        const moving=['D325-pipe','D325-socket'].includes(kind);
        m.visible=name!=='house'&&(kind!=='D325-clip'||(fit&&on));
        if(moving){m.position.x=dx/1000;m.position.y=dz/1000;}
      }
      tool.visible=name==='house';plug.visible=name==='stop';
      get('.drain-steps').hidden=!fit;
      get('[data-joint-close]').setAttribute('aria-pressed',String(close));
      get('[data-joint-close]').textContent=close?'Vis hele røret':'Se samlingen tæt på';
      get('.drain-location').textContent=({
        place:'Fra vejen mod huset',step:'Hovedtrappen set fra vejen',
        fit:close?'T · Under garagens rende':'T · Fra vejen mod trappen',
        stop:'Ovenfra · trappen til venstre',house:'Ovenfra · ved hushjørnet'
      })[name];
      for(const b of root.querySelectorAll('[data-water-view]'))b.setAttribute('aria-pressed',String(name===b.dataset.waterView));
      for(const b of root.querySelectorAll('[data-water-step]'))b.setAttribute('aria-pressed',String(step===b.dataset.waterStep));
      get('.drain-direction').textContent=view.title;
      get('.drain-story').textContent=fit?({
        left:'Stå ved vejen og se mod hoveddøren. Fra trappens side kan det to meter lange rør komme ind over trinnet. Den brede orange ende, muffen, vender opad.',
        under:'Røret er flyttet 30 cm til højre. Der er nu ca. 5 cm fri luft op til afløbets korte rørstykke.',
        on:'Røret er løftet godt 9 cm. Den orange ende omslutter nu 38 mm af røret fra afløbet. De to grønne felter viser plads til rørbøjler. Væggen er skjult. Fastgørelse og tæthed skal undersøges.'})[step]:view.note;
      const marks=close ? [
        dot('Rørets muffe',-2222.5+dx,1420,2115+dz),
        dot('Fra afløbet',-2222.5,1420,2170),
        dot('Nyt rør',-2222.5+dx,1420,1820)
      ] : fit?[dot('Muffe',-2222.5+dx,1420,2115+dz),dot('Nyt rør',-2222.5+dx,1420,1220+dz),dot('Trin',-2680,1620,-70)]:view.pins;
      if(close)get('.drain-story').textContent+=' Den orange muffe er rørets brede ende. De to bøjler sidder længere nede.';
      label.replaceChildren();
      pins=marks.map(([text,p],i)=>{
        const el=document.createElement('span'),tag=document.createElement('b');
        if(name==='stop'&&i===1)el.className='drain-block';
        tag.textContent=text;el.append(document.createElement('i'),tag);label.append(el);
        return [el,p,i];
      });
      ui.controls.target.copy(world(...(close?[-2372.5,1420,2060]:view.target)));
      camera.position.set(...(close?[0,0,12]:view.dir)).add(ui.controls.target);
      camera.zoom=1;ui.controls.update();resize();
    }
    for(const b of root.querySelectorAll('[data-water-view]'))b.onclick=()=>{step=b.dataset.waterView==='fit'?'left':'on';close=false;select(b.dataset.waterView);};
    for(const b of root.querySelectorAll('[data-water-step]'))b.onclick=()=>{step=b.dataset.waterStep;select('fit');};
    get('[data-joint-close]').onclick=()=>{close=!close;select('fit');};
    get('[data-in]').onclick=()=>ui.zoom(1.2);get('[data-out]').onclick=()=>ui.zoom(1/1.2);
    panel.hidden=false;get('.drain-off').hidden=true;
    new ResizeObserver(resize).observe(stage);select('place');
  }
  if(!window.IntersectionObserver){init();return;}
  const io=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){io.disconnect();init();}
  },{rootMargin:'320px'});
  io.observe(root);
})();
