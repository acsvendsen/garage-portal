/* Shared port-side rafter, with installation views in the main scene. */
window.GaragePortJoint = {
  create(T, scene, data, originalJacks, inspect = true) {
    // Drawing coordinates in mm: X to the right, s towards the road, Z upwards.
    function world([x, s, z]) {
      return new T.Vector3((x - 580) / 1000, (z + 170) / 1000, (s - 3850) / 1000);
    }
    function makeMesh(positions, triangles, color, name) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setIndex(triangles);
      geometry.computeVertexNormals();
      const material = new T.MeshStandardMaterial({color, side: T.DoubleSide, flatShading: true, roughness: .8});
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    }
    const colors = {jack: 0x167765, hipFront: 0xb77838, hipSide: 0xefc797, opposingJack: 0xdcb98a};
    const timber = {};
    for (const [key, body] of Object.entries(data.timber)) {
      if (!inspect && key !== 'jack') continue;
      timber[key] = makeMesh(body.vertices.flatMap(p => world(p).toArray()), body.triangles.flat(), colors[key], key);
    }

    const replaced = new Set(data.timber.jack.baseTriangles);
    const original = originalJacks.geometry.index.array;
    originalJacks.geometry.setIndex(Array.from(original).filter((_, i) => !replaced.has(Math.floor(i / 3))));
    if (!inspect) {
      timber.jack.visible = true;
      return timber.jack;
    }

    // Nominal shaft envelope and back face of the head. No assumed thread or head length.
    function makeScrew({head, tip}, index) {
      const start = world(head), end = world(tip);
      const axis = end.clone().sub(start).normalize();
      const u = new T.Vector3(1, 0, 0);
      const v = axis.clone().cross(u).normalize();
      const positions = [], faces = [], segments = 16;
      for (const [center, diameter] of [[start, data.headDiameterMm], [start, data.shaftDiameterMm], [end, data.shaftDiameterMm]]) {
        for (let n = 0; n < segments; n++) {
          const angle = n * 2 * Math.PI / segments, radius = diameter / 2000;
          positions.push(...center.clone().addScaledVector(u, radius * Math.cos(angle))
            .addScaledVector(v, radius * Math.sin(angle)).toArray());
        }
      }
      for (let n = 0; n < segments; n++) {
        const next = (n + 1) % segments;
        faces.push(segments+n, segments+next, 2*segments+n, segments+next, 2*segments+next, 2*segments+n);
      }
      for (let i = 1; i < segments - 1; i++) {
        faces.push(0, i+1, i, 2*segments, 2*segments+i, 2*segments+i+1);
      }
      const mesh = makeMesh(positions, faces, 0x075788, 'RAPID FT CL ' + (index + 1));
      mesh.material.emissive.set(0x062b45);
      return mesh;
    }
    const screws = data.screws.map(makeScrew);
    function show(mode, assembled) {
      const detail = mode === 'jointFasteners';
      for (const [key, mesh] of Object.entries(timber)) {
        const translucent = detail && !assembled;
        mesh.visible = (!detail && originalJacks.visible && key === 'jack') || (detail && (assembled || key === 'jack' || key === 'hipFront'));
        mesh.material.transparent = translucent || (!detail && originalJacks.material.transparent);
        mesh.material.opacity = translucent ? .20 : detail ? 1 : originalJacks.material.opacity;
        mesh.material.depthWrite = !mesh.material.transparent;
      }
      for (const screw of screws) screw.visible = detail;
    }
    return {show, center: world(data.jointCentre), jack: timber.jack,
      get state() {return {timber: Object.keys(timber).filter(k => timber[k].visible),
        screws: screws.filter(m => m.visible).length, originalJackReplaced: true};}};
  }
};
