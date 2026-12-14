import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createAsteroid } from './asteroid';

const asset = (file: string) => `${import.meta.env.BASE_URL}telescope/${file}`;
const activities = ['Beside the rose', 'Watering the rose', 'Watching the sunset'];

function paintedSky() {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 600;
  const g = canvas.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 840, 620);
  sky.addColorStop(0, '#13192a');
  sky.addColorStop(.51, '#101a2c');
  sky.addColorStop(1, '#091323');
  g.fillStyle = sky;
  g.fillRect(0, 0, 900, 600);
  const cloud = g.createRadialGradient(0, 0, 0, 0, 0, 460);
  cloud.addColorStop(0, '#5d6a8866');
  cloud.addColorStop(1, '#48557800');
  g.save();
  g.translate(430, 236);
  g.rotate(-.43);
  g.scale(1.34, .29);
  g.fillStyle = cloud;
  g.fillRect(-550, -550, 1100, 1100);
  g.restore();
  const dusk = g.createRadialGradient(207, 467, 0, 207, 467, 350);
  dusk.addColorStop(0, '#ffdc9e');
  dusk.addColorStop(.07, '#edb76c');
  dusk.addColorStop(.2, '#c28955a8');
  dusk.addColorStop(.48, '#a265395a');
  dusk.addColorStop(1, '#724a3800');
  g.fillStyle = dusk;
  g.fillRect(0, 0, 900, 600);
  let seed = 612;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 288; i++) {
    const x = random() * 900;
    const y = random() * 600;
    const r = .16 + random() * .64;
    g.globalAlpha = .14 + random() * .47;
    g.fillStyle = i % 3 ? '#f0d7b6' : '#9aafdc';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shadowStamp() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 48;
  const g = canvas.getContext('2d')!;
  const gradient = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gradient.addColorStop(0, '#261824c8');
  gradient.addColorStop(.54, '#33202672');
  gradient.addColorStop(1, '#33202600');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 48, 48);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function vaporTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const plume = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  plume.addColorStop(0, '#c7ccd4b0');
  plume.addColorStop(.39, '#c7ccd455');
  plume.addColorStop(1, '#c7ccd400');
  ctx.fillStyle = plume;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function standard(color: THREE.ColorRepresentation, roughness: number, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function lathe(profile: [number, number][], material: THREE.Material, segments = 36) {
  return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), material);
}

function curveTube(points: [number, number, number][], thickness: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 15, thickness, 7, false), material);
}

function roseModel() {
  const rose = new THREE.Group();
  const stem = standard('#596b43', .84);
  const foliage = standard('#708150', .78);
  rose.add(curveTube([[0, 0, 0],[-.015,.15,.003],[.024,.29,-.008],[.005,.44,0]], .010, stem));
  const leaf = new THREE.Shape();
  leaf.moveTo(0,0);
  leaf.bezierCurveTo(.039,.071,.110,.085,.174,.064);
  leaf.bezierCurveTo(.132,.009,.052,-.030,0,0);
  const leafGeometry = new THREE.ShapeGeometry(leaf,10);
  leafGeometry.computeVertexNormals();
  foliage.side = THREE.DoubleSide;
  for (const [y, angle, scale] of [[.13,.77,.84],[.219,-.55,.88],[.285,.65,.61]]) {
    const joint = new THREE.Group();
    joint.position.y = y;
    joint.rotation.y = angle * 2.7;
    const blade = new THREE.Mesh(leafGeometry,foliage);
    blade.rotation.z = angle*.30;
    blade.scale.setScalar(scale);
    joint.add(blade, curveTube([[0,0,0],[.045,.027,.002],[.087,.041,.002]],.0022,stem));
    rose.add(joint);
  }
  const colors = [standard('#a82232',.69),standard('#961d2d',.75),standard('#cf483d',.63)];
  for (const material of colors) material.side=THREE.DoubleSide;
  const bloom = new THREE.Group();
  bloom.position.set(.007,.448,0);
  bloom.rotation.x=.22;
  const tiers = [{count:5,radius:.042,height:.114,width:.024},
    {count:7,radius:.082,height:.102,width:.047},
    {count:8,radius:.112,height:.081,width:.060}];
  for (const [layer,tier] of tiers.entries()) {
    for(let i=0;i<tier.count;i++) {
      const petal=new THREE.PlaneGeometry(2,1,8,7);
      const positions=petal.attributes.position;
      for(let j=0;j<positions.count;j++) {
        const u=positions.getX(j);
        const t=positions.getY(j)+.5;
        const shoulder=Math.sin(Math.PI * (.10+t*.81))**.61;
        const rim=Math.pow(t,6);
        positions.setXYZ(j,
          u*tier.width*shoulder + .007*t*t,
          tier.height*t - (.029 + layer*.005)*rim + .010*(1-u*u)*t,
          .008 + tier.radius*Math.pow(t,.91)-.018*u*u*t+.009*rim*Math.cos(u*2.7+i)
        );
      }
      petal.computeVertexNormals();
      const mesh=new THREE.Mesh(petal,colors[(i+layer)%colors.length]);
      mesh.rotation.y=(i+layer*.38)*Math.PI*2/tier.count;
      mesh.position.y=-layer*.009;
      bloom.add(mesh);
    }
  }
  rose.add(bloom);
  return { rose, bloom };
}

function bellModel() {
  const bell = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({color:'#c6ddd9',roughness:.19,metalness:.16,opacity:.17,transparent:true,side:THREE.DoubleSide,depthWrite:false,clearcoat:.6});
  const vessel = lathe([[.206,.024],[.207,.065],[.203,.250],[.200,.385],[.185,.451],[.146,.494],[.092,.524],[.032,.543],[0,.545]], glass);
  vessel.renderOrder = 5;
  const brass=standard('#aa946b',.48,.46);
  const base=lathe([[.185,.003],[.216,.008],[.216,.026],[.202,.037],[.188,.042]],brass);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.031,18,14),brass);
  knob.scale.set(1,.73,1);
  knob.position.y=.555;
  const engraved= new THREE.MeshBasicMaterial({color:'#d7daca', transparent:true,opacity:.58,depthWrite:false});
  const highlight=curveTube([[.137,.109,.147],[.139,.295,.144],[.128,.411,.129],[.098,.478,.104]],.0036,engraved);
  highlight.renderOrder=6;
  bell.add(base,vessel,knob,highlight);
  return bell;
}

function wateringCan() {
  const can = new THREE.Group();
  const bronze = standard('#756c5b',.52,.46);
  const rim = standard('#a99a78',.47,.52);
  can.add(lathe([[0,0],[.109,0],[.113,.009],[.109,.047],[.092,.148],[.072,.166],[.065,.169],[.064,.155],[.065,.143]],bronze,36));
  can.add(curveTube([[-.077,.113,0],[-.158,.148,-.007],[-.185,.094,-.004],[-.113,.039,0]],.012,rim));
  can.add(curveTube([[-.063,.154,0],[-.061,.220,0],[.016,.246,0],[.067,.204,0],[.065,.156,0]],.011,rim));
  can.add(curveTube([[.095,.055,0],[.181,.097,0],[.245,.151,0],[.268,.176,0]],.015,bronze));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.026,.017,.032,20),rim);
  head.position.set(.277,.181,0);
  head.rotation.z=-1.05;
  can.add(head);
  const spout = new THREE.Object3D();
  spout.position.set(.284,.188,0);
  can.add(spout);
  return {can, spout};
}

function eyelidMaterial(eye: THREE.Mesh, blink: { value: number }) {
  if (Array.isArray(eye.material)) return;
  eye.geometry.computeBoundingBox();
  const bounds = eye.geometry.boundingBox;
  if (!bounds) return;
  const min = new THREE.Vector2(bounds.min.x, bounds.min.y);
  const inverse = new THREE.Vector2(1 / Math.max(.001, bounds.max.x - min.x), 1 / Math.max(.001, bounds.max.y - min.y));
  // The lid follows the same skinned corneal surface and receives the same shot lighting.
  const source = eye.material;
  const material = eye.material = source.clone();
  material.onBeforeCompile = shader => {
    shader.uniforms.uLid = blink;
    shader.uniforms.uEyeMin = { value: min };
    shader.uniforms.uEyeInverse = { value: inverse };
    shader.uniforms.uLidColor = { value: new THREE.Color('#d6a17b') };
    shader.uniforms.uLashColor = { value: new THREE.Color('#684533') };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uEyeMin, uEyeInverse;\nvarying vec2 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = (position.xy - uEyeMin) * uEyeInverse;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLid;\nuniform vec3 uLidColor, uLashColor;\nvarying vec2 vEye;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lidEdge = mix(1.16, -.09, uLid) + .13 * pow(2.0 * vEye.x - 1.0, 2.0);
        float lid = smoothstep(lidEdge, lidEdge + .052, vEye.y);
        float lash = lid * (1.0 - smoothstep(lidEdge + .055, lidEdge + .126, vEye.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uLidColor, uLashColor, lash), lid);
      `);
  };
  material.customProgramCacheKey = () => 'telescope eyelid';
  return source;
}

function disposeTree(scene: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse(object => {
    if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) geometries.add(object.geometry);
    if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    material.dispose();
  }
  for(const geometry of geometries) geometry.dispose();
  for(const texture of textures) texture.dispose();
}

export function createTelescopeWorld() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,.05,95);
  const sky=paintedSky();
  scene.background=sky;
  const modelRoot=new THREE.Group();
  modelRoot.position.set(.13,.009,.13);
  modelRoot.rotation.y=-1.06;
  scene.add(modelRoot);
  const key=new THREE.DirectionalLight('#ffdda9',3.05);
  key.position.set(-5.4,1.25,4.0);
  const fill=new THREE.HemisphereLight('#bbcce7','#70513d',1.22);
  const rim=new THREE.DirectionalLight('#a5bbf0',1.18);
  rim.position.set(3.2,3.8,-3.6);
  const rock=createAsteroid();
  rock.scale.set(.93,.88,.94);
  scene.add(key,fill,rim,rock);
  let disposed=false;

  const vapor = vaporTexture();
  const streams = [[-1.25,-.60,.31],[.46,-.82,1.39],[1.54,-1.45,.38]].map(([x,y,z], group) =>
    Array.from({length: 4}, (_, index) => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({
        map: vapor, transparent: true, depthWrite: false, opacity: 0,
        color: group === 0 ? '#d5bdab' : '#9da5bc',
      }));
      puff.renderOrder = 2;
      scene.add(puff);
      return { puff, x, y, z, phase: index / 4 + group * .11 };
    })
  ).flat();

  const glass=bellModel();
  const {rose,bloom}=roseModel();
  rose.position.set(.13,.027,.88);
  rose.scale.setScalar(1.24);
  const glassAtRest=new THREE.Vector3(.34,0,-.52);
  const canAtRest=new THREE.Vector3(.67,0,-.72);
  scene.updateMatrixWorld(true);
  const groundRay = new THREE.Raycaster();
  const down = new THREE.Vector3(0,-1,0);
  const localUp = new THREE.Vector3(0,1,0);
  const slope = new THREE.Vector3();
  const rockNormalMatrix = new THREE.Matrix3().getNormalMatrix(rock.matrixWorld);
  const toActor = modelRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const glassTilt = new THREE.Quaternion();
  const canTilt = new THREE.Quaternion();
  function settleOnRock(point: THREE.Vector3, tilt?: THREE.Quaternion) {
    groundRay.set(modelRoot.localToWorld(point.clone().setY(2)),down);
    const contact=groundRay.intersectObject(rock,false)[0];
    if (!contact) return;
    point.y=modelRoot.worldToLocal(contact.point).y+.006;
    if (tilt && contact.normal) {
      slope.copy(contact.normal).applyNormalMatrix(rockNormalMatrix).applyQuaternion(toActor)
        .lerp(localUp,.51).normalize();
      tilt.setFromUnitVectors(localUp,slope);
    }
  }
  settleOnRock(rose.position);
  settleOnRock(glassAtRest,glassTilt);
  settleOnRock(canAtRest,canTilt);
  glass.position.copy(glassAtRest);
  glass.scale.setScalar(1.03);
  modelRoot.add(rose,glass);
  const {can,spout}=wateringCan();
  can.position.copy(canAtRest);
  can.scale.setScalar(1.14);
  modelRoot.add(can);
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowStamp(), transparent:true, opacity:.6, depthWrite:false,toneMapped:false});
  const shadowGeo=new THREE.PlaneGeometry(1,1);
  shadowGeo.rotateX(-Math.PI/2);
  for (const [x,z,width,depth] of [[rose.position.x,rose.position.z,.48,.34],[-.02,.16,.96,.72]]) {
    const patch=new THREE.Mesh(shadowGeo,shadowMat);
    patch.position.set(x,.023,z);
    settleOnRock(patch.position);
    patch.material.polygonOffset=true;
    patch.material.polygonOffsetFactor=-1;
    patch.scale.set(width,1,depth);
    modelRoot.add(patch);
  }
  const dropsGeo=new THREE.BufferGeometry();
  const stream=new THREE.BufferAttribute(new Float32Array(14*3),3);
  stream.setUsage(THREE.DynamicDrawUsage);
  dropsGeo.setAttribute('position',stream);
  const drops=new THREE.Points(dropsGeo,new THREE.PointsMaterial({color:'#b8d5d9',size:.018,transparent:true,opacity:.80,depthWrite:false}));
  drops.frustumCulled=false;
  drops.visible=false;
  scene.add(drops);

  let mixer:THREE.AnimationMixer|undefined;
  let rig:THREE.Object3D|undefined;
  let canAnchor:THREE.Object3D|undefined;
  let bellAnchor:THREE.Object3D|undefined;
  let actions:THREE.AnimationAction[]=[];
  let actionIndex=2;
  let nextTime=6.2;
  let activeAction: THREE.AnimationAction | undefined;
  let head: THREE.Object3D | undefined;
  let chest: THREE.Object3D | undefined;
  let scarf: THREE.Object3D[] = [];
  const animatedRotations = new Map<THREE.Object3D, THREE.Quaternion>();
  const wind = new THREE.Vector3();
  const boneDirection = new THREE.Vector3();
  const windRotation = new THREE.Quaternion();
  const noRotation = new THREE.Quaternion();
  const parentRotation = new THREE.Quaternion();
  const actorRotation = new THREE.Quaternion();
  const blink={value:0};
  let elapsed=0;
  let acquisition=0;
  let activePrev=false;
  let previousTime=0;
  const spoutPos=new THREE.Vector3();
  const rosePos=new THREE.Vector3();
  const local=new THREE.Vector3();
  const rotation=new THREE.Quaternion();
  const rootQuaternion=new THREE.Quaternion();
  const yRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(asset('prince.glb')).then(gltf=>{
    if(disposed) { disposeTree(gltf.scene);return; }
    rig=gltf.scene;
    rig.traverse(object=>{if(object instanceof THREE.SkinnedMesh) object.frustumCulled=false;});
    modelRoot.add(rig);
    const previousEyeMaterials = new Set<THREE.Material>();
    for (const eyeName of ['Left cornea and sclera', 'Right cornea and sclera']) {
      const eye = rig.getObjectByName(eyeName);
      if (eye instanceof THREE.Mesh) {
        const previous = eyelidMaterial(eye, blink);
        if (previous) previousEyeMaterials.add(previous);
      }
    }
    const usedMaterials = new Set<THREE.Material>();
    rig.traverse(object => {
      if (object instanceof THREE.Mesh) {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) usedMaterials.add(material);
      }
    });
    for (const material of previousEyeMaterials) if (!usedMaterials.has(material)) material.dispose();
    canAnchor=rig.getObjectByName('WaterCan');
    bellAnchor=rig.getObjectByName('GlassBell');
    mixer=new THREE.AnimationMixer(rig);
    actions=activities.flatMap(name=>{
      const clip=THREE.AnimationClip.findByName(gltf.animations,name);
      return clip ? [mixer!.clipAction(clip).setLoop(THREE.LoopOnce,1)] : [];
    });
    for(const action of actions) action.clampWhenFinished=true;
    head=rig.getObjectByName('Head');
    chest=rig.getObjectByName('Chest');
    scarf=['ScarfA','ScarfB','ScarfC','ScarfD','ScarfE'].flatMap(name => {
      const bone=rig!.getObjectByName(name);
      return bone ? [bone] : [];
    });
    for (const bone of [head,chest,...scarf]) if (bone) animatedRotations.set(bone,bone.quaternion.clone());
    pose(2, nextTime);
  }).catch(()=>{ /* The miniature and its rose remain visible after a failed character request. */ });

  function pose(index: number, time: number) {
    const action=actions[index];
    if(!mixer || !action) return;
    if(activeAction!==action) {
      activeAction?.stop();
      activeAction=action.reset().play();
    }
    for (const [bone,base] of animatedRotations) bone.quaternion.copy(base);
    action.time=time;
    mixer.update(0);
    for (const [bone,base] of animatedRotations) base.copy(bone.quaternion);
    actionIndex=index;
    nextTime=time;
  }

  function updateProps(watering: number) {
    if(!rig || !canAnchor || !bellAnchor) return;
    modelRoot.updateMatrixWorld(true);
    modelRoot.getWorldQuaternion(rootQuaternion).invert();
    can.position.copy(canAtRest).lerp(modelRoot.worldToLocal(canAnchor.getWorldPosition(local)),watering);
    bellAnchor.getWorldPosition(local);
    glass.position.copy(glassAtRest).lerp(modelRoot.worldToLocal(local),watering);
    canAnchor.getWorldQuaternion(rotation);
    can.quaternion.copy(canTilt).slerp(rotation.premultiply(rootQuaternion).multiply(yRotation),watering);
    glass.quaternion.copy(glassTilt).slerp(noRotation,watering);
    const pouring=actionIndex===1 && nextTime>10.9 && nextTime<14.2;
    drops.visible=pouring;
    if(!pouring) return;
    spout.getWorldPosition(spoutPos);
    rose.getWorldPosition(rosePos);
    for(let i=0;i<stream.count;i++) {
      const t=(elapsed*2.35+i/stream.count)%1;
      stream.setXYZ(i,THREE.MathUtils.lerp(spoutPos.x,rosePos.x,t)+Math.sin(Math.PI*t)*.045,
        THREE.MathUtils.lerp(spoutPos.y,rosePos.y,t*t),THREE.MathUtils.lerp(spoutPos.z,rosePos.z,t));
    }
    stream.needsUpdate=true;
  }

  function prepare(now:number,inside:boolean,reduced:boolean,width:number,height:number) {
    const dt=activePrev ? Math.min(.09,Math.max(0,(now-previousTime)/1000)) : 0;
    previousTime=now;activePrev=inside;
    if(inside) acquisition+=dt;
    if(inside && !reduced) elapsed+=dt;
    const blinkPhase=elapsed%23.9;
    blink.value=reduced?0:[4.8,11.7,18.3,18.75].reduce((amount,at)=>{
      const progress=blinkPhase-at;
      return Math.max(amount,THREE.MathUtils.smoothstep(progress,0,.085)*(1-THREE.MathUtils.smoothstep(progress,.108,.247)));
    },0);
    if(mixer && actions.length) {
      const fixture=import.meta.env.DEV ? (window as Window & {__telescope3dReview?: {activity:number; seconds:number}}).__telescope3dReview : undefined;
      const t=Math.max(0,elapsed-3)%111;
      const quiet=t<68 || t>=102;
      let waterWeight=0;
      if(fixture) {
        pose(fixture.activity, fixture.seconds);
        waterWeight=fixture.activity===1?1:0;
      } else if(t>=74 && t<100) {
        pose(1,t-74);
        waterWeight=THREE.MathUtils.smoothstep(t,74,75.6) * (1-THREE.MathUtils.smoothstep(t,98.4,100));
      } else if(t>=68 && t<74) {
        pose(2,t-50);
      } else if(t>=100 && t<102) {
        pose(2,(t-100)*3.1);
      } else {
        const idle=quiet ? 6.2 + (1 - Math.cos((t < 68 ? t : t - 102) * .18))*.83 : 6.2;
        pose(2,idle);
      }
      if(!fixture) {
        modelRoot.getWorldQuaternion(actorRotation);
        for (const [i,bone] of scarf.entries()) {
          if (!bone.parent) continue;
          bone.parent.getWorldQuaternion(parentRotation).invert();
          const sway=reduced?0:Math.sin(elapsed*1.23-i*.65)*.09;
          wind.set(.25 + sway, (i<2?.42:.43)+sway, -1).normalize()
            .applyQuaternion(actorRotation).applyQuaternion(parentRotation);
          boneDirection.set(0,1,0).applyQuaternion(bone.quaternion);
          windRotation.setFromUnitVectors(boneDirection,wind).slerp(noRotation,i===0?.37:.24);
          bone.quaternion.premultiply(windRotation);
        }
      }
      if(!reduced && !fixture) {
        if(chest) chest.rotateX(.009*Math.sin(elapsed*1.85));
        if(head) head.rotateY(.042*Math.sin(elapsed*.37));
      }
      if (head && !fixture && waterWeight===0) head.rotateX(.25 + (reduced?0:.021*Math.sin(elapsed*.51)));
      updateProps(waterWeight);
    }
    for (const {puff,x,y,z,phase} of streams) {
      const age=((reduced ? 2 : elapsed)*.19+phase)%1;
      puff.position.set(x-.12*age+.09*Math.sin(age*5.9),y+.08+age*.75,z+.12*age);
      puff.scale.set(.12+age*.34,.19+age*.42,1);
      puff.material.rotation=age*.8-phase;
      puff.material.opacity=.18*Math.sin(age*Math.PI)**1.6;
    }
    const focus=reduced?1:THREE.MathUtils.smoothstep(acquisition,0,2);
    const aspect=width/Math.max(1,height);
    const portrait=aspect<.85;
    const distance=portrait ? Math.max(10.5, 6.25/aspect) : 9.5;
    const settle=distance*(1.16-.16*focus);
    camera.aspect=aspect;
    camera.position.set(-settle*.065,settle*.22,settle);
    camera.lookAt(.06,-.64,.02);
    camera.updateProjectionMatrix();
    key.intensity=3.05 + .095*Math.sin(elapsed*.16);
    rose.rotation.z=Math.sin(elapsed*.71)*.016;
    bloom.rotation.z=.025 + Math.sin(elapsed*.63)*.024;
  }

  function dispose() {
    disposed=true;
    mixer?.stopAllAction();
    if(rig) mixer?.uncacheRoot(rig);
    sky.dispose();
    disposeTree(scene);
  }

  return { scene,camera,prepare,dispose };
}
