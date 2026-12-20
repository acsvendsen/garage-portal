/* Shared camera interaction for both Garage views. No model or product data. */
window.GarageNavigation = Object.freeze({
  create({T, camera, canvas, onChange, onMove = () => {}, onReset}) {
    const controls = new T.OrbitControls(camera, canvas);
    Object.assign(controls, {
      minPolarAngle: .0001, maxPolarAngle: Math.PI / 2,
      minZoom: .65, maxZoom: 4, rotateSpeed: .65,
      enablePan: true, enableZoom: false
    });
    Object.defineProperty(canvas,'garageCameraState',{get:()=>({camera:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,enabled:controls.enabled})});
    controls.addEventListener('change', onChange);
    controls.addEventListener('start', onMove);
    canvas.addEventListener('focus', () => {if(controls.enabled)controls.enableZoom=true;});
    canvas.addEventListener('blur', () => controls.enableZoom=false);
    canvas.addEventListener('pointerdown', () => {
      if(!controls.enabled)return;
      canvas.focus({preventScroll:true});
      controls.enableZoom=true;
    }, true);
    function zoom(factor) {
      if(!controls.enabled)return;
      camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*factor));
      camera.updateProjectionMatrix();onChange();
    }
    canvas.addEventListener('keydown', event => {
      if(!controls.enabled)return;
      const key=event.key;
      if(key==='Home')onReset();
      else if(['+','=','-'].includes(key))zoom(key==='-'?1/1.2:1.2);
      else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){
        onMove();
        const x=Number(key==='ArrowRight')-Number(key==='ArrowLeft');
        const y=Number(key==='ArrowUp')-Number(key==='ArrowDown');
        if(event.shiftKey){
          const step=new T.Vector3(x,y,0).applyQuaternion(camera.quaternion).multiplyScalar(.35);
          camera.position.add(step);controls.target.add(step);
        }else{
          const orbit=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
          orbit.theta+=x*Math.PI/12;
          orbit.phi=Math.min(Math.PI/2,Math.max(.001,orbit.phi-y*.14));
          camera.position.setFromSpherical(orbit).add(controls.target);
        }
        controls.update();
      }else return;
      event.preventDefault();
    });
    return {controls,zoom,disable(){controls.enabled=false;controls.enableZoom=false;canvas.tabIndex=-1;}};
  }
});
