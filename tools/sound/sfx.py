"""Synthesises original sound effects (no samples, no third-party rights) as 44.1 kHz WAV."""
import math
import random
import struct
import sys
import wave

SR = 44100
random.seed(7)


def write(path, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    scale = 0.85 / peak
    with wave.open(path, 'w') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(s * scale * 32767)) for s in samples))


def buf(seconds):
    return [0.0] * int(SR * seconds)


def add_partial(out, start, freq, amp, decay, attack=0.004, detune=0.0):
    s0 = int(start * SR)
    for i in range(s0, len(out)):
        t = (i - s0) / SR
        env = min(1.0, t / attack) * math.exp(-t / decay)
        if env < 1e-4 and t > attack:
            break
        out[i] += amp * env * math.sin(2 * math.pi * freq * t + detune * math.sin(2 * math.pi * 2.3 * t))


def add_noise(out, start, length, amp, decay, lowpass=0.5):
    s0 = int(start * SR)
    prev = 0.0
    for i in range(s0, min(len(out), s0 + int(length * SR))):
        t = (i - s0) / SR
        n = random.uniform(-1, 1)
        prev = prev + lowpass * (n - prev)
        out[i] += amp * prev * math.exp(-t / decay)


def temple_bell():
    """A brass ghanta: inharmonic partials with a slow beat, long ring."""
    out = buf(3.6)
    base = 523.0
    for ratio, amp, decay in [(0.5, 0.35, 1.6), (1.0, 1.0, 1.4), (1.19, 0.5, 1.1), (2.0, 0.55, 0.9),
                              (2.76, 0.4, 0.7), (4.07, 0.25, 0.45), (5.4, 0.18, 0.3), (8.9, 0.08, 0.15)]:
        add_partial(out, 0, base * ratio, amp, decay, attack=0.002)
        add_partial(out, 0, base * ratio * 1.003, amp * 0.5, decay, attack=0.002)
    add_noise(out, 0, 0.03, 0.6, 0.008, lowpass=0.9)
    return out


def wooden_bead():
    """A rudraksha bead clicking against the next one."""
    out = buf(0.12)
    add_partial(out, 0, 1850, 0.8, 0.018, attack=0.0008)
    add_partial(out, 0, 3150, 0.45, 0.010, attack=0.0008)
    add_partial(out, 0, 620, 0.35, 0.025, attack=0.001)
    add_noise(out, 0, 0.015, 0.5, 0.004, lowpass=0.7)
    return out


def card_flip():
    """A playing card snapped over: airy swish then a soft paper tap."""
    out = buf(0.28)
    s0 = 0
    prev = 0.0
    for i in range(int(0.16 * SR)):
        t = i / SR
        env = math.sin(math.pi * t / 0.16) ** 2
        prev += 0.25 * (random.uniform(-1, 1) - prev)
        out[s0 + i] += 0.6 * env * prev
    add_noise(out, 0.15, 0.04, 0.9, 0.010, lowpass=0.6)
    add_partial(out, 0.15, 180, 0.4, 0.02, attack=0.001)
    return out


def riffle_shuffle():
    """Two halves riffled together: a quickening run of card clicks, then the bridge."""
    out = buf(1.0)
    t = 0.02
    gap = 0.045
    while t < 0.7:
        add_noise(out, t, 0.012, random.uniform(0.6, 1.0), 0.003, lowpass=0.75)
        add_partial(out, t, random.uniform(2200, 2800), 0.12, 0.006, attack=0.0005)
        t += gap
        gap = max(0.012, gap * 0.9)
    add_noise(out, 0.72, 0.25, 0.5, 0.08, lowpass=0.2)
    return out


def crystal_chime():
    """A small crystal bowl: bright bell partials with shimmer, for a revealed card."""
    out = buf(2.2)
    for k, (f, a, d) in enumerate([(1568, 1.0, 0.9), (2349, 0.6, 0.7), (3136, 0.45, 0.55),
                                    (4699, 0.25, 0.35), (6272, 0.12, 0.2)]):
        add_partial(out, 0.0, f, a, d, attack=0.003, detune=0.6)
        add_partial(out, 0.09, f * 1.335, a * 0.5, d * 0.8, attack=0.003, detune=0.6)
    return out


def water_drop():
    """A drop falling into water: a pitch that sweeps up (the classic plink) and a small splash."""
    out = buf(0.35)
    for i in range(int(0.12 * SR)):
        t = i / SR
        f = 700 + 1700 * (t / 0.12) ** 1.6
        out[i] += 0.9 * math.exp(-t / 0.05) * math.sin(2 * math.pi * f * t)
    add_noise(out, 0.0, 0.06, 0.25, 0.015, lowpass=0.5)
    add_partial(out, 0.09, 1300, 0.15, 0.08)
    return out


def gulp():
    """Water poured into a glass: a quick run of rising bloops."""
    out = buf(0.7)
    t = 0.0
    k = 0
    while t < 0.5:
        f0 = 300 + k * 55
        for i in range(int(0.07 * SR)):
            s = int((t) * SR) + i
            if s >= len(out):
                break
            tt = i / SR
            f = f0 + 900 * tt / 0.07
            out[s] += 0.6 * math.exp(-tt / 0.03) * math.sin(2 * math.pi * f * tt)
        t += 0.06 + random.uniform(0, 0.02)
        k += 1
    add_noise(out, 0.0, 0.55, 0.12, 0.3, lowpass=0.3)
    return out


def bubble_pop():
    """A single bubble popping at the surface."""
    out = buf(0.15)
    for i in range(int(0.08 * SR)):
        t = i / SR
        f = 900 + 2600 * (t / 0.08)
        out[i] += math.exp(-t / 0.025) * math.sin(2 * math.pi * f * t)
    return out


def water_fanfare():
    """Goal reached: a rising arpeggio of water-glass chimes with drops between."""
    out = buf(2.0)
    notes = [784, 988, 1175, 1568]
    for k, f in enumerate(notes):
        start = k * 0.13
        add_partial(out, start, f, 1.0, 0.7, attack=0.003, detune=0.4)
        add_partial(out, start, f * 2.01, 0.35, 0.4, attack=0.003)
        add_partial(out, start, f * 3.02, 0.12, 0.25, attack=0.003)
    add_partial(out, 0.55, 2093, 0.6, 1.1, attack=0.003, detune=0.8)
    return out


def fridge_door():
    """A fridge door unsealing: soft suction, a padded thunk, then the faint hum of the motor."""
    out = buf(0.9)
    add_noise(out, 0.0, 0.12, 0.35, 0.05, lowpass=0.15)
    add_partial(out, 0.1, 95, 0.9, 0.08, attack=0.002)
    add_partial(out, 0.1, 190, 0.35, 0.05, attack=0.002)
    add_noise(out, 0.1, 0.05, 0.4, 0.015, lowpass=0.35)
    for i in range(int(0.2 * SR), int(0.85 * SR)):
        t = i / SR
        env = min(1, (t - 0.2) / 0.15) * max(0, (0.85 - t) / 0.4)
        out[i] += 0.07 * env * (math.sin(2 * math.pi * 60 * t) + 0.5 * math.sin(2 * math.pi * 120 * t))
    return out


def crunch():
    """A bite into something crisp: two short crackly bursts."""
    out = buf(0.4)
    for start in (0.0, 0.16):
        t = start
        while t < start + 0.1:
            add_noise(out, t, 0.008, random.uniform(0.4, 1.0), 0.003, lowpass=0.85)
            t += random.uniform(0.004, 0.012)
        add_partial(out, start, 160, 0.25, 0.03)
    return out


def trash():
    """Food into the bin: a pedal-bin lid clank and a dull thud."""
    out = buf(0.6)
    add_partial(out, 0.0, 820, 0.5, 0.09, attack=0.001)
    add_partial(out, 0.0, 1270, 0.35, 0.06, attack=0.001)
    add_partial(out, 0.0, 2050, 0.2, 0.04, attack=0.001)
    add_noise(out, 0.0, 0.03, 0.4, 0.01, lowpass=0.8)
    add_partial(out, 0.18, 85, 0.9, 0.09, attack=0.003)
    add_noise(out, 0.18, 0.08, 0.35, 0.03, lowpass=0.2)
    return out


def magnet_click():
    """A fridge magnet snapping onto the door."""
    out = buf(0.12)
    add_noise(out, 0.0, 0.006, 1.0, 0.0015, lowpass=0.95)
    add_partial(out, 0.0, 2600, 0.5, 0.012, attack=0.0005)
    add_partial(out, 0.0, 420, 0.4, 0.02, attack=0.0005)
    return out


def marimba(notes=(523, 659, 784, 1047), step=0.11):
    """A rising marimba run: warm wooden bars for saving food from the bin."""
    out = buf(1.6)
    for k, f in enumerate(notes):
        start = k * step
        add_partial(out, start, f, 1.0, 0.35, attack=0.002)
        add_partial(out, start, f * 4.0, 0.25, 0.06, attack=0.001)
        add_partial(out, start, f * 10.0, 0.08, 0.02, attack=0.001)
    add_partial(out, len(notes) * step, notes[-1] * 1.5, 0.6, 0.5, attack=0.002)
    return out


def ka_ching():
    """An old cash register: the drawer's mechanical clunk, then a bright bell."""
    out = buf(1.2)
    add_noise(out, 0.0, 0.05, 0.7, 0.012, lowpass=0.6)
    add_partial(out, 0.0, 140, 0.6, 0.05, attack=0.001)
    add_noise(out, 0.07, 0.04, 0.5, 0.01, lowpass=0.7)
    for f, a, d in [(2637, 1.0, 0.6), (3136, 0.7, 0.5), (5274, 0.3, 0.3), (6272, 0.15, 0.2)]:
        add_partial(out, 0.12, f, a, d, attack=0.002, detune=0.5)
    return out


def printer():
    """A thermal receipt printer: a quick buzzing feed in short bursts and the tear."""
    out = buf(1.0)
    for k in range(6):
        start = 0.02 + k * 0.11
        for i in range(int(0.08 * SR)):
            t = i / SR
            s0 = int(start * SR) + i
            out[s0] += 0.35 * math.sin(2 * math.pi * 900 * t) * (1 if (i // 40) % 2 == 0 else 0.4) * math.exp(-t / 0.2)
        add_noise(out, start, 0.08, 0.15, 0.06, lowpass=0.5)
    add_noise(out, 0.72, 0.12, 0.8, 0.04, lowpass=0.9)
    return out


def coin():
    """A coin dropped onto a counter: a metallic ping and a short wobble."""
    out = buf(0.8)
    for f, a, d in [(3520, 1.0, 0.25), (4980, 0.5, 0.18), (7040, 0.25, 0.1)]:
        add_partial(out, 0.0, f, a, d, attack=0.001)
    for k, start in enumerate([0.16, 0.26, 0.32, 0.36]):
        add_partial(out, start, 3520, 0.35 / (k + 1), 0.05, attack=0.001)
    return out


def chalk():
    """Chalk on a blackboard: two short dry strokes."""
    out = buf(0.4)
    for start, length in ((0.0, 0.12), (0.17, 0.16)):
        prev = 0.0
        for i in range(int(length * SR)):
            t = i / SR
            env = math.sin(math.pi * t / length) ** 0.6
            n = random.uniform(-1, 1) * (0.6 + 0.4 * math.sin(2 * math.pi * 38 * t))
            prev += 0.55 * (n - prev)
            out[int(start * SR) + i] += 0.7 * env * prev
    return out


def school_bell():
    """A small school hand bell, rung twice."""
    out = buf(1.6)
    for start in (0.0, 0.32):
        for ratio, amp, decay in [(1.0, 1.0, 0.6), (2.32, 0.5, 0.4), (3.95, 0.3, 0.25), (5.4, 0.15, 0.15)]:
            add_partial(out, start, 1175 * ratio, amp, decay, attack=0.002, detune=0.4)
    return out


def knife_chop():
    """A knife chopping on a wooden board: a woody knock with a crisp edge."""
    out = buf(0.2)
    add_partial(out, 0.0, 240, 0.8, 0.03, attack=0.0008)
    add_partial(out, 0.0, 510, 0.4, 0.02, attack=0.0008)
    add_noise(out, 0.0, 0.02, 0.6, 0.005, lowpass=0.8)
    return out


def sizzle():
    """Food hitting a hot pan: a hiss that swells then settles, with little pops."""
    out = buf(1.4)
    prev = 0.0
    for i in range(len(out)):
        t = i / SR
        env = min(1, t / 0.08) * math.exp(-t / 0.7)
        prev += 0.9 * (random.uniform(-1, 1) - prev)
        out[i] += 0.5 * env * (prev - 0.6 * random.uniform(-1, 1) * 0.3)
    for k in range(14):
        add_noise(out, random.uniform(0.05, 1.1), 0.006, random.uniform(0.3, 0.8), 0.002, lowpass=0.9)
    add_partial(out, 0.9, 1760, 0.35, 0.5, attack=0.003)
    return out


SOUNDS = {
    'bell': temple_bell,
    'bead': wooden_bead,
    'flip': card_flip,
    'shuffle': riffle_shuffle,
    'chime': crystal_chime,
    'drop': water_drop,
    'gulp': gulp,
    'bubble': bubble_pop,
    'fanfare': water_fanfare,
    'door': fridge_door,
    'crunch': crunch,
    'trash': trash,
    'magnet': magnet_click,
    'marimba': marimba,
    'kaching': ka_ching,
    'printer': printer,
    'coin': coin,
    'chalk': chalk,
    'bell2': school_bell,
    'chop': knife_chop,
    'sizzle': sizzle,
}

if __name__ == '__main__':
    out_dir = sys.argv[1]
    for name in sys.argv[2:]:
        write(f'{out_dir}/{name}.wav', SOUNDS[name]())
        print('wrote', name)
