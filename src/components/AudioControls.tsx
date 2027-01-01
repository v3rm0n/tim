import { useState } from 'react';
import { ToolbarPopover } from './ToolbarPopover';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { Channel, soundEngine } from '../audio/soundEngine';

export function AudioControls({ menu = false, inline = false }: { menu?: boolean; inline?: boolean }) {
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
    <ToolbarPopover label="Audio settings" icon={<Speaker size={menu ? 18 : 16} />} menu={menu}
      onOpen={() => soundEngine.start()}>
      {channels}
    </ToolbarPopover>
  );
}
