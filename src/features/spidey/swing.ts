import * as T from 'three';
import { audioEngine } from '../../lib/audioEngine';
import { makeSpideyRig, scale, type AcrobatPose } from './rig';

const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const lerp = T.MathUtils.lerp;
const clamp = (n: number) => T.MathUtils.clamp(n,0,1);
const blend = (t: number) => {const a=clamp(t);return a*a*(3-2*a);};
const up = v(0,1,0);
const duration = 6.7;

const perch: AcrobatPose = {
  head: v(-.19,-.17,-.06), lean: .58, twist: -.16,
  hands: [v(-.29,.00,.331),v(.26,-.045,.30)], feet: [v(-.211,-.43,.128),v(.16,-.43,-.082)],
  elbows: [v(-.7,.1,-.28),v(.7,-.09,-.2)], knees: [v(-.55,0,.98),v(.62,0,.85)],
};
const reach: AcrobatPose = {
  head: v(-.24,-.12,.08), lean: .1, twist: -.2,
  hands: [v(-.20,.95,.20),v(.33,.31,.30)], feet: [v(-.20,-.52,.25),v(.21,-.57,-.15)],
  elbows: [v(-.88,-.08,.24),v(.8,-.25,-.12)], knees: [v(-.32,0,1),v(.56,0,.89)],
};
const swing: AcrobatPose = {
  head: v(-.05,.17,.10), lean: .12, twist: -.14,
  hands: [v(-.22,.84,.30),v(.44,.48,-.10)], feet: [v(-.14,-.38,.36),v(.22,-.58,-.26)],
  elbows: [v(-.87,-.08,.1),v(.8,-.14,-.2)], knees: [v(-.58,0,.9),v(.5,0,.88)],
};
const inverted: AcrobatPose = {
  head: v(.12,.22,.13), lean: .13, twist: .12,
  hands: [v(-.58,.082,.19),v(.54,.22,.25)], feet: [v(.10,-.49,.18),v(.31,-.34,.32)],
  elbows: [v(-.9,.2,-.27),v(.8,-.45,.29)], knees: [v(-.28,0,1),v(.57,0,.91)],
};
const landing: AcrobatPose = {
  head: v(.18,.04,.05), lean: .61, twist: .17,
  hands: [v(-.28,-.026,.31),v(.35,.07,.29)], feet: perch.feet,
  elbows: [v(-.85,-.03,.24),v(.95,.1,.20)], knees: perch.knees,
};

function mixPose(to: AcrobatPose, a: AcrobatPose, b: AcrobatPose, w: number) {
  to.head.lerpVectors(a.head,b.head,w);
  to.lean=lerp(a.lean,b.lean,w); to.twist=lerp(a.twist,b.twist,w);
  for (const pair of ['hands','feet','elbows','knees'] as const) {
    to[pair][0].lerpVectors(a[pair][0],b[pair][0],w);
    to[pair][1].lerpVectors(a[pair][1],b[pair][1],w);
  }
  to.gesture=0;
}

type Sound = 'thwip' | 'air' | 'contact';
function playSound(kind: Sound, distance: number, pan: number) {
  try {
    const {context,output}=audioEngine.getRoomAudioBus();
    const now=context.currentTime;
    const gain=context.createGain();
    const panner=context.createStereoPanner();
    const oscillator=context.createOscillator();
    const filter=context.createBiquadFilter();
    const time=kind==='contact' ? .14 : kind==='air' ? .32 : .22;
    oscillator.type=kind==='contact' ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(kind==='contact' ? 119 : kind==='air' ? 250 : 510,now);
    if (kind==='thwip') oscillator.frequency.exponentialRampToValueAtTime(1580,now+.032);
    oscillator.frequency.exponentialRampToValueAtTime(kind==='contact' ? 48 : kind==='air' ? 88 : 285,now+time);
    panner.pan.value=pan;
    filter.type='lowpass'; filter.frequency.value=kind==='contact' ? 440 : 1800;
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime((kind==='air' ? .022 : .061)/(1+distance*.27),now+.035);
    gain.gain.exponentialRampToValueAtTime(.0001,now+time);
    filter.connect(gain).connect(panner).connect(output);
    if (kind==='air') {
      const noise=context.createBufferSource();
      const buffer=context.createBuffer(1, Math.ceil(time*context.sampleRate), context.sampleRate);
      const samples=buffer.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i]=(Math.random()*2-1)*.52;
      noise.buffer=buffer;
      filter.type='bandpass'; filter.Q.value=.75;
      filter.frequency.setValueAtTime(1180,now);
      filter.frequency.exponentialRampToValueAtTime(440,now+time);
      noise.connect(filter);
      noise.onended=()=>{noise.disconnect();filter.disconnect();gain.disconnect();panner.disconnect();};
      noise.start(now);
    } else {
      oscillator.connect(filter);
      oscillator.onended=()=>{oscillator.disconnect();filter.disconnect();gain.disconnect();panner.disconnect();};
      oscillator.start(now); oscillator.stop(now+time+.01);
    }
  } catch { /* Audio may be unavailable in the current browser. */ }
}

export function createShelfAcrobat(shelf: T.Vector3, anchor: T.Vector3) {
  const rig=makeSpideyRig();
  const home=shelf.clone().add(v(0,.526*scale,0));
  const webGeometry=new T.CylinderGeometry(.0031,.0042,1,6,1);
  const webMaterial=new T.MeshStandardMaterial({color:'#e4ddcb',roughness:.72,emissive:'#5c5345',emissiveIntensity:.23});
  const web=new T.Mesh(webGeometry,webMaterial);
  web.name='Collectible silk line'; web.visible=false;
  const pose: AcrobatPose={head:v(),lean:0,twist:0,hands:[v(),v()],feet:[v(),v()],elbows:[v(),v()],knees:[v(),v()]};
  const radius=1.27, angleStart=.41, angleEnd=1.045;
  const swingAxis=v(.18,0,-1).normalize();
  const swingAt=(theta: number, out: T.Vector3) => out.copy(anchor).addScaledVector(swingAxis, radius*Math.sin(theta)).addScaledVector(up,-radius*Math.cos(theta));
  const arcStart=swingAt(angleStart,v()), arcEnd=swingAt(angleEnd,v());
  const velocity=v().copy(swingAxis).multiplyScalar(radius*Math.cos(angleStart)).addScaledVector(up,radius*Math.sin(angleStart))
    .multiplyScalar((angleEnd-angleStart)*Math.PI/2/1.43);
  const position=v(), hand=v(), end=v(), webDirection=v(), cameraSpace=v(), scratch=v();
  let elapsed=0, busy=false, small=false, startYaw=0, variant=-1, shadowInterval=0;
  let previous=0, silkLength: number | undefined;

  function reset() {
    busy=false; elapsed=0; web.visible=false;
    rig.root.position.copy(home);
    rig.root.rotation.set(0,Math.PI,0,'YXZ');
    rig.pose(perch);
  }
  reset();

  function connectingFlight(t: number, from: T.Vector3, to: T.Vector3, duration: number, tangential: T.Vector3, incoming: boolean) {
    const t2=t*t,t3=t2*t;
    position.copy(from).multiplyScalar(2*t3-3*t2+1).addScaledVector(to,-2*t3+3*t2);
    position.addScaledVector(tangential,duration*(incoming ? t3-t2 : -(t3-2*t2+t)));
    position.y+=(incoming ? .21 : .31)*Math.sin(Math.PI*t)**2;
  }
  function sound(camera: T.Camera, kind: Sound) {
    cameraSpace.copy(rig.root.position).applyMatrix4(camera.matrixWorldInverse);
    playSound(kind, cameraSpace.length(), T.MathUtils.clamp(cameraSpace.x/(Math.abs(cameraSpace.z)+.1),-.8,.8));
  }

  return {
    actor:rig.root, web,
    get active() {return busy;},
    activate(camera: T.Camera, reduced: boolean) {
      if (busy) return false;
      busy=true; small=reduced; elapsed=0; previous=0; shadowInterval=0;
      variant=(variant+1)%3; silkLength=undefined;
      scratch.copy(camera.position).sub(home);
      startYaw=T.MathUtils.clamp(Math.atan2(-scratch.x,-scratch.z),-.62,.62);
      try {audioEngine.getRoomAudioBus();} catch { /* Gesture still starts the animation. */ }
      return true;
    },
    update(dt: number,camera: T.Camera,reduced: boolean) {
      if (!busy) return false;
      if (reduced && !small) { reset(); return true; }
      elapsed+=dt;
      if (elapsed>=(small ? 1.45 : duration)) { reset(); return true; }
      const t=elapsed;
      position.copy(home);
      let yaw=Math.PI, pitch=0, roll=0, silk=0;
      if (small || t<.72) {
        const nod=Math.sin(Math.PI*clamp(t/(small ? 1.45 : .72)))**2;
        mixPose(pose,perch, landing, nod*.42);
        pose.head.y+=startYaw*nod;
        pose.head.x-=nod*.16;
        position.y-=nod*.019;
        pose.feet.forEach(foot=>{foot.y+=nod*.019/scale;});
      } else if (t<1.42) {
        const a=clamp((t-.72)/.70);
        connectingFlight(a,home,arcStart,.70,velocity,true);
        mixPose(pose,perch,reach,blend(a));
        pitch=-.39*Math.sin(Math.PI*a);
        silk=blend((a-.59)/.32);
      } else if (t<2.85) {
        const a=clamp((t-1.42)/1.43);
        swingAt(angleStart+(angleEnd-angleStart)*Math.sin(a*Math.PI/2),position);
        mixPose(pose,reach,swing,blend(a));
        pitch=-.44*Math.sin(Math.PI*a);
        yaw+=.23*Math.sin(Math.PI*a);
        silk=1;
      } else if (t<4.10) {
        const a=clamp((t-2.85)/1.25);
        const turn=blend(a/.33)*(1-blend((a-.69)/.31));
        position.copy(arcEnd).addScaledVector(up,-.11*Math.sin(Math.PI*a)**2);
        // Keep the silk clear of the legs while the body rolls around the reaching shoulder.
        position.x+=turn*.10;
        mixPose(pose,swing,inverted,turn);
        roll=(variant===2 ? -1 : 1)*Math.PI*turn;
        yaw+=.14*Math.sin(Math.PI*a)**2;
        pose.head.y-=startYaw*.65*turn;
        const emphasis=blend((a-.28)/.14)*(1-blend((a-.64)/.16));
        if (variant===0) {
          pose.gesture=.42*Math.sin((a-.29)*28)*emphasis;
        } else if (variant===1) {
          pose.head.z-=.36*emphasis;
          pose.hands[1].y-=.16*emphasis;
          pose.feet[1].z+=.14*emphasis;
        } else {
          pose.hands[1].x+=.14*emphasis;
          pose.feet[0].y+=.17*emphasis;
        }
        silk=1;
      } else if (t<5.53) {
        const a=clamp((t-4.10)/1.43);
        swingAt(angleStart+(angleEnd-angleStart)*Math.cos(a*Math.PI/2),position);
        mixPose(pose,swing,reach,blend(a));
        pitch=.33*Math.sin(Math.PI*a);
        silk=1;
      } else if (t<6.17) {
        const a=clamp((t-5.53)/.64);
        connectingFlight(a,arcStart,home,.64,velocity,false);
        mixPose(pose,reach,landing,blend(a));
        pitch=.22*Math.sin(Math.PI*a);
        silk=1-blend(a/.25);
      } else {
        const a=clamp((t-6.17)/.53);
        const compression=.13*Math.sin(Math.PI*a)*Math.exp(-a);
        position.y-=compression*scale;
        mixPose(pose,landing,perch,blend(a));
        pose.feet.forEach(foot=>{foot.y+=compression;});
      }
      rig.root.position.copy(position);
      rig.root.rotation.set(pitch,yaw,roll,'YXZ');
      if (silk>0) {
        rig.root.updateMatrixWorld(true);
        // Bias the reaching wrist toward the anchor in rig coordinates before solving elbow IK.
        scratch.copy(anchor);
        rig.stage.worldToLocal(scratch);
        scratch.sub(pose.hands[0]).normalize().multiplyScalar(.11);
        pose.hands[0].addScaledVector(scratch,silk);
      }
      rig.pose(pose);
      web.visible=silk>.005;
      if (web.visible) {
        rig.grip(hand);
        if (silk>=.999 && silkLength===undefined) silkLength=hand.distanceTo(anchor);
        if (silkLength!==undefined) {
          // A taut line constrains the moving grip; fade the constraint as the wrist releases.
          scratch.subVectors(hand,anchor);
          const correction=T.MathUtils.clamp(silkLength-scratch.length(),-.19,.19)*silk;
          scratch.normalize().multiplyScalar(correction);
          rig.root.position.add(scratch);
          rig.root.updateMatrixWorld(true);
          hand.add(scratch);
        }
        end.lerpVectors(hand,anchor,silk);
        webDirection.subVectors(end,hand);
        web.scale.y=webDirection.length();
        web.position.lerpVectors(hand,end,.5);
        web.quaternion.setFromUnitVectors(up,webDirection.normalize());
      }
      if (!small) {
        if (previous<1.14 && t>=1.14) sound(camera,'thwip');
        if (previous<1.78 && t>=1.78) sound(camera,'air');
        if (previous<5.12 && t>=5.12) sound(camera,'air');
        if (previous<6.17 && t>=6.17) sound(camera,'contact');
      }
      previous=t;
      shadowInterval+=dt;
      if (shadowInterval<.08) return false;
      shadowInterval=0;
      return true;
    },
    reset,
    dispose() {rig.dispose();webGeometry.dispose();webMaterial.dispose();},
    debug() {return {elapsed,variant,active:busy,position:rig.root.position.toArray(),web:web.visible,hand:rig.grip(v()).toArray(),anchor:anchor.toArray()};},
  };
}
