import { SimSoundEvent } from '../types/game';
import musicUrl from './loose-screws.mp3';

const defaultVolumes = { music: 55, effects: 100 };
export type Channel = keyof typeof defaultVolumes;

function loadVolume(channel: Channel): number {
  try {
    const saved = localStorage.getItem('tim_volume_' + channel);
    if (saved && Number(saved) >= 0 && Number(saved) <= 100) return Number(saved);
  } catch {
    // Storage may be disabled.
  }
  return defaultVolumes[channel];
}

const gainFor = (volume: number) => (volume / 100) ** 2;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private effects: GainNode | null = null;
  private music: GainNode | null = null;
  private musicStarted = false;
  private previous = { ...defaultVolumes };
  public volumes = { music: loadVolume('music'), effects: loadVolume('effects') };

  // Called from user gestures. One context and one loop span all levels and resets.
  public start(): void {
    if (typeof window === 'undefined' || document.hidden) return;
    if (!this.volumes.music && !this.volumes.effects) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.effects = this.ctx.createGain();
      this.effects.gain.value = gainFor(this.volumes.effects);
      this.effects.connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = gainFor(this.volumes.music);
      this.music.connect(this.ctx.destination);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.ctx?.suspend().catch(() => {});
        else this.ctx?.resume().catch(() => {});
      });
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (this.music && this.volumes.music && !this.musicStarted) {
      this.musicStarted = true;
      this.playMusic(this.ctx, this.music).catch(() => {
        // Keep effects available and allow another gesture to retry a failed load.
        this.musicStarted = false;
      });
    }
  }

  private async playMusic(ctx: AudioContext, output: GainNode): Promise<void> {
    const response = await fetch(musicUrl);
    if (!response.ok) throw new Error('Music unavailable');
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(output);
    source.start();
  }

  public previousVolume(channel: Channel): number {
    return this.previous[channel];
  }

  public setVolume(channel: Channel, volume: number): void {
    if (!volume && this.volumes[channel]) this.previous[channel] = this.volumes[channel];
    this.volumes = { ...this.volumes, [channel]: volume };
    try {
      localStorage.setItem('tim_volume_' + channel, String(volume));
    } catch {
      // The current session still keeps the setting.
    }
    this.start();
    const output = this[channel];
    if (output) output.gain.setTargetAtTime(gainFor(volume), output.context.currentTime, .012);
  }

  public playUiClick(pitch = 520): void {
    this.start();
    const output = this.effects;
    if (!output || !this.volumes.effects || document.hidden) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(output);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playSimEvent(ev: SimSoundEvent): void {
    const output = this.effects;
    if (!output || !this.volumes.effects || document.hidden) return;
    const ctx = output.context;
    const now = ctx.currentTime;

    switch (ev.type) {
      case 'steel_hit': {
        const vol = 0.06 + ev.intensity * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165 + ev.intensity * 45, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      }

      case 'rubber_bounce': {
        const vol = 0.05 + ev.intensity * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(380 + ev.intensity * 120, now + 0.07);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }

      case 'domino_tap':
      case 'wood_hit': {
        const vol = 0.05 + ev.intensity * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640 + Math.random() * 140, now);
        osc.frequency.exponentialRampToValueAtTime(290, now + 0.045);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.06);
        break;
      }

      case 'spring_boing': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(filter).connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.32);
        break;
      }

      case 'rebound':
      case 'punch': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const pitch = ev.type === 'punch' ? 155 : 175 + ev.speed * 13;
        const duration = ev.type === 'punch' ? 0.105 : 0.23;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(ev.type === 'punch' ? 48 : pitch * 1.65, now + duration);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + duration);
        break;
      }
      case 'launch':
      case 'crumble':
      case 'puff':
      case 'balloon_pop': {
        const puff = ev.type === 'puff';
        const rocket = ev.type === 'launch', brick = ev.type === 'crumble';
        const duration = rocket ? 0.72 : brick ? 0.32 : puff ? 0.26 : 0.09;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * (rocket ? 0.63 : 0.18)));
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(rocket ? 380 : brick ? 820 : puff ? 1900 : 950, now);
        if (rocket || brick) filter.frequency.exponentialRampToValueAtTime(rocket ? 3800 : 145, now + duration);
        if (puff) filter.frequency.exponentialRampToValueAtTime(450, now + 0.25);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(puff || rocket ? 0.15 : 0.26, now);
        if (rocket) gain.gain.linearRampToValueAtTime(0.18, now + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(filter).connect(gain).connect(output);
        src.start(now);
        break;
      }

      case 'snip': {
        this.playUiClick(1660);
        setTimeout(() => this.playUiClick(720), 26);
        break;
      }
      case 'switch_click': {
        this.playUiClick(820);
        setTimeout(() => this.playUiClick(1060), 35);
        break;
      }

      case 'trapdoor_open': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      }

      case 'laser_sensor': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1174.66, now + 0.06);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.23);
        break;
      }

      case 'bucket_drop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(125, now + 0.22);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.25);
        break;
      }

      case 'goal_win': {
        // Warm brass bell harmonic shimmer + uplifting Scandinavian major triad
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const t0 = now + idx * 0.075;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.11, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);
          osc.connect(gain).connect(output);
          osc.start(t0);
          osc.stop(t0 + 0.75);
        });
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();
