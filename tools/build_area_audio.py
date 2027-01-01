"""Synthesises the sounds of the harbour and the hills from nothing but noise and sine waves (our own work, no samples).
usage: python3 tools/build_area_audio.py  -> public/assets/audio/{amb_water,amb_cicada,shiphorn,hooves}.mp3 and index.json"""
import json, os, subprocess, numpy as np
SR, OUT = 44100, 'public/assets/audio'; R = np.random.default_rng(1996)
def band(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.standard_normal(n)); s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6); x = np.fft.irfft(s, n); return x / np.abs(x).max()
def save(name, x, db=-20):
    x = x / np.sqrt((x ** 2).mean()) * 10 ** (db / 20); x = np.tanh(x * 1.2) / 1.2; subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '72k', f'{OUT}/{name}.mp3'], input=x.astype('<f4').tobytes(), check=True)
def water():
    n = SR * 24; t = np.arange(n) / SR; low = band(n, 60, 420) * 0.5; x = low * (0.6 + 0.4 * np.sin(2 * np.pi * t * 3 / 24))
    for _ in range(46):  # single laps against stone: a soft swell, then a few drops
        a, L = R.integers(0, n), int(SR * R.uniform(0.7, 1.9)); e = np.sin(np.linspace(0, np.pi, L)) ** 2 * np.exp(-np.linspace(0, 2.5, L)); w = band(L, R.uniform(200, 500), R.uniform(1200, 3200)) * e * R.uniform(0.4, 1.3); x[(a + np.arange(L)) % n] += w
        for _ in range(R.integers(1, 5)): m = int(SR * 0.06); q = np.arange(m) / SR; f0 = R.uniform(420, 1100); x[(a + int(L * R.uniform(0.3, 0.9)) + np.arange(m)) % n] += np.sin(2 * np.pi * (f0 * q + 2600 * q * q)) * np.exp(-q * 70) * R.uniform(0.05, 0.16)
    return x
def cicada():
    n = SR * 20; t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(7):
        f, rate = R.uniform(4200, 7200), round(R.uniform(90, 190)); cyc = R.integers(2, 6); puls = np.clip(np.sin(2 * np.pi * rate * t), 0, 1) ** 2; sw = np.clip(np.sin(2 * np.pi * (cyc * t / 20 + R.random())) * 1.4 + 0.5, 0, 1); x += band(n, f * 0.93, f * 1.07) * puls * sw * R.uniform(0.3, 1)
    return x + band(n, 1500, 9000) * 0.03
def horn():
    n = int(SR * 3.4); t = np.arange(n) / SR; e = np.clip(t / 0.18, 0, 1) * np.clip((2.5 - t) / 0.35, 0, 1); x = sum(np.sin(2 * np.pi * f * k * t + 0.3 * np.sin(2 * np.pi * 5.1 * t)) / k ** 1.25 for f in (146.8, 184.9, 220.3) for k in range(1, 9)) * e; x += band(n, 300, 2500) * 0.25 * e; y = x.copy()
    for d, g in ((0.31, 0.22), (0.74, 0.14), (1.2, 0.08)): k = int(d * SR); y[k:] += x[:-k] * g  # the other shore answers
    return y
def hooves():
    n = SR * 8; x = band(n, 50, 260) * 0.05  # eight horses, each four beats to the stride, on turf
    for h in range(8):
        st = 8 / R.integers(17, 20); o = R.random() * st
        for k in range(int(round(8 / st))):
            for b in (0, 0.13, 0.25, 0.4):
                a = int(((k * st + o + b * st * 1.15 + R.normal(0, 0.006)) % 8) * SR); m = int(SR * 0.13); q = np.arange(m) / SR; x[(a + np.arange(m)) % n] += (np.sin(2 * np.pi * (R.uniform(58, 84) * q - 90 * q * q)) * np.exp(-q * 34) + band(m, 180, 1100) * np.exp(-q * 60) * 0.5) * R.uniform(0.5, 1)
    return x
save('amb_water', water()); save('amb_cicada', cicada(), -24); save('shiphorn', horn(), -19); save('hooves', hooves(), -19)
json.dump(sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3')), open(f'{OUT}/index.json', 'w'))
