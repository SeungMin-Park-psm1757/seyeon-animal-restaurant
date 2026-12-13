import { afterEach, expect, it, vi } from 'vitest';
import { speak, stopVoice, unlockAudio } from '../../src/audio/audioEngine';

afterEach(() => {
  stopVoice();
  vi.unstubAllGlobals();
});

it('a late decode cannot cut in after a scene change, mute or another line', async () => {
  const start = vi.fn();
  const stop = vi.fn();
  let finish!: (buffer: object) => void;
  const decode = vi.fn()
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValue({});
  vi.stubGlobal('document', { hidden: false });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) })));
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    resume = async () => {};
    decodeAudioData = decode;
    createBufferSource() { return { start, stop, connect: vi.fn(), disconnect: vi.fn() }; }
  });
  unlockAudio();
  const earlier = speak('meal-rabbit', false);
  await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce());
  await speak('play-peek', false);
  finish({});
  await earlier;
  expect(start).toHaveBeenCalledOnce();
  expect(stop).not.toHaveBeenCalled();
  await speak('peek-found', true);
  expect(stop).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledTimes(2);
});
