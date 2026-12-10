import { useState } from 'react';
import type { LiliAnimState } from '../lib/liliAnimationStateMachine';
import type { LiliBehaviorSnapshot } from '../lib/liliBehaviorAgent';
import { getAllNavEdges } from '../lib/liliNavGraph';
import { SLEEP_POSTURES, type SleepPosture } from '../lib/zuckerwatteSleep';

const animations: LiliAnimState[] = ['stand', 'sit', 'lie', 'settle_sleep', 'sleep', 'wake_stretch', 'yawn', 'groom', 'sniff', 'scratch', 'walk', 'jump'];
const jumps = getAllNavEdges().filter(edge => edge.kind === 'jump');

export interface ZuckerwatteLabControls {
  pose: (state: LiliAnimState, posture?: SleepPosture) => void;
  transition: (from: LiliAnimState, to: LiliAnimState) => void;
  jump: (from: string, to: string) => boolean;
  setSpeed: (speed: number) => void;
  setBones: (visible: boolean) => void;
  setContacts: (visible: boolean) => void;
  resume: () => void;
}

export function ZuckerwatteLab({ snapshot, controls, close }: {
  snapshot: LiliBehaviorSnapshot;
  controls: ZuckerwatteLabControls;
  close: () => void;
}) {
  const [pose, setPose] = useState<LiliAnimState>('sit');
  const [end, setEnd] = useState<LiliAnimState>('lie');
  const [posture, setPosture] = useState<SleepPosture>('curled');
  const [jump, setJump] = useState(0);
  return (
    <aside aria-label="Zuckerwatte animation lab" style={{
      position: 'fixed', top: 62, left: 16, zIndex: 42, borderRadius: 10, padding: 12,
      maxWidth: 'min(320px, 88vw)', color: '#f6ece0', background: 'rgba(28,22,18,.92)',
      font: '12px/1.6 ui-monospace, monospace', border: '1px solid #6f5741',
    }}>
      <header>Zuckerwatte · Animation lab <button onClick={close} aria-label="Close animation lab">×</button></header>
      <div>{snapshot.activity} · {snapshot.animState} · {snapshot.stepKind}</div>
      <div>{snapshot.currentNodeId} → {snapshot.targetNodeId}</div>
      <div>
        <select aria-label="Animation" value={pose} onChange={event => setPose(event.target.value as LiliAnimState)}>
          {animations.map(state => <option key={state}>{state}</option>)}
        </select>{' '}
        <button onClick={() => controls.pose(pose, posture)}>Preview</button>
      </div>
      <div>
        <select aria-label="Resting posture" value={posture} onChange={event => setPosture(event.target.value as SleepPosture)}>
          {SLEEP_POSTURES.map(state => <option key={state}>{state}</option>)}
        </select>{' '}
        <button onClick={() => controls.pose('sleep', posture)}>Rest</button>
      </div>
      <div>
        <select aria-label="Transition destination" value={end} onChange={event => setEnd(event.target.value as LiliAnimState)}>
          {animations.filter(state => state !== 'jump' && state !== 'walk').map(state => <option key={state}>{state}</option>)}
        </select>{' '}
        <button onClick={() => controls.transition(pose, end)}>Transition</button>
      </div>
      <div>
        <select aria-label="Jump route" value={jump} onChange={event => setJump(Number(event.target.value))}>
          {jumps.map((edge, index) => <option key={edge.from} value={index}>{edge.from} ↔ {edge.to}</option>)}
        </select>{' '}
        <button onClick={() => controls.jump(jumps[jump].from, jumps[jump].to)}>↑</button>{' '}
        <button onClick={() => controls.jump(jumps[jump].to, jumps[jump].from)}>↓</button>
      </div>
      <label>Speed <select defaultValue="1" onChange={event => controls.setSpeed(Number(event.target.value))}>
        <option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option>
      </select></label>{' '}
      <label><input type="checkbox" onChange={event => controls.setBones(event.target.checked)} /> Bones</label>{' '}
      <label><input type="checkbox" onChange={event => controls.setContacts(event.target.checked)} /> Contacts</label>
      <div><button onClick={controls.resume}>Resume autonomy</button></div>
    </aside>
  );
}
