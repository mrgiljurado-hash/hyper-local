// One audio element for the whole app, so playback continues while the user
// moves between screens. Works for live radio and podcast episodes.

import { reportPlay } from './data.js';

const audio = new Audio();
audio.preload = 'none';

let current = null; // { key, title, subtitle, kind: 'live'|'episode', url?, resolve?, rbUuid? }
let status = 'idle'; // idle | loading | playing | paused | error
const listeners = new Set();

const emit = () => listeners.forEach((fn) => fn(getPlayer()));
export const getPlayer = () => ({ current, status });
export const onPlayerChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

audio.addEventListener('playing', () => { status = 'playing'; emit(); });
audio.addEventListener('waiting', () => { if (status === 'playing') { status = 'loading'; emit(); } });
audio.addEventListener('pause', () => { if (status !== 'idle' && status !== 'error') { status = 'paused'; emit(); } });
audio.addEventListener('error', () => { if (current) { status = 'error'; emit(); } });
audio.addEventListener('ended', () => { status = 'paused'; emit(); });

async function start(item, url) {
  // Live streams: reload the source on every play so listeners hear what's on
  // now, not a stale buffer from when they paused.
  audio.src = url;
  await audio.play();
  if (item.rbUuid) reportPlay(item.rbUuid);
  setMediaSession(item);
}

export async function play(item) {
  if (current && current.key === item.key) {
    if (status === 'playing' || status === 'loading') { audio.pause(); return; }
    if (status === 'paused' && item.kind === 'episode') { audio.play().catch(() => {}); return; }
  }
  current = item;
  status = 'loading';
  emit();
  try {
    const url = item.url || (await item.resolve());
    if (current !== item) return; // user picked something else meanwhile
    item.url = url;
    await start(item, url);
  } catch (err) {
    if (current === item) { status = 'error'; emit(); }
    console.warn('Playback failed:', err.message);
  }
}

export function togglePlay() {
  if (!current) return;
  if (status === 'playing' || status === 'loading') audio.pause();
  else if (current.url) start(current, current.url).catch(() => { status = 'error'; emit(); });
  else play(current);
}

export function stop() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  current = null;
  status = 'idle';
  emit();
}

function setMediaSession(item) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: item.title,
      artist: item.subtitle || 'Hyper Local',
      album: 'Hyper Local',
      artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.setActionHandler('play', () => togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('stop', () => stop());
  } catch { /* older browsers */ }
}
