import { useEffect, useRef, type RefObject } from 'react';
import { useModalFocusTrap } from '../../lib/modalFocusTrap';
import { StepBackButton } from '../../components/ui/RoomControls';
import type { TelescopeOptics } from './optics';
import './telescopeVisit.css';

interface Props {
  optics: RefObject<TelescopeOptics | null>;
  returning: boolean;
  onBack: () => void;
}

export function TelescopeVisit({optics,returning,onBack}:Props) {
  const dialog=useRef<HTMLElement>(null);
  const aperture=useRef<HTMLDivElement>(null);
  useModalFocusTrap(dialog,!returning,false);

  useEffect(()=>{
    const opening=aperture.current;
    if(!opening) return;
    let frame=0;
    const tick=()=>{
      frame=requestAnimationFrame(tick);
      const lens=optics.current;
      if(lens?.rendered) {
        opening.style.opacity='0';
        opening.parentElement?.setAttribute('data-telescope-drawn',lens.arrived?'world':'lens');
        return;
      }
      if(!lens || lens.facing<=.72 || lens.radius<=15) {opening.style.opacity='0';return;}
      opening.style.opacity=Math.min(1,(lens.radius-15)/18,(lens.facing-.72)/.18).toFixed(3);
      opening.style.clipPath=lens.arrived?'none':`circle(${lens.radius.toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
    };
    const visibility=()=>{
      cancelAnimationFrame(frame);
      if(document.visibilityState==='visible') frame=requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange',visibility);
    visibility();
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[optics]);

  return <section ref={dialog} className="telescope-visit" role="dialog" aria-modal="true" aria-label="Beyond My Window" data-telescope-visit={returning?'return':'look'}>
    <div className="telescope-aperture" ref={aperture} role="img" aria-label="In a midnight sky, a small golden-haired prince keeps watch over a red rose on a rocky asteroid." />
    <div className="telescope-eyepiece" aria-hidden="true"><div className="telescope-glass" /></div>
    <StepBackButton disabled={returning} onClick={onBack} />
  </section>;
}
