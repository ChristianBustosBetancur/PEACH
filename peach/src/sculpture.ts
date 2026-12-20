import * as T from "three";
import { byId, REDUCED_MOTION } from "./dom";

export function mountSculpture() {
  const host = byId("sculpture");
  const controls = byId("sculptureControls");
  try {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    buildScene(renderer, host);
    controls.hidden = false;
    host.classList.add("is-live");
    renderer.domElement.addEventListener("webglcontextlost", () => {
      renderer.domElement.hidden = true;
      host.classList.remove("is-live");
      controls.hidden = true;
    }, { once: true });
  } catch {
    // The CSS preview is a render of this same sculpture.
  }
}

function buildScene(renderer: T.WebGLRenderer, host: HTMLElement) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.27;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, .1, 60);
  camera.position.set(6.1, 4.8, 8.8);
  camera.lookAt(0, .02, 0);
  const art = new T.Group();
  art.rotation.set(-.07, -.34, -.11);
  scene.add(art);

  const room = new T.Scene();
  room.background = new T.Color('#616070');
  function panel(color: string, w: number, h: number, x: number, y: number, z: number, power: number) {
    const light = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(power), side:T.DoubleSide
    }));
    light.position.set(x, y, z);
    light.lookAt(0,0,0);
    room.add(light);
  }
  panel('#fff0d8', 5, 2, 2, 4, 1, 5.2);
  panel('#c8feff', 2, 5, -4, 2, 1, 3.7);
  panel('#ff7239', 1.1, 3.3, 2, -1.5, -3, 3);
  panel('#11152b', 5, 3, 0, -4, -1, 1);
  panel('#f5e8ff', 1.6, 5, 5, 1, 1, 4.5);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, .04).texture;
  scene.environmentIntensity = 1.07;
  pmrem.dispose();

  const key = new T.DirectionalLight('#fff0e2', 3.1);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -4;
  key.shadow.camera.right = key.shadow.camera.top = 4;
  key.shadow.camera.near = .1;
  key.shadow.camera.far = 16;
  key.shadow.normalBias = .035;
  scene.add(key, new T.HemisphereLight('#dfe1f9', '#2d103a', .68));

  const floor = new T.Mesh(new T.PlaneGeometry(17, 17), new T.ShadowMaterial({opacity:.23}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.0;
  floor.receiveShadow = true;
  scene.add(floor);

  const grain = textile();
  const ceramic = new T.MeshPhysicalMaterial({color:'#30aaa6',roughness:.32,metalness:.03,clearcoat:.2});
  const fabric = new T.MeshPhysicalMaterial({color:'#e55032',roughness:.93,sheen:.72,sheenRoughness:.85,
    sheenColor:'#e0a173',map:grain,bumpMap:grain,bumpScale:.082});
  const chrome = new T.MeshPhysicalMaterial({color:'#e2e4ff',metalness:1,roughness:.22,
    anisotropy:.75,anisotropyRotation:.65,envMapIntensity:1.23});
  const dark = new T.MeshStandardMaterial({color:'#292343',roughness:.36,metalness:.25});
  const lacquer = new T.MeshPhysicalMaterial({color:'#d9ed33',roughness:.19,clearcoat:1,clearcoatRoughness:.13});

  // A clay block with an asymmetric aperture.
  const blockShape = new T.Shape();
  blockShape.moveTo(-1.48, -.97);
  blockShape.lineTo(.98,-.97);
  blockShape.lineTo(1.42,-.51);
  blockShape.lineTo(1.42,.91);
  blockShape.lineTo(.24,1.18);
  blockShape.lineTo(-1.53,.89);
  blockShape.closePath();
  const hole = new T.Path();
  hole.moveTo(-.86,-.17);
  hole.bezierCurveTo(-.64,.45,.10,.66,.62,.29);
  hole.bezierCurveTo(.86,.13,.74,-.09,.53,-.22);
  hole.bezierCurveTo(.05,-.54,-.32,-.46,-.86,-.17);
  hole.closePath();
  blockShape.holes.push(hole);
  const block = new T.Group();
  const tile = mesh(extrude(blockShape,.52,.095),ceramic);
  block.add(tile);
  const washer = mesh(new T.TorusGeometry(.29,.086,16,48),dark);
  washer.position.set(.85,.63,.63);
  washer.scale.set(1.05,.9,.9);
  block.add(washer);
  const pin = mesh(new T.SphereGeometry(.22,32,24),lacquer);
  pin.position.set(.85,.63,.71);
  pin.scale.z=.65;
  block.add(pin);
  block.rotation.set(-.28,.34,-.22);
  block.position.set(-.62,-.67,.51);

  // An irregular upholstered bend with a contrasting exposed edge.
  const fabricShape = new T.Shape();
  fabricShape.moveTo(-1.25,-.34);
  fabricShape.bezierCurveTo(-1.65,.11,-1.5,.75,-.95,1.06);
  fabricShape.bezierCurveTo(-.46,1.3,-.11,.88,.25,.8);
  fabricShape.bezierCurveTo(.72,.76,.97,1.32,1.45,1.18);
  fabricShape.bezierCurveTo(1.98,1.03,1.75,.41,1.27,.02);
  fabricShape.bezierCurveTo(.91,-.27,.46,-.42,.31,-.78);
  fabricShape.bezierCurveTo(.13,-1.16,-.48,-1.2,-.72,-.86);
  fabricShape.bezierCurveTo(-.88,-.63,-.94,-.58,-1.25,-.34);
  const aperture = new T.Path();
  aperture.moveTo(-.73,.17);
  aperture.bezierCurveTo(-.60,.54,-.19,.24,.2,.29);
  aperture.bezierCurveTo(.38,.3,.6,.36,.64,.24);
  aperture.bezierCurveTo(.67,.09,.40,.02,.12,-.2);
  aperture.bezierCurveTo(-.34,-.56,-.86,-.2,-.73,.17);
  fabricShape.holes.push(aperture);
  const bend = mesh(extrude(fabricShape,.38,.15),fabric);
  bend.rotation.set(.12,-.18,.36);
  bend.position.set(-.13,.96,.12);

  // A tubular joining piece threads between the two openings.
  const spine = new T.CatmullRomCurve3([
    [-1.47,-.87,-.13],[-.95,-1.13,.89],[-.54,-.42,1.41],
    [-.09,.72,.89],[.54,.97,.51],[1.17,1.18,.1],
    [1.69,1.21,-.42],[1.74,.51,-.81],[1.09,-.11,-.48],
    [.74,-.88,.25],[1.15,-1.2,.92],[1.72,-.76,1.15]
  ].map(vector => new T.Vector3(...vector)));
  const join = new T.Group();
  join.add(mesh(new T.TubeGeometry(spine,100,.153,16,false),chrome));
  for(const t of [0,.53,1]) {
    const bearing=mesh(new T.SphereGeometry(t===.53?.235:.176,40,28),chrome);
    bearing.position.copy(spine.getPoint(t));
    join.add(bearing);
  }
  const ball = mesh(new T.SphereGeometry(.53,48,36),lacquer);
  ball.position.set(1.4,-1.12,.52);
  art.add(block,bend,join,ball);

  const pieces=[block,bend,join,ball].map((item,i)=>({
    item, rest:item.position.clone(), delta:new T.Vector3(...[[-.54,-.36,.41],[.12,.53,-.42],[.44,.22,.1],[.72,-.23,.26]][i])
  }));
  let spin=-.34,pitch=-.07,unfold=0,expanded=false,frame=0;
  let drag: { id: number; x: number; y: number } | null = null;

  function sizing() {
    const w=host.clientWidth,h=host.clientHeight;
    if (!w||!h) return;
    const aspect=w/h;
    const half=Math.max(2.72,2.35/aspect);
    camera.left=-half*aspect; camera.right=half*aspect;
    camera.top=half; camera.bottom=-half;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    invalidate();
  }

  function draw() {
    frame=0;
    if (!host.clientWidth) return;
    const k=REDUCED_MOTION.matches?1:.16;
    art.rotation.y+=(spin-art.rotation.y)*k;
    art.rotation.x+=(pitch-art.rotation.x)*k;
    unfold+=(Number(expanded)-unfold)*k;
    pieces.forEach(({item,rest,delta})=>item.position.copy(rest).addScaledVector(delta,unfold));
    renderer.render(scene,camera);
    if (Math.abs(spin-art.rotation.y)+Math.abs(pitch-art.rotation.x)+Math.abs(Number(expanded)-unfold)>.002) invalidate();
  }

  function invalidate() {
    if(!frame) frame=requestAnimationFrame(draw);
  }

  const observer=new ResizeObserver(sizing);
  observer.observe(host);
  byId("rotate").addEventListener('click',()=>{spin+=Math.PI/3; invalidate();});
  byId("explode").addEventListener('click',event=>{
    expanded=!expanded;
    byId("explode").setAttribute('aria-pressed',String(expanded));
    byId("explode").innerHTML=expanded?'Reunir piezas <span aria-hidden="true">↙</span>':'Separar piezas <span aria-hidden="true">↗</span>';
    invalidate();
  });
  host.addEventListener('pointerdown',event=>{
    if (event.button!==0||drag) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    host.setPointerCapture(event.pointerId);
  });
  host.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    spin+=(event.clientX-drag.x)*.011;
    pitch=Math.max(-.85,Math.min(.8,pitch+(event.clientY-drag.y)*.009));
    drag.x=event.clientX;
    drag.y=event.clientY;
    invalidate();
  });
  host.addEventListener('lostpointercapture',()=>{drag=null;});
  sizing();

}

function mesh(geom: T.BufferGeometry, material: T.Material) {
  const obj=new T.Mesh(geom,material);
  obj.castShadow=true;
  obj.receiveShadow=true;
  return obj;
}

function extrude(shape: T.Shape, depth: number, bevel: number) {
  const geom=new T.ExtrudeGeometry(shape,{depth,curveSegments:24,bevelEnabled:true,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:12});
  geom.computeVertexNormals();
  return geom;
}

function textile() {
  const size=256;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if (!ctx) throw new Error("No se pudo crear la textura de la escultura");
  const noise=ctx.createImageData(size,size);
  let seed=48;
  function random() {
    seed=(1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const seam=Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2);
      const shade=127+random()*100+seam*25;
      const pixel=(y*size+x)*4;
      noise.data.set([shade,shade,shade,255],pixel);
    }
  }
  ctx.putImageData(noise,0,0);
  const texture=new T.CanvasTexture(canvas);
  texture.anisotropy=4;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(.7,.7);
  return texture;
}
