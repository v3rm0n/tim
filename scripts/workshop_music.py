# /// script
# dependencies = ["numpy==2.6.0", "scipy==1.18.1"]
# ///
"""Render 'Loose Screws' with uv run scripts/workshop_music.py and ffmpeg."""
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal

RATE = 44100
BEAT = 60 / 108
rng = np.random.default_rng(42)

# Each line is a bar of swung eighths. A dot leaves space, a dash holds a note.
# Bass pair, comping voicing, tune. MIDI pitches, middle C = 60.
THEME = [
    (36, 43, [52, 57, 62], "64 . . 67 69 - 62 64"),
    (45, 40, [55, 61, 64], "67 - 64 . . . 61 ."),
    (38, 45, [53, 60, 64], "62 . . 65 69 - 72 69"),
    (43, 38, [53, 59, 64], "71 - - . 67 . . ."),
    (40, 47, [56, 59, 62], "64 . . 68 71 . 76 74"),
    (45, 40, [55, 60, 64], "72 - 69 . 64 . . 67"),
    (41, 42, [57, 60, 64], "69 - 67 64 66 . 69 ."),
    (43, 35, [53, 59, 62], "67 - - . . 62 63 64"),
]
BRIDGE = [
    (41, 48, [57, 60, 64], ". 72 69 - . 64 65 ."),
    (41, 46, [56, 60, 63], "68 - - 65 63 . . ."),
    (40, 43, [55, 60, 64], ". 67 64 - . 60 62 ."),
    (45, 40, [55, 61, 64], "64 . 67 . 73 - 69 ."),
    (38, 45, [53, 60, 64], "72 - 69 . 65 - 64 62"),
    (43, 47, [53, 59, 64], "59 - . 62 67 - 69 ."),
    (36, 40, [55, 60, 64], "64 - - . . . . ."),
    (45, 37, [55, 61, 64], ". . . 64 67 . 69 70"),
]
BREAK = [
    (38, 45, [53, 60, 64], "69 . 65 . . . . ."),
    (43, 38, [53, 59, 64], ". . . 62 64 . 59 ."),
    (36, 43, [52, 59, 62], "60 . . 64 67 . . ."),
    (35, 40, [56, 62, 64], ". . . . 68 - 71 ."),
    (33, 40, [55, 60, 64], "72 . . . 64 . . 60"),
    (38, 42, [54, 60, 64], "62 - . . 66 . . ."),
    (43, 38, [53, 59, 64], ". 65 64 62 . . 59 ."),
    (43, 35, [53, 59, 62], "62 . . . . . . ."),
]
CODA = [
    (41, 48, [57, 60, 64], "72 - . 69 65 . . 64"),
    (46, 41, [56, 62, 65], "62 . 65 . 68 - . ."),
    (40, 43, [55, 60, 64], "67 . . 64 60 . . ."),
    (45, 40, [55, 61, 64], ". . 61 64 69 . . 67"),
    (38, 45, [53, 60, 64], "65 - . . 62 . 64 65"),
    (43, 38, [53, 59, 64], "59 - . 62 67 . . ."),
    (36, 43, [52, 57, 62], "64 . 60 - . . . ."),
    (43, 35, [53, 59, 62], ". . . . . 59 62 ."),
]
score = THEME + BRIDGE + BREAK + THEME + CODA
mix = np.zeros((round(len(score) * 4 * BEAT * RATE), 2))


def stamp(beat, wave, pan, level):
    # Wrap tails (and early attacks) across the loop boundary.
    start = round((beat * BEAT + rng.normal(0, .004)) * RATE) % len(mix)
    stereo = wave[:, None] * np.sqrt([1 - pan, 1 + pan]) * level * rng.uniform(.91, 1.06)
    first = min(len(wave), len(mix) - start)
    mix[start:start + first] += stereo[:first]
    mix[:len(wave) - first] += stereo[first:]


def note(voice, beat, pitch, length, volume, pan):
    hold = length * BEAT
    t = np.arange(round((hold + .36) * RATE)) / RATE
    phase = 2 * np.pi * 440 * 2 ** ((pitch - 69) / 12) * t
    attack, release = .003, .044
    sin, exp = np.sin, np.exp
    if voice == 'bass':
        phase += .14 * (1 - exp(-80*t))
        wave = (sin(phase) + .58*sin(2*phase)*exp(-3*t) + .36*sin(3*phase)*exp(-6*t)
                + .23*sin(5*phase)*exp(-16*t)) * exp(-2.6*t)
        attack = .008
    elif voice == 'keys':
        # A soft electric piano with a short, bright tine attack.
        wave = sin(phase + .58*exp(-9*t)*sin(2*phase)) * exp(-3*t)
        wave += .26*sin(phase*1.996)*exp(-6*t)
        release = .07
    elif voice == 'reed':
        phase += .054*sin(33*t) - .46*(1-exp(-36*t))
        wave = (sin(phase) + .33*sin(3*phase) + .09*sin(2*phase)
                + .08*sin(5*phase)) * (.68 + .32*exp(-5*t))
        attack = .023
    else:  # tuned wood blocks
        wave = sin(phase)*exp(-4.8*t) + .28*sin(phase*3.97)*exp(-23*t)
        wave += .11*sin(phase*8.18)*exp(-50*t)
        release = .085
    env = (1 - exp(-t/attack)) * exp(-np.maximum(t-hold, 0)/release)
    stamp(beat, wave * env, pan, volume)


def brush(beat, level, decay, pan):
    t = np.arange(round(RATE * 7 / decay)) / RATE
    noise = signal.sosfilt(signal.butter(2, [2600, 9000], 'bandpass', fs=RATE, output='sos'),
                           rng.normal(size=len(t)))
    stamp(beat, noise * np.exp(-decay*t) * (1-np.exp(-1500*t)), pan, level)


def swing(step):
    return step // 2 + .61 * (step % 2)


for i, (root, fifth, chord, tune) in enumerate(score):
    bar, section = i * 4, i // 8
    sparse = section == 2 or i >= 38
    note('bass', bar, root, .72, .53, 0)
    if i != 23:
        note('bass', bar + 2, fifth, .53, .41, 0)
    if i % 4 == 3 and not sparse:
        target = score[(i + 1) % len(score)][0]
        note('bass', bar + 3.61, target - 1, .27, .29, 0)
    comp = [1.61] if sparse else ([.61, 2.61] if i % 4 == 1 else [1, 3])
    for offset in comp:
        for j, pitch in enumerate(chord):
            if i % 8 == 6 and section in (0, 3) and offset == 3:
                pitch = [57, 60, 63][j]
            note('keys', bar + offset + .017*j, pitch, .64 if sparse else .27, .118, -.36)
    lead = ['wood', 'reed', 'keys', 'reed', 'wood'][section]
    steps = tune.split()
    assert len(steps) == 8
    for j, token in enumerate(steps):
        if not token.isdigit():
            continue
        end = j + 1
        while end < 8 and steps[end] == '-':
            end += 1
        duration = swing(end) - swing(j)
        start = bar + swing(j)
        level = .285 if lead == 'reed' else .43
        note(lead, start, int(token), duration * .76, level * (.82 if j % 2 else 1), .12)
        if section == 3 and j == 0:
            note('wood', start, int(token) + 12, .29, .115, -.38)
    if not sparse:
        for j in range(4):
            brush(bar + j, .029 if j % 2 else .018, 29 if j % 2 else 56, .42)
        if i % 2 == 0:
            brush(bar + 2.61, .016, 70, .42)
    if i in (1, 3, 9, 14, 16, 18, 21, 23, 25, 27, 33, 38):
        # A small offstage answer in the gaps.
        for j, pitch in enumerate(reversed(chord)):
            note('wood', bar + swing(5+j), pitch + 12, .26, .155, -.54)

# Short stereo room. Circular convolution keeps the reverb continuous.
for ch in range(2):
    t = np.arange(RATE) / RATE
    impulse = rng.normal(size=len(t)) * np.exp(-8*t) * (t > .021)
    impulse *= .16 / np.linalg.norm(impulse)
    impulse[0] = 1
    mix[:, ch] = np.fft.irfft(np.fft.rfft(mix[:, ch]) * np.fft.rfft(impulse, len(mix)))

mix = np.tanh(mix * .94) * .56
out = Path(__file__).resolve().parents[1] / 'src/audio/loose-screws.mp3'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                '-ac', '2', '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '128k',
                '-metadata', 'title=Loose Screws', '-metadata', 'album=The Indirect Method',
                str(out)], input=mix.astype('<f4').tobytes(), check=True)
