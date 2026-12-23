"""The sound of the film, made here note by note: a low note for the one, a high one for the other, and at eight o'clock both in one chord."""
import os, numpy as np, wave
from scipy.signal import fftconvolve, butter, sosfilt
SR = 48000; DUR = 36.95; N = int(SR * DUR); L = 0.75; rng = np.random.default_rng(4); dry = np.zeros((N + SR * 4, 2)); wet = np.zeros_like(dry)
f = lambda n: 440 * 2 ** ((n - 69) / 12); NOTE = {k: i for i, k in enumerate('C C# D D# E F F# G G# A A# B'.split())}
def hz(s): return f(12 * (int(s[-1]) + 1) + NOTE[s[:-1]])
def put(x, at, pan=0., g=1., send=.5):
    i = int(at * SR); th = (pan + 1) * np.pi / 4; st = np.stack([x * np.cos(th), x * np.sin(th)], 1) * g * 1.2; j = min(len(dry), i + len(st)); dry[i:j] += st[:j - i]; wet[i:j] += st[:j - i] * send
def t_(d): return np.arange(int(SR * d)) / SR
def bell(note, d=2.6, bright=1.): # a small glass bell
    t = t_(d); w = hz(note) if isinstance(note, str) else note; x = sum(a * np.sin(2 * np.pi * w * r * t + p) * np.exp(-t / q) for r, a, q, p in ((1, 1, .95, 0), (2.003, .42 * bright, .55, .4), (3.01, .2 * bright, .3, 1.1), (4.17, .11 * bright, .17, .2), (6.8, .05 * bright, .07, 2))); return x * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .2)
def soft(note, d=3.2): # a rounder one, underneath
    t = t_(d); w = hz(note); return (np.sin(2 * np.pi * w * t) + .28 * np.sin(4 * np.pi * w * t) * np.exp(-t / .5)) * np.minimum(1, t / .012) * np.exp(-t / 1.1) * np.minimum(1, (d - t) / .3)
def thump(top=130, d=.5): # a seal pressed into wax
    t = t_(d); ph = 2 * np.pi * np.cumsum(46 + (top - 46) * np.exp(-t / .035)) / SR; n = sosfilt(butter(2, 900, fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .018); return np.sin(ph) * np.exp(-t / .12) + .5 * n
def tick(d=.06): t = t_(d); return sosfilt(butter(2, [1800, 5200], 'band', fs=SR, output='sos'), rng.standard_normal(len(t))) * np.exp(-t / .008)
def air(d, lo, hi, env): t = t_(d); return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.standard_normal(len(t))) * env(t / d)
PADS = []
def pad(notes, a, b, g, rise=1.2, fall=1.4): # held strings, far off
    g *= .36
    d = b - a; t = t_(d)
    for i, n in enumerate(notes):
        w = hz(n)
        for det, pan in ((-.13, -.6), (.11, .6), (0, 0)):
            ph = rng.random() * 6.28; vib = .0016 * np.sin(2 * np.pi * (.19 + .03 * i) * t + ph); x = sum(np.sin(2 * np.pi * w * 2 ** (det / 12 / 2) * k * t + k * vib * w + ph * k) / k ** 1.9 for k in range(1, 6)); e = np.minimum(1, t / rise) ** 1.6 * np.minimum(1, (d - t) / fall) ** 1.3; put(x * e, a, pan, g / len(notes) * (1 + .1 * np.sin(i)), .55)
# the ground under it all
pad(['D3', 'A3', 'E4'], 0, 4.6, .30); pad(['B2', 'F#3', 'D4', 'A4'], 3.4, 10.4, .27); pad(['G2', 'D3', 'B3', 'F#4'], 9.2, 14.0, .33); pad(['E3', 'B3', 'G4', 'D5'], 12.6, 18.4, .22); pad(['A2', 'E3', 'G3', 'D4'], 17.0, 22.9, .30, 1.6, .25)
pad(['D2', 'A2', 'F#3', 'C#4', 'E4', 'A4'], 22.72, 27.9, .62, .06, 2.2); pad(['G2', 'D3', 'B3', 'F#4', 'A4'], 26.4, 31.6, .34); pad(['D2', 'A2', 'F#3', 'E4', 'A4'], 30.4, 36.95, .42, 1.0, 2.0)
# the opening: his note and hers
for k, (n, p) in enumerate((('D4', -.55), ('A4', .55), ('D5', -.2), ('F#5', .4))): put(bell(n), .35 + .38 * k, p, .16)
def tap(at, pan=0): put(tick(), at, pan, .32, .3)
tap(3.35 + L); put(bell('F#5', 1.6), 3.37 + L, -.1, .09); tap(4.65 + L); put(bell('A5', 1.6), 4.67 + L, .1, .09)
def bloom(at, notes, pan=0, g=.13): [put(bell(n), at + .035 * i, pan + .25 * (-1) ** i, g * (.96 ** i)) for i, n in enumerate(notes)]
bloom(5.15 + L, ['D5', 'A5', 'F#5', 'D6'], -.1); tap(6.2 + L)
for i in range(14): put(bell(['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6'][i % 7] if i < 7 else ['E6', 'F#6', 'A6', 'B6', 'A6', 'B6', 'D7'][i - 7], .9), 6.27 + L + i * .043, -.4 + .06 * i, .028 + .003 * i)
put(bell('B4'), 6.85 + L, -.3, .16); put(air(.5, 2500, 9000, lambda u: np.exp(-u * 9)), 6.85 + L, .2, .045)
put(thump(140), 7.85 + L, -.25, .55, .25); put(soft('D3'), 7.86 + L, -.25, .22); put(bell('D5'), 7.87 + L, -.25, .1); tap(8.85 + L)
# the flight, from left to right
u0, u1 = 9.0 + L, 11.2 + L; d = u1 - u0; t = t_(d); wing = sosfilt(butter(2, [500, 2600], 'band', fs=SR, output='sos'), rng.standard_normal(len(t))) * (.55 + .45 * np.sin(2 * np.pi * 27 * t)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .8; pan = np.linspace(-.8, .8, len(t)); th = (pan + 1) * np.pi / 4; i0 = int(u0 * SR); st = np.stack([wing * np.cos(th), wing * np.sin(th)], 1) * .035; dry[i0:i0 + len(t)] += st; wet[i0:i0 + len(t)] += st * .6
for i, n in enumerate(['G4', 'B4', 'D5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'E6', 'D6', 'B5', 'A5']): put(bell(n, 2.0), 9.2 + L + i * .165, -.7 + 1.4 * i / 11, .075)
put(bell('E5'), 11.2 + L, .35, .17); put(bell('B5'), 11.34 + L, .35, .15); tap(12.5 + L, .1); put(bell('G5', 1.6), 12.52 + L, .2, .08); tap(14.1 + L, .1)
for i in range(8): put(bell(['E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'B6'][i], .8), 14.2 + L + i * .058, .1 + .05 * i, .024 + .004 * i)
bloom(14.7 + L, ['E5', 'B5', 'G5', 'E6'], .2); put(thump(165), 15.6 + L, .25, .5, .25); put(soft('A3'), 15.61 + L, .25, .2); put(bell('A5'), 15.62 + L, .25, .1)
# the two together, waiting: his note, her note, his, hers
for k, (n, p) in enumerate((('D4', -.6), ('A4', .6), ('D4', -.6), ('A4', .6))): put(bell(n), 16.7 + L + .42 * k, p, .1)
for i, s in enumerate((18, 19, 20, 21)): at = s + L; put(tick(), at, 0, .3, .4); put(bell('A5', 1.2), at, 0, .05 + .012 * i); put(thump(95), at, -.12, .24 + .05 * i, .15); put(thump(80), at + .2, .12, .17 + .04 * i, .15)
put(air(2.0, 1200, 9000, lambda u: u ** 3.2), 20 + L, 0, .06, .7)
for i in range(22): k = i / 21; put(bell(['A5', 'B5', 'D6', 'E6', 'G6', 'A6'][i % 6], .6), 21 + L + .97 * k ** .8, -.6 + 1.2 * (i % 2), .012 + .03 * k)
# eight o'clock
z = 22 + L; put(thump(110, .9), z, 0, .8, .35); put(soft('D2', 4), z, 0, .5); [put(bell(n, 4), z + .012 * i, p, .2) for i, (n, p) in enumerate((('D4', -.6), ('A4', .6), ('F#4', -.3), ('E5', .3), ('A5', 0), ('C#6', .15)))]; put(air(1.6, 3000, 12000, lambda u: np.exp(-u * 7)), z, 0, .09, .8)
for i in range(26): put(bell(['A6', 'F#6', 'E6', 'D6', 'B5', 'A5', 'F#5'][i % 7] if i % 3 else ['D7', 'B6', 'E7'][i % 9 // 3], 1.4), z + .12 + 1.7 * (i / 25) ** 1.25, rng.uniform(-.8, .8), .045 * (1 - i / 34))
for i, n in enumerate(('D5', 'F#5', 'A5')): put(bell(n), 22.98 + L + .16 * i, -.4 + .4 * i, .085)
for i, n in enumerate(('E5', 'A5', 'C#6', 'E6')): put(bell(n), 23.92 + L + .2 * i, .4 - .25 * i, .075)
# the stamps
tap(27.0 + L, -.3); put(thump(150), 27.1 + L, -.35, .55, .25); put(bell('D5'), 27.12 + L, -.35, .13); tap(28.05 + L, .3); put(thump(175), 28.15 + L, .35, .5, .25); put(bell('A5'), 28.17 + L, .35, .13)
# two cards into one, and into the book
put(air(.8, 900, 5000, lambda u: np.sin(np.pi * u) ** 2), 29.4 + L, 0, .03); m = 30.15 + L; [put(bell(n, 3), m + .01 * i, p, .15) for i, (n, p) in enumerate((('D4', -.5), ('A4', .5), ('F#5', 0), ('D6', 0)))]; put(thump(100, .7), m, 0, .4, .3)
for i, n in enumerate(('A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6')): put(bell(n, 1.3), 30.42 + L + i * .05, -.5 + .14 * i, .05)
put(bell('A5'), 31.35 + L, .3, .12); put(bell('D6'), 31.42 + L, .3, .1)
for i in range(10): put(bell(['D6', 'E6', 'F#6', 'A6', 'B6'][i % 5], .9), 31.75 + L + i * .1, -.7 + .15 * i, .02)
# the name
e = 33.72 + L; put(thump(100, .8), e, 0, .35, .4); [put(bell(n, 3.2), e + d0, p, g) for n, d0, p, g in (('D4', 0, -.6, .17), ('A4', .01, .6, .17), ('D5', .3, -.25, .12), ('F#5', .6, .25, .12), ('A5', .95, 0, .1), ('E6', 1.4, .1, .06))]
# the room it sounds in
n = int(SR * 3.1); t = np.arange(n) / SR; room = rng.standard_normal((n, 2)) * np.exp(-t / .62)[:, None]; room[:int(.018 * SR)] *= .15; room = np.stack([sosfilt(butter(1, [180, 5200], 'band', fs=SR, output='sos'), room[:, c]) for c in (0, 1)], 1); room /= np.sqrt((room ** 2).sum(0))
rev = np.stack([fftconvolve(wet[:, c], room[:, c])[:len(wet)] for c in (0, 1)], 1); x = (dry + 1.05 * rev)[:N]; x = np.stack([sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), x[:, c]) for c in (0, 1)], 1)
fade = np.ones(N); k = int(1.3 * SR); fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 1.2; fade[:int(.05 * SR)] = np.linspace(0, 1, int(.05 * SR)); x *= fade[:, None]; x = np.tanh(x / np.abs(x).max() * 1.5) ; x *= .84 / np.abs(x).max()
w = wave.open(os.environ['WORK'] + '/sound.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); r = [20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9) for a, b in ((0, 4), (4, 9), (9.7, 12), (12, 17), (18, 22.7), (22.7, 25), (25, 30), (30, 34), (34, 36.9))]; print('peak %.2f' % np.abs(x).max(), 'rms dB', [round(v, 1) for v in r])
