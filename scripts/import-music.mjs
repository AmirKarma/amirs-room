import { readFile, writeFile } from 'node:fs/promises';

const PALETTES = [
  { sleeveBg: '#795744', sleeveAccent: '#DFC29B', labelColor: '#A77854' },
  { sleeveBg: '#3D5042', sleeveAccent: '#D9C498', labelColor: '#697B67' },
  { sleeveBg: '#394A63', sleeveAccent: '#E2BA82', labelColor: '#566C8C' },
  { sleeveBg: '#8B4E3C', sleeveAccent: '#E8CE9F', labelColor: '#BC7556' },
  { sleeveBg: '#6B5546', sleeveAccent: '#E5D3B3', labelColor: '#9C7B5C' },
];

function cleanArtist(raw = '') {
  return raw.replace(/\s*-\s*Topic$/i, '').trim();
}

function formatIsoDuration(iso = '') {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return '';
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  const secStr = String(sec).padStart(2, '0');
  if (h > 0) return `${h}:${String(min).padStart(2, '0')}:${secStr}`;
  return `${min}:${secStr}`;
}

function upgradeArtworkUrl(url = '') {
  if (!url) return '';
  // Upgrade square YouTube Music CDN covers from 120px to crisp Retina 544px
  return url.replace(/=w\d+-h\d+-/i, '=w544-h544-');
}

function pickBestThumbnail(thumbnails = {}) {
  const candidate =
    thumbnails.maxres?.url ||
    thumbnails.standard?.url ||
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.default?.url ||
    '';
  return upgradeArtworkUrl(candidate);
}

function slugify(str = '') {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'collection';
}

async function fetchResource(resource, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + resource);
  url.search = new URLSearchParams(params);
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    throw Error('Configure the YOUTUBE_API_KEY Actions secret to import playlist metadata.');
  }
  const response = await fetch(url, { headers: { 'X-Goog-Api-Key': key } });
  if (!response.ok) {
    throw Error(`YouTube ${resource} returned ${response.status}`);
  }
  return response.json();
}

const config = JSON.parse(await readFile('src/content/musicConfig.json', 'utf8'));
const collections = [...(config.collections ?? [])];

if (
  process.env.YOUTUBE_PLAYLIST_ID &&
  !collections.some((c) => c.playlistId === process.env.YOUTUBE_PLAYLIST_ID)
) {
  collections.push({
    id: slugify(process.env.YOUTUBE_PLAYLIST_ID),
    title: 'My Soundtrack',
    playlistId: process.env.YOUTUBE_PLAYLIST_ID,
  });
}

const catalogPath = 'src/content/musicCatalog.json';
const saved = JSON.parse(await readFile(catalogPath, 'utf8'));
const recordsConfig = config.records ?? {};
const tracks = [];

for (let cIdx = 0; cIdx < collections.length; cIdx++) {
  const collection = collections[cIdx];
  const collectionId = collection.id || slugify(collection.title || collection.playlistId);
  const palette = collection.palette || PALETTES[cIdx % PALETTES.length];
  let collectionTitle = collection.title || '';

  // Try fetching playlist title if not configured explicitly
  if (!collectionTitle) {
    try {
      const plRes = await fetchResource('playlists', {
        id: collection.playlistId,
        part: 'snippet',
      });
      collectionTitle = plRes.items?.[0]?.snippet?.title || 'My Soundtrack';
    } catch {
      collectionTitle = 'My Soundtrack';
    }
  }

  const start = tracks.length;
  let pageToken = '';

  try {
    do {
      const page = await fetchResource('playlistItems', {
        playlistId: collection.playlistId,
        part: 'snippet,contentDetails',
        maxResults: '50',
        ...(pageToken ? { pageToken } : {}),
      });
      const items = page.items ?? [];
      const ids = items.map((item) => item.contentDetails?.videoId).filter(Boolean);
      const videos = ids.length
        ? (
            await fetchResource('videos', {
              part: 'snippet,status,contentDetails',
              id: ids.join(','),
            })
          ).items ?? []
        : [];

      for (const item of items) {
        const videoId = item.contentDetails?.videoId;
        if (!videoId) continue;
        const video = videos.find((v) => v.id === videoId);
        if (!video && item.snippet?.title === 'Deleted video') continue;
        const note = recordsConfig[videoId] ?? {};
        const art = upgradeArtworkUrl(
          note.cover || pickBestThumbnail(video?.snippet?.thumbnails || item.snippet?.thumbnails)
        );
        tracks.push({
          id: item.id,
          videoId,
          collectionId,
          collection: collectionTitle,
          title: note.title || video?.snippet?.title || item.snippet?.title || 'Untitled',
          artist: note.artist || cleanArtist(video?.snippet?.channelTitle || item.snippet?.videoOwnerChannelTitle || ''),
          story: note.note || '',
          featured: Boolean(note.featured),
          artwork: art,
          available: video ? Boolean(video.status?.embeddable) : true,
          musicUrl: `https://music.youtube.com/watch?v=${videoId}&list=${collection.playlistId}`,
          duration: formatIsoDuration(video?.contentDetails?.duration || ''),
          year: note.year || '',
          rpm: note.rpm || '',
          sleeveBg: note.sleeveBg || palette.sleeveBg,
          sleeveAccent: note.sleeveAccent || palette.sleeveAccent,
          labelColor: note.labelColor || palette.labelColor,
        });
      }
      pageToken = page.nextPageToken || '';
    } while (pageToken);
  } catch (err) {
    console.warn(`Could not fetch playlist ${collection.playlistId}: ${err.message}`);
  }

  // Recap & auto-generated playlist fallback guard: preserve saved tracks & still merge user notes!
  if (tracks.length === start) {
    const fallback = saved
      .filter((track) => {
        try {
          return new URL(track.musicUrl).searchParams.get('list') === collection.playlistId;
        } catch {
          return track.collectionId === collectionId || track.collection === collectionTitle;
        }
      })
      .map((track) => {
        const note = recordsConfig[track.videoId] ?? {};
        return {
          ...track,
          collectionId,
          collection: collectionTitle,
          title: note.title || track.title,
          artist: note.artist || cleanArtist(track.artist),
          story: note.note ?? track.story ?? '',
          featured: Boolean(note.featured ?? track.featured),
          artwork: upgradeArtworkUrl(note.cover || track.artwork),
          year: note.year ?? track.year ?? '',
          rpm: note.rpm ?? track.rpm ?? '',
          sleeveBg: note.sleeveBg || track.sleeveBg || palette.sleeveBg,
          sleeveAccent: note.sleeveAccent || track.sleeveAccent || palette.sleeveAccent,
          labelColor: note.labelColor || track.labelColor || palette.labelColor,
        };
      });
    tracks.push(...fallback);
    console.log(`Playlist ${collection.playlistId} returned no API items. Using ${fallback.length} saved tracks.`);
  }
}

await writeFile(catalogPath, JSON.stringify(tracks, null, 2) + '\n');
console.log(`Wrote ${tracks.length} tracks to ${catalogPath}.`);
