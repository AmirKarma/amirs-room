/// <reference types="youtube" />

let loading: Promise<void> | undefined;

export function loadYouTubePlayer(): Promise<void> {
  if (typeof YT !== 'undefined' && YT.Player) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      const previous = window.onYouTubeIframeAPIReady;
      const fail = () => {
        clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previous;
        script.remove();
        reject(Error('YouTube player unavailable'));
      };
      const timeout = window.setTimeout(fail, 12000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previous;
        resolve();
        previous?.();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = fail;
      document.head.appendChild(script);
    }).catch(error => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

declare global {
  interface Window { onYouTubeIframeAPIReady?: () => void; }
}
