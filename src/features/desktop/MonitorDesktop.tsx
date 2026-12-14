import { SpatialExitSurface, StepBackButton } from '../../components/ui/RoomControls';
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { Power } from 'lucide-react';
import { SOCIAL_APPS, socialUrl, type SocialAppId } from './socialLinks';
import { usePublishedDesktop } from './usePublishedDesktop';
import './monitorDesktop.css';

export const DESKTOP_WIDTH = 640;
export const DESKTOP_HEIGHT = 362;
const firstPaintMs = 1080;
export type MonitorVisit = 'idle' | 'approach' | 'open' | 'return';

function SocialIcon({ app }: { app: SocialAppId }) {
  if (app === 'linkedin') return <span aria-hidden="true" className="desktop-brand-letter">in</span>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {app === 'instagram' && <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.8" r=".75" fill="currentColor" stroke="none" /></>}
    {app === 'telegram' && <path d="M3 11.4 21 4l-3.1 16-6-4.9-3.3 2.8.6-5L18 6.7 7.4 12.8 3 11.4Z" fill="currentColor" strokeWidth=".8" />}
    {app === 'whatsapp' && <><path d="M5.2 18.5 4 22l3.8-1.1A9 9 0 1 0 5.2 18.5Z" /><path d="m8 7.6 1.5-.5 1.2 2.7-1 .9c.7 1.6 1.8 2.7 3.6 3.4l.8-1.1 2.9 1.3-.5 1.6c-.3 1-1.7 1-3.3.4-2.9-1.1-5.3-3.6-5.7-6.2-.2-1.3.1-2.1.5-2.5Z" fill="currentColor" strokeWidth=".8" /></>}
  </svg>;
}

const frankfurtClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });

type Props = {
  surfaceRef: RefObject<HTMLDivElement | null>;
  visit: MonitorVisit;
  powered: boolean;
  reducedMotion: boolean;
  setPower: (powered: boolean) => void;
  stepBack: () => void;
  checkPointer: (x: number, y: number) => boolean;
};

export function MonitorDesktop({ surfaceRef, visit, powered, reducedMotion, setPower, stepBack, checkPointer }: Props) {
  const active = visit !== 'idle';
  const interactive = visit === 'open';
  const settings = usePublishedDesktop(active || powered);
  const [bootReady, setBootReady] = useState(false);
  const [clock, setClock] = useState(() => frankfurtClock.format(new Date()));
  const powerRef = useRef<HTMLButtonElement>(null);
  const ready = powered && (bootReady || reducedMotion);
  useEffect(() => {
    if (!powered) return;
    const updateTime = () => setClock(frankfurtClock.format(new Date()));
    updateTime();
    const timer = window.setInterval(updateTime, 10000);
    return () => window.clearInterval(timer);
  }, [powered]);
  useEffect(() => {
    if (!powered || bootReady || reducedMotion) return;
    const timer = window.setTimeout(() => setBootReady(true), firstPaintMs);
    return () => window.clearTimeout(timer);
  }, [powered, bootReady, reducedMotion]);
  useEffect(() => {
    if (interactive) powerRef.current?.focus({ preventScroll: true });
  }, [interactive]);

  function handlePower() {
    setBootReady(false);
    setPower(!powered);
  }

  function guardClick(event: MouseEvent) {
    if (event.detail === 0 || checkPointer(event.clientX, event.clientY)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  return <>
    {visit === 'open' && <SpatialExitSurface onExit={stepBack} />}
    <div ref={surfaceRef} className="room-desktop-surface" aria-label="Amir’s Desktop" aria-hidden={!interactive}
      inert={!interactive} data-powered={powered} data-ready={ready} onClickCapture={guardClick}
      onAuxClickCapture={guardClick} onContextMenuCapture={guardClick} style={{ width: DESKTOP_WIDTH, height: DESKTOP_HEIGHT }}>
      <div className="desktop-wallpaper" aria-hidden="true" />
      {powered && !ready && <div className="desktop-startup" role="status">
        <span className="desktop-startup-light" aria-hidden="true" />
        Amir's Desktop
      </div>}
      <div className="desktop-content" aria-hidden={!ready} inert={!ready}>
        <div className="desktop-status">
          <span>Amir's Desktop</span>
          <span>Frankfurt <time>{clock}</time></span>
        </div>
        <header className="desktop-intro">
          <h1 data-long={settings.heading.length > 21 ? "" : undefined}>{settings.heading}</h1>
          <p data-long={settings.subtitle.length > 39 ? '' : undefined}>{settings.subtitle}</p>
        </header>
        <nav className="desktop-apps" aria-label="Social profiles">
          {SOCIAL_APPS.map(app => {
            const saved = settings.apps[app.id];
            const url = saved?.visible ? socialUrl(app.id, saved.url) : null;
            const description = saved?.description || app.description;
            const contents = <>
              <span className={'desktop-app-icon desktop-app-icon--' + app.id}><SocialIcon app={app.id} /></span>
              <span className="desktop-app-text"><strong>{app.name}</strong>{!url && <span className="desktop-app-unavailable">No link</span>}<small>{description}</small></span>
            </>;
            return url
              ? <a key={app.id} className="desktop-app" href={url} target="_blank" rel="noopener noreferrer">{contents}</a>
              : <button key={app.id} type="button" className="desktop-app" disabled aria-label={app.name + ' unavailable'} title={description}>{contents}</button>;
          })}
        </nav>
      </div>
      <button ref={powerRef} type="button" className="desktop-power" aria-label={powered ? 'Power off monitor' : 'Power on monitor'} onClick={handlePower}>
        <span><Power aria-hidden="true" /></span>
      </button>
    </div>
    {active && <StepBackButton onClick={stepBack} disabled={visit === 'return'} />}
  </>;
}
