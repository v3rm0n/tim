import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function setup() {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key),
    setItem: (key: string, value: string) => saved.set(key, value),
  });
  const visibility = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', visibility);
  const source = { start: vi.fn(), connect: vi.fn(), loop: false };
  const suspend = vi.fn().mockResolvedValue(undefined);
  const resume = vi.fn().mockResolvedValue(undefined);
  class Context {
    state = 'running';
    suspend = suspend;
    resume = resume;
    createGain() {
      return { context: this, connect: vi.fn(), gain: { setTargetAtTime: vi.fn() } };
    }
    createBufferSource() { return source; }
    async decodeAudioData() { return {}; }
  }
  vi.stubGlobal('window', { AudioContext: Context });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new ArrayBuffer(8))));
  return { saved, visibility, source, suspend, resume };
}

it('keeps a single music loop across gestures, muting and tab switches', async () => {
  const { visibility, source, suspend, resume } = await setup();
  const { soundEngine } = await import('./soundEngine');
  expect(fetch).not.toHaveBeenCalled();
  soundEngine.start();
  soundEngine.start();
  soundEngine.setVolume('music', 0);
  await vi.waitFor(() => expect(source.start).toHaveBeenCalledOnce());
  soundEngine.setVolume('music', 40);
  expect(source.loop).toBe(true);
  expect(fetch).toHaveBeenCalledOnce();
  visibility.hidden = true;
  visibility.dispatchEvent(new Event('visibilitychange'));
  expect(suspend).toHaveBeenCalledOnce();
  visibility.hidden = false;
  visibility.dispatchEvent(new Event('visibilitychange'));
  expect(resume).toHaveBeenCalledOnce();
});

it('skips loading muted music on return and keeps effects independent', async () => {
  const { saved } = await setup();
  saved.set('tim_volume_music', '0');
  saved.set('tim_volume_effects', '73');
  const { soundEngine } = await import('./soundEngine');
  soundEngine.start();
  expect(fetch).not.toHaveBeenCalled();
  soundEngine.setVolume('music', 46);
  expect(fetch).toHaveBeenCalledOnce();
  expect(saved.get('tim_volume_music')).toBe('46');
  expect(soundEngine.volumes.effects).toBe(73);
});
