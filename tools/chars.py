# 캐릭터 2배 해상도 도트 (24x28, 게임에는 12x14 크기로 표시) — 명암 4단 + 1px 외곽선
import json, colorsys
from PIL import Image
G = {}
_AL = [
"..........OOOOO.....",
"........OOJJJHHOO...",
".......OJJHHHHHHHO..",
"......OJHHHHHHHHHhO.",
".....OJHHHhHHHHHHhhO",
".....OHHHhHHHHhHHHhO",
".....OHHhHhHHHhHhHhO",
".....OHhShhSSShSShhO",
"....OOhSSSSSSSSSSShO",
"....OSOSSSSEeSSEeSSO",
"....OSOSSSSEESSEESSO",
".....OOskSSSSSSSSksO",
"......OsSSSSSMSSSsO.",
".......OOssSSSssOO..",
"......OCUUUTTTKKCO..",
".....OCUUTTTKKTTTCO.",
"....OSCUTTKKTTTTTCOO",
"....OSCTKKTTTTTTTTCO",
"....OsOKTTTTTTTTTCO.",
".....OOyGYGGGGGGGyO.",
"......OCTTTTTTTTCO..",
"......OCCTTTTTTCCO..",
"......OPPPPOOPPPPO..",
"......OPpPPO.OPpPO..",
"......OPpPO..OPpPO..",
"......OBBBO..OBBBO..",
".....OBBbBO..OBBbBO.",
".....OOOOO...OOOOOO.",
]
_BOW = ["....", "....", "....", "....", "..OO", ".OWO", "ZOwO", "ZOWO", "ZOwO", "ZOWO", "ZOwO", "ZOWO", "ZOwO", "ZOWO", "ZOwO",
        "OSSO", "OSSO", "ZOwO", "ZOWO", "ZOwO", "ZOWO", "ZOwO", ".OWO", "..OO", "....", "....", "....", "...."]
G['archer'] = [l + r for l, r in zip(_AL, _BOW)]
_SL = _AL[:14] + [
"......OALLTTTTTALO..",
".....OALAUTTYTTTAaO.",
"....OSAaUUTYGYTTTaAO",
"....OSOTUTTTGTTTTCOO",
"....OsOTTTTTTTTTTCO.",
] + _AL[19:]
_BL = ["....", "....", "....", "....", "....", ".OO.", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLAO", "OLaO",
       "yYGy", "OSSO", "OKKO", "OKKO", ".yO.", ".OO.", "....", "....", "....", "....", "...."]
G['sword'] = [l + r for l, r in zip(_SL, _BL)]
G['fighter'] = [
"..........OOOOO.........",
"........OOJJJHHOO.......",
".......OJJHHHHHHHO......",
"......OJHHHHHHHHHhO.....",
".....ORRRRRRRRRRRRRO.O..",
".....OrrrrrrrrrrrrrOORO",
".....OHHhHhHHHhHhHhOORrO",
".....OHhShhSSShSShhO.OrO",
"....OOhSSSSSSSSSSShO..O.",
"....OSOSSSSEeSSEeSSO....",
"....OSOSSSSEESSEESSO....",
".....OOskSSSSSSSSksO....",
"......OsSSSSSMSSSsO.....",
".......OOssSSSssOO......",
"....OO.OUUUSSTTTO.OO....",
"...ORROOUUTSSTTTOORRO...",
"..ORRRRSUTTSTTTCSRRRRO..",
"..ORrRRSTTTTTTTCSRRrRO..",
"...OrrOOTTTTTTTCOOrrO...",
"....OO.OyGYGGGGyO.OO....",
"......OCTTTTTTTTCO......",
"......OCCTTTTTTCCO......",
"......OPPPPOOPPPPO......",
"......OPpPPO.OPpPO......",
"......OPpPO..OPpPO......",
"......OBBBO..OBBBO......",
".....OBBbBO..OBBbBO.....",
".....OOOOO...OOOOOO.....",
]
G['mage'] = [
"...........OO...........",
"..........OUTO..........",
".........OUTTCO.........",
"........OUTTTCCO.....OO.",
".......OUTTTTCCO....OqQO",
"......OUTTTTTTCCO..OqQQO",
".....OUTGYGGGGyCCO.OQQQO",
"...OOOOOOOOOOOOOOOOOOQOO",
".....OJHHSSSSSSShHO.OwO.",
"....OSOJSSSEeSSEeSO.OWO.",
"....OSOHSSSEESSEESO.OwO.",
".....OOHkSSSSSSSSkO.OWO.",
"......OhsSSSSMSSSsO.OwO.",
".......OOssSSSssOO..OWO.",
"......OUUUTTTTTTCO..OwO.",
".....OUUTTTTGTTTTCO.OWO.",
"....OSUTTTTTGTTTTCOOSSO.",
"....OSOTTTTTGTTTTTCOSSO.",
"....OsOTTTTTTTTTTTCOOWO.",
".....OOyGYGGGGGGGyO.OwO.",
".....OUTTTTTTTTTTCO.OWO.",
".....OUTTTTTTTTTTCCOOwO.",
"....OUTTTTTTTTTTTTCOOWO.",
"....OCCCCCCCCCCCCCDO.OO.",
".....OOOOOOOOOOOOOO.....",
"......OBBO...OBBO.......",
".....OBBbO...OBBbO......",
".....OOOO....OOOOO......",
]
def ramp(hex_, ls=(1.28, 1.0, 0.78, 0.6)):
    r, g, b = (int(hex_[i:i+2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b); out = []
    for k in ls:
        L = max(0, min(.96, l * k if k <= 1 else l + (1 - l) * (k - 1) * 1.3))
        S = min(1, s * (1.05 if k < 1 else .95))
        rr, gg, bb = colorsys.hls_to_rgb(h, L, S); out.append('#%02x%02x%02x' % (int(rr * 255), int(gg * 255), int(bb * 255)))
    return out
BASE = dict(O='#1a1428', S='#f8dcc2', s='#dca888', k='#f4a8a0', E='#1e325a', e='#ffffff', M='#b8605a',
            G='#e8c668', Y='#fff2b0', y='#a8822e', P='#2e3850', p='#1c2436', B='#6a4a30', b='#43301e',
            W='#b47c44', w='#7a5028', Z='#eceef6', A='#b4bece', L='#f0f6ff', a='#6a7488', K='#785a32',
            R='#dc3c3c', r='#8a2424', Q='#7ee0ff', q='#e6fcff')
HAIRS = ['#c8d6ec', '#2a2a3a', '#8c4632', '#f0cc6a', '#f0a0c0', '#7ec8f0']
CLOTHS = ['#3d7fb3', '#b04040', '#3f8a4a', '#6a4a9a', '#2e3440', '#e3e8ef']
for j, g in G.items():
    for i, row in enumerate(g):
        assert len(row) <= 24, (j, i, len(row)); g[i] = row.ljust(24, '.')
    assert len(g) == 28, (j, len(g))
def pal(hc, cc):
    J, H, h, gg = ramp(hc); U, T, C, D = ramp(cc)
    return dict(BASE, J=J, H=H, h=h, g=gg, U=U, T=T, C=C, D=D)
def render(j, hc, cc):
    p = pal(hc, cc); im = Image.new('RGBA', (24, 28))
    for y, row in enumerate(G[j]):
        for x, ch in enumerate(row):
            if ch in p: im.putpixel((x, y), tuple(int(p[ch][i:i+2], 16) for i in (1, 3, 5)) + (255,))
    return im
if __name__ == '__main__':
    sh = Image.new('RGBA', (4 * 6 * 26 + 4, 2 * 30 + 4), '#2a2440')
    for ji, j in enumerate(G):
        for k in range(6):
            sh.alpha_composite(render(j, HAIRS[k], CLOTHS[k]), (2 + (ji * 6 + k) * 26, 2))
            sh.alpha_composite(render(j, HAIRS[(k + 3) % 6], CLOTHS[(k + 1) % 6]), (2 + (ji * 6 + k) * 26, 32))
    sh.resize((sh.width * 3, sh.height * 3), 0).save('/tmp/chars_sheet.png')
    big = Image.new('RGBA', (4 * 26 * 8, 30 * 8), '#2a2440')
    for ji, j in enumerate(G): big.alpha_composite(render(j, HAIRS[0], CLOTHS[0]).resize((24 * 8, 28 * 8), 0), (ji * 26 * 8, 8))
    big.save('/tmp/chars_big.png')
    open('/tmp/chars.json', 'w').write(json.dumps({'G': G, 'BASE': BASE}))
