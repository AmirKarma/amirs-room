import type { WebGLRenderer } from 'three';
import type { QualityProfile } from './adaptiveQuality3d';

export function createRoomPerformanceDiagnostics(renderer: WebGLRenderer) {
  const panel = document.createElement('output');
  panel.className = 'room-performance-panel';
  panel.setAttribute('aria-label', 'Room performance diagnostics');
  panel.hidden = !new URLSearchParams(location.search).has('roomPerf');
  document.body.append(panel);
  const started = performance.now();
  const milestones: Record<string, number> = {};
  let frames = 0;
  let elapsed = 0;

  const toggle = (event: KeyboardEvent) => {
    if (event.shiftKey && event.code === 'KeyP' && !event.repeat) panel.hidden = !panel.hidden;
  };
  window.addEventListener('keydown', toggle);

  return {
    mark(label: string) { milestones[label] = Math.round(performance.now() - started); },
    sample(frameMs: number, profile: QualityProfile) {
      if (panel.hidden || frameMs <= 0 || frameMs > 250) return;
      frames++;
      elapsed += frameMs;
      if (elapsed < 500) return;
      const { render, memory } = renderer.info;
      const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      panel.textContent = [
        `${Math.round(frames * 1000 / elapsed)} FPS · ${(elapsed / frames).toFixed(1)} ms/frame`,
        `${profile.tier} · DPR ${renderer.getPixelRatio()} · shadow ${profile.shadowMapSize}px`,
        `${render.calls} draw calls · ${render.triangles.toLocaleString()} triangles`,
        `${memory.geometries} geometries · ${memory.textures} textures`,
        heap ? `JS heap ${(heap.usedJSHeapSize / 1048576).toFixed(1)} MiB` : 'JS heap unavailable',
        ...Object.entries(milestones).map(([label, ms]) => `${label} · ${ms} ms`),
      ].join('\n');
      frames = elapsed = 0;
    },
    dispose() {
      window.removeEventListener('keydown', toggle);
      panel.remove();
    },
  };
}
