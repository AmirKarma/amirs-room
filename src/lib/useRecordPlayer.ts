/// <reference types="youtube" />
import { useEffect, useRef, useState } from 'react';

let loading: Promise<void> | undefined;
function loadPlayer() {
  if (typeof YT !== "undefined" && YT.Player) return Promise.resolve();
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { resolve(); previous?.(); };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { loading = undefined; script.remove(); reject(Error('Player unavailable')); };
    document.head.appendChild(script);
  });
  return loading;
}

export function useRecordPlayer(videoId: string | undefined, list: string | undefined, volume: number,
  onPlaying: (playing: boolean) => void, positions: Map<string, number>) {
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YT.Player | null>(null);
  const [message,setMessage] = useState('');
  const [record,setRecord] = useState<YT.VideoData>();
  const [ready,setReady] = useState(false);
  const latestVolume = useRef(volume);
  useEffect(() => { latestVolume.current = volume; player.current?.setVolume?.(volume*100); }, [volume]);
  useEffect(() => {
    if ((!videoId && !list) || !mount.current) return;
    let active = true;
    const target = document.createElement('div');
    mount.current.replaceChildren(target);
    setRecord(undefined);
    setReady(false);
    setMessage('');
    const timeout = window.setTimeout(() => {
      if(active)setMessage('The embedded player is taking a while. You can open this collection in YouTube Music.');
    }, 12000);
    loadPlayer().then(() => {
      if (!active) return;
      player.current = new YT.Player(target,{width:'100%',height:225,videoId:videoId || 'videoseries',
        playerVars:{origin:location.origin,playsinline:1,controls:1,...(list?{list,listType:'playlist'}:{}),
          start:videoId?Math.floor(positions.get(videoId) || 0):0},
        events:{
          onReady:e=>{if(active){clearTimeout(timeout);setMessage('');setReady(true);e.target.setVolume(latestVolume.current*100);}},
          onStateChange:e=>{if(active && e.data!==YT.PlayerState.BUFFERING){
            setRecord(e.target.getVideoData());
            onPlaying(e.data===YT.PlayerState.PLAYING);
            if(e.data===YT.PlayerState.PLAYING)setMessage('');
          }},
          onAutoplayBlocked:()=>{if(active){onPlaying(false);setMessage('Press Play in the YouTube player.');}},
          onError:()=>{if(active){clearTimeout(timeout);onPlaying(false);setMessage('This recording is unavailable here. Open it in YouTube Music.');}}
        }});
    }).catch(()=>{if(active)setMessage('YouTube could not load. Open the recording in YouTube Music.');});
    return () => {
      active=false; clearTimeout(timeout);
      const p=player.current;
      if(videoId && p?.getCurrentTime) positions.set(videoId,p.getPlayerState()===YT.PlayerState.ENDED?0:p.getCurrentTime());
      p?.destroy(); player.current=null; target.remove(); onPlaying(false);
    };
  },[videoId,list,onPlaying,positions]);
  return {mount,ready,message,record,toggle:()=>{const p=player.current;if(!ready||!p)return;
    if(p.getPlayerState()===YT.PlayerState.PLAYING)p.pauseVideo();else p.playVideo();}};
}

declare global {
  interface Window { onYouTubeIframeAPIReady?: () => void; }
}
