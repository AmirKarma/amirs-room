import { useLayoutEffect, useRef } from 'react';
import { renderTvCartoonFrame, tvCartoonClock, type TvChannel } from '../lib/tvCartoonCanvas';

export function TvCartoon({ channel, reducedMotion, paused = false }: {
  channel: TvChannel;
  reducedMotion: boolean;
  paused?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let last = 0;
    let raf = 0;
    const paint = (now: number) => {
      renderTvCartoonFrame(ctx, canvas.width, canvas.height, channel, tvCartoonClock(now, reducedMotion));
    };
    paint(performance.now());
    if (reducedMotion || paused) return;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;
      last = now;
      paint(now);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [channel, reducedMotion, paused]);
  return <canvas ref={ref} width={320} height={180}
    style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden="true" />;
}
