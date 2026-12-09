import { readFile, writeFile } from 'node:fs/promises';
const config = JSON.parse(await readFile('src/content/musicConfig.json','utf8'));
const collections = [...config.collections];
if (process.env.YOUTUBE_PLAYLIST_ID) collections.push({playlistId:process.env.YOUTUBE_PLAYLIST_ID});
async function fetchResource(resource, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + resource);
  url.search = new URLSearchParams(params);
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw Error('Configure the YOUTUBE_API_KEY Actions secret to import playlist metadata.');
  const response = await fetch(url,{headers:{'X-Goog-Api-Key':key}});
  if (!response.ok) throw Error('YouTube '+resource+' returned '+response.status);
  return response.json();
}
const tracks = [];
for (const collection of collections) {
  let pageToken = '';
  do {
    const page = await fetchResource('playlistItems',{playlistId:collection.playlistId,part:'snippet,contentDetails',maxResults:'50',pageToken});
    const ids = page.items.map(item => item.contentDetails.videoId);
    const videos = ids.length ? (await fetchResource('videos',{part:'snippet,status,contentDetails',id:ids.join(',')})).items : [];
    for (const item of page.items) {
      const videoId = item.contentDetails.videoId;
      const video = videos.find(v=>v.id===videoId);
      const note = config.records[videoId] ?? {};
      tracks.push({id:item.id,videoId,collection:collection.title || 'My Soundtrack',
        title:note.title || video?.snippet.title || item.snippet.title,
        artist:note.artist || video?.snippet.channelTitle || '',story:note.note || '',
        artwork:note.cover || video?.snippet.thumbnails?.medium?.url || '',
        available:Boolean(video?.status.embeddable),musicUrl:'https://music.youtube.com/watch?v='+videoId+'&list='+collection.playlistId,
        duration:video?.contentDetails.duration.replace(/^PT/,'').toLowerCase() || '',
        sleeveBg:'#795744',sleeveAccent:'#dfc29b',labelColor:'#a77854',year:'',rpm:''});
    }
    pageToken = page.nextPageToken || '';
  } while (pageToken);
}
await writeFile('src/content/musicCatalog.json',JSON.stringify(tracks,null,2)+'\n');
