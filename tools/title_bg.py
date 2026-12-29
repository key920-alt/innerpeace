# 타이틀 배경: 잃어버린 세계 (해질녘 · 떠있는 섬 · 폐허의 성 · 안개 · 숲)
import math, random, numpy as np
from PIL import Image, ImageDraw
W, H = 180, 390
B = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]) / 16
hx = lambda s: tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
YY, XX = np.mgrid[0:H, 0:W]
r = random.Random(7)
a = np.zeros((H, W, 3), np.uint8)

def grad(mask, ramp, t, dith=1.0):
    v = np.clip(t, 0, .999) * len(ramp)
    i = np.clip(np.floor(v + (B[YY % 4, XX % 4] - .5) * dith), 0, len(ramp) - 1).astype(int)
    a[mask] = np.array([hx(c) for c in ramp], np.uint8)[i][mask]

def poly_mask(pts):
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0

def ridge(y0, amp, seed, freq=(1, 2.3, 5.1)):
    rr = random.Random(seed); ph = [rr.random() * 6 for _ in freq]
    return [(x, y0 - sum(amp / (k + 1) * (0.5 + 0.5 * math.sin(x / W * math.pi * 2 * f + p)) for k, (f, p) in enumerate(zip(freq, ph)))) for x in range(-2, W + 3)]

# 1) 하늘
sky = ['#0a0d26', '#141436', '#211a48', '#33205a', '#4c2866', '#6e3470', '#9a4472', '#c45a6e', '#e27c66', '#f4a466', '#ffcf7a']
grad(YY < 240, sky, (YY / 205.0) ** 1.35)
# 별
for _ in range(90):
    x, y = r.randrange(W), r.randrange(0, 120)
    c = r.choice(['#ffffff', '#cfd8ff', '#ffe6b0', '#9fb0ff'])
    a[y, x] = hx(c)
    if r.random() < .12 and 1 < x < W - 2 and y > 1:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): a[y + dy, x + dx] = hx('#6a70b0')
# 커다란 달 (테두리 고리)
cx, cy, R = 152, 40, 18
d = (XX - cx) ** 2 + (YY - cy) ** 2
moon = d <= R * R
grad(moon, ['#8a6aa8', '#b490c4', '#dcc0e0', '#fff0f0'], np.clip(1 - ((XX - cx + 9) ** 2 + (YY - cy + 9) ** 2) / (2.6 * R * R), 0, 1))
for (px, py, pr) in ((145, 37, 3), (158, 47, 3), (154, 32, 2), (147, 48, 2)):
    m = (XX - px) ** 2 + (YY - py) ** 2 <= pr * pr
    a[m & moon] = (a[m & moon] * .82).astype(np.uint8)
glow = (d > R * R) & (d < (R + 5) ** 2)
a[glow] = np.clip(a[glow].astype(int) + 22, 0, 255).astype(np.uint8)

# 2) 떠 있는 섬 (폭포)
def island(x0, y0, w, h, seed, fall=True):
    rr = random.Random(seed)
    top = [(x0 + i, y0 - rr.randint(0, 1)) for i in range(0, w + 1, 2)]
    bot = [(x0 + w - i, y0 + 3 + int(h * math.sin(math.pi * i / w) ** .7) + rr.randint(0, 2)) for i in range(0, w + 1, 2)]
    m = poly_mask(top + bot)
    grad(m, ['#2a1a3a', '#3e2450', '#5a3060', '#7a3e66'], (YY - y0) / (h + 3) * .9 + (XX - x0) / w * .2, .9)
    g = m & (YY <= y0 + 2)
    grad(g, ['#1e3a3a', '#2a5040', '#3e6a48'], (XX - x0) / w, .8)
    for i in range(0, w, 3):  # 작은 나무
        if rr.random() < .55:
            tx = x0 + i; th = rr.randint(3, 6)
            for k in range(th): a[max(0, y0 - k), min(W - 1, tx)] = hx('#1a2e30' if k < th - 1 else '#2e5a48')
    if fall:
        fx = x0 + w // 2 + rr.randint(-3, 3)
        for y in range(y0 + 2, min(H, y0 + h + 34)):
            al = max(0, 1 - (y - y0) / (h + 34))
            for dx in (0, 1):
                c = np.array(hx('#bfe6ff')) * al + a[y, fx + dx] * (1 - al)
                a[y, fx + dx] = c.astype(np.uint8)
island(14, 92, 30, 13, 3)
island(118, 128, 22, 9, 5, False)
island(64, 150, 14, 6, 9, False)

# 3) 먼 산맥 3겹
for y0, amp, seed, ramp in ((200, 46, 11, ['#3a2050', '#4a2860', '#5c3068']),
                            (214, 34, 12, ['#2a1840', '#341e4c', '#422658']),
                            (232, 26, 13, ['#1c1230', '#24163a', '#2e1c46'])):
    pts = ridge(y0, amp, seed) + [(W + 3, H), (-2, H)]
    m = poly_mask(pts)
    grad(m, ramp, np.clip((YY - (y0 - amp)) / (amp * 1.6), 0, 1) * .8 + (XX / W) * .2, .9)
    # 능선 하이라이트 (석양 쪽)
    top = m & ~np.roll(m, 1, 0)
    a[top] = np.clip(a[top].astype(int) + np.array([40, 18, 10]), 0, 255).astype(np.uint8)

# 4) 폐허의 성 (실루엣 + 금빛 창)
def castle(cx, base):
    sil = '#120c22'; win = ['#ffcf7a', '#ff9a4a']
    d = ImageDraw.Draw(img := Image.fromarray(a))
    parts = [(-22, -18, -12, 0), (-12, -26, 12, 0), (12, -18, 22, 0), (-4, -40, 4, -26), (-20, -24, -14, -18), (14, -22, 20, -18)]
    for x1, y1, x2, y2 in parts: d.rectangle((cx + x1, base + y1, cx + x2, base + y2), fill=sil)
    for x1, x2, y in ((-22, -12, -18), (-12, 12, -26), (12, 22, -18)):
        for xx in range(cx + x1, cx + x2 + 1, 3): d.rectangle((xx, base + y - 2, xx + 1, base + y - 1), fill=sil)
    d.polygon([(cx - 5, base - 40), (cx, base - 50), (cx + 5, base - 40)], fill=sil)
    d.polygon([(cx - 21, base - 24), (cx - 17, base - 31), (cx - 13, base - 24)], fill=sil)
    d.polygon([(cx + 13, base - 22), (cx + 17, base - 28), (cx + 21, base - 22)], fill=sil)
    for wx, wy in ((-1, -36), (-7, -20), (5, -20), (-1, -14), (-18, -12), (16, -12), (-8, -8), (6, -8)):
        d.rectangle((cx + wx, base + wy, cx + wx + 1, base + wy + 2), fill=win[0]); d.point((cx + wx, base + wy + 2), fill=win[1])
    d.rectangle((cx - 3, base - 6, cx + 3, base), fill='#2a1630')
    return np.array(img)
a = castle(146, 238)
# 성 주변 빛 번짐
gd = np.sqrt((XX - 146) ** 2 / 900 + (YY - 224) ** 2 / 400)
gl = (gd < 1) & (B[YY % 4, XX % 4] < (1 - gd) * 1.2)
a[gl] = np.clip(a[gl].astype(int) + np.array([18, 8, 0]), 0, 255).astype(np.uint8)

# 5) 안개 띠
for y0, alpha in ((222, .35), (246, .45)):
    for y in range(y0 - 8, y0 + 8):
        for x in range(W):
            t = (1 - abs(y - y0) / 8) * alpha * (0.6 + 0.4 * math.sin(x / 13 + y0))
            if (B[y % 4, x % 4]) < t * 1.6:
                a[y, x] = (a[y, x] * (1 - t) + np.array(hx('#b8a0d0')) * t).astype(np.uint8)

# 6) 아래쪽 숲 (드래곤라이더 방식 나무) + 빛나는 강
img = Image.fromarray(a); d = ImageDraw.Draw(img)
d.rectangle((0, 250, W, H), fill='#0a0f1e')
rx = lambda y: 92 + 30 * math.sin(y / 34) + 10 * math.sin(y / 13 + 1)
for ww, c in ((15, '#0c2244'), (11, '#14385e'), (6, '#1e5a84')):
    for y in range(252, H): d.line((rx(y) - ww, y, rx(y) + ww, y), fill=c)
for _ in range(60):
    y = r.randrange(255, H); x = rx(y) + r.randint(-9, 6); d.line((x, y, x + r.randint(2, 4), y), fill='#4a9ac0')
def tree(x, y, q, cs):
    d.ellipse((x - q + 2, y - q + 4, x + q + 2, y + q + 4), fill=cs[0]); d.ellipse((x - q, y - q, x + q, y + q), fill=cs[1])
    d.ellipse((x - q + 1, y - q, x + q - 3, y + q - 4), fill=cs[2]); d.ellipse((x - q + 3, y - q + 1, x + 1, y - 1), fill=cs[3])
T = sorted((r.randrange(244, H + 10), r.randrange(-6, W + 6), r.randint(7, 13)) for _ in range(170))
for y, x, q in T:
    if abs(x - rx(y)) > q + 12:
        dk = min(1, max(0, (y - 244) / 60))
        cs = ['#070b18', '#10203a', '#16304a', '#1f4458'] if dk > .4 else ['#120c24', '#22184a', '#2c2058', '#3a2a66']
        tree(x, y, q, cs)
a = np.array(img)
# 7) 반딧불 · 반짝이
for _ in range(40):
    y = r.randrange(200, H - 4); x = r.randrange(2, W - 2)
    c = r.choice(['#ffd66a', '#7affc8', '#c8a0ff', '#7ee0ff'])
    a[y, x] = hx(c); a[y - 1, x] = hx('#ffffff')
    for dx in (-1, 1): a[y, x + dx] = (a[y, x + dx] * .5 + np.array(hx(c)) * .5).astype(np.uint8)
im = Image.fromarray(a).convert('P', palette=Image.ADAPTIVE, colors=48)
im.save('/home/claude/innerpeace/t_bg.png')
im.convert('RGB').resize((W * 3, H * 3), 0).save('/tmp/t_bg_big.png')
import os; print(os.path.getsize('/home/claude/innerpeace/t_bg.png'))
