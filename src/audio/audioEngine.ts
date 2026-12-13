export const MUTE_KEY = 'seyeon-restaurant-muted';
export const MUSIC_MUTE_KEY = 'seyeon-restaurant-music-muted';
export function readMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === 'true'; } catch { return true; }
}
export function saveMuted(muted: boolean) {
  try { localStorage.setItem(MUTE_KEY, String(muted)); } catch { /* Storage is optional. */ }
}
export function readMusicMuted(): boolean {
  try { return localStorage.getItem(MUSIC_MUTE_KEY) === 'true'; } catch { return true; }
}
export function saveMusicMuted(muted: boolean) {
  try { localStorage.setItem(MUSIC_MUTE_KEY, String(muted)); } catch { /* Storage is optional. */ }
}
let context: AudioContext | undefined;
let musicGain: GainNode | undefined;
export function unlockAudio(music?: HTMLAudioElement | null) {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
    if (music && !musicGain) {
      const gain = context.createGain();
      gain.gain.value = .55;
      context.createMediaElementSource(music).connect(gain).connect(context.destination);
      musicGain = gain;
    }
  } catch { /* Silent play works without Web Audio. */ }
}

// Keep a single speech channel. A scene change also invalidates a pending decode.
let pending: AbortController | undefined;
let voice: AudioBufferSourceNode | undefined;
export function stopVoice() {
  pending?.abort();
  pending = undefined;
  if (voice) {
    voice.onended = null;
    voice.stop();
    voice.disconnect();
    voice = undefined;
    musicGain?.gain.setTargetAtTime(.55, musicGain.context.currentTime, .12);
  }
}

export async function speak(cue: string, muted: boolean) {
  stopVoice();
  const ctx = context;
  if (muted || !ctx || document.hidden) return;
  const request = new AbortController();
  pending = request;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}audio/voice/ko/${cue}.mp3`, { signal: request.signal });
    if (!response.ok) return;
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (request.signal.aborted || document.hidden || ctx.state !== 'running') return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => { if (voice === source) stopVoice(); };
    source.start();
    voice = source;
    musicGain?.gain.setTargetAtTime(.12, ctx.currentTime, .025);
  } catch { /* Missing, interrupted or unsupported speech must never block play. */ }
  finally { if (pending === request) pending = undefined; }
}
const melodies = { do: [523], mi: [659], sol: [784], tap: [660], enter: [440, 550], success: [660, 880], joy: [784, 1046], finish: [523, 659, 784, 1046], bubbles: [1175], pet: [392, 494], hop: [330, 660], clap: [740, 740], roll: [523, 440, 330], peek: [659, 988], wash: [587, 784], balloons: [698, 880], bedtime: [523, 392], gift: [659, 880] };
export function sound(kind: keyof typeof melodies, muted: boolean) {
  if (muted || !context || context.state !== 'running') return;
  try {
    melodies[kind].forEach((frequency, index) => {
      const start = context!.currentTime + index * .13;
      const oscillator = context!.createOscillator();
      const gain = context!.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      if (kind === 'bubbles' || kind === 'hop') oscillator.frequency.exponentialRampToValueAtTime(frequency * (kind === 'bubbles' ? .42 : 1.35), start + .12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.055, start + .015);
      gain.gain.exponentialRampToValueAtTime(.001, start + .16);
      oscillator.connect(gain); gain.connect(context!.destination);
      oscillator.start(start); oscillator.stop(start + .18);
    });
  } catch { /* Audio failure never blocks a round. */ }
}
