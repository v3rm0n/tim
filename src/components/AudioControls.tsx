import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { Channel, soundEngine } from '../audio/soundEngine';

export function AudioControls({ menu = false, inline = false }: { menu?: boolean; inline?: boolean }) {
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [volumes, setVolumes] = useState(soundEngine.volumes);
  const Speaker = volumes.music || volumes.effects ? Volume2 : VolumeX;

  function change(channel: Channel, value: number) {
    soundEngine.setVolume(channel, value);
    setVolumes(soundEngine.volumes);
  }

  const channels = (
    <>
      {(['music', 'effects'] as const).map(channel => {
        const label = channel === 'music' ? 'Music' : 'Sound effects';
        const volume = volumes[channel];
        const Icon = !volume ? VolumeX : channel === 'music' ? Music : Volume2;
        const action = (volume ? 'Mute ' : 'Unmute ') + label.toLowerCase();
        return (
          <div key={channel} className="audio-channel">
            <button
              title={action}
              aria-label={action}
              onClick={() => {
                change(channel, volume ? 0 : soundEngine.previousVolume(channel));
                if (channel === 'effects' && !volume) soundEngine.playUiClick();
              }}
            >
              <Icon size={18} />
            </button>
            <label>
              {label} <span>{volume ? volume + '%' : 'Off'}</span>
              <input
                type="range"
                aria-label={label}
                value={volume}
                onChange={event => change(channel, event.currentTarget.valueAsNumber)}
                onPointerUp={() => channel === 'effects' && soundEngine.playUiClick()}
              />
            </label>
          </div>
        );
      })}
    </>
  );
  if (inline) return channels;

  return (
    <>
      <button
        title="Audio settings"
        aria-label="Audio settings"
        className={menu ? 'audio-trigger frosted-pill' : 'audio-trigger'}
        popoverTarget={panelId}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => {
          soundEngine.start();
          const rect = event.currentTarget.getBoundingClientRect();
          const style = panel.current!.style;
          const beside = !menu && getComputedStyle(event.currentTarget.parentElement!).flexDirection === 'column';
          const left = menu ? rect.right - 246 : beside ? rect.right + 8 : rect.left;
          style.setProperty('--anchor-x', `${left}px`);
          style.setProperty('--anchor-y', `${beside ? rect.top - 48 : rect.bottom + 8}px`);
        }}
      >
        <Speaker size={menu ? 18 : 16} />
      </button>
      {createPortal(
        <div
          id={panelId}
          ref={panel}
          popover="auto"
          className="audio-panel frosted-pill"
          role="group"
          aria-label="Audio settings"
          onKeyDown={event => event.stopPropagation()}
        >
          {channels}
        </div>,
        document.body,
      )}
    </>
  );
}
