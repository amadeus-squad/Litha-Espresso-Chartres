import math
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 3
W, H = 480, 510
BG = (247, 240, 220)
INK = (58, 42, 34)
GREEN = (0, 92, 53)
GREEN_D = (0, 60, 35)
GREEN_HI = (40, 130, 90)
CAVITY = (22, 52, 38)
LIGHT_OFF = (47, 74, 60)
LIGHT_ON = (124, 227, 169)
COFFEE = (91, 58, 38)
CREMA = (168, 116, 82)
GLASS = (253, 251, 245)
CERAMIC = (255, 253, 247)
MSG = (107, 78, 58)
BEAN = (92, 54, 30)
BEAN_LINE = (40, 24, 14)
WATER = (140, 200, 228)
WATER_D = (100, 170, 210)
STEEL = (150, 140, 134)
CREAM = (250, 245, 230)

FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FM = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
f_brand = ImageFont.truetype(FB, 19 * S)
f_cup = ImageFont.truetype(FB, 11 * S)
f_title = ImageFont.truetype(FB, 26 * S)
f_msg = ImageFont.truetype(FR, 16 * S)
f_lcd = ImageFont.truetype(FM, 11 * S)
_fc = {}


def font_b(size):
    if size not in _fc:
        _fc[size] = ImageFont.truetype(FB, size)
    return _fc[size]


def s(v):
    return int(round(v * S))


def box(x0, y0, x1, y1):
    return [s(x0), s(y0), s(x1), s(y1)]


def lerp(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def ease_out_back(t):
    t = min(1, max(0, t))
    return 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2


def blank():
    return Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))


def mask_from(points):
    m = Image.new("L", (W * S, H * S), 0)
    ImageDraw.Draw(m).polygon([(s(x), s(y)) for x, y in points], fill=255)
    return m


def rr_mask(b, r):
    m = Image.new("L", (W * S, H * S), 0)
    ImageDraw.Draw(m).rounded_rectangle(box(*b), radius=s(r), fill=255)
    return m


def paste_masked(img, layer, mask):
    m = Image.composite(layer.getchannel("A"), Image.new("L", layer.size, 0), mask)
    layer.putalpha(m)
    img.alpha_composite(layer)


# ---------------- geometry
CX = 240
BEAN_T = (196, 34, 284, 122)      # bean hopper on top (bottom hidden inside the head)
WATER_T = (110, 236, 146, 342)    # short transparent water tank built into the leg
BODY = (100, 104, 362, 206)       # machine head (side-column machine)
COL_L = (100, 150, 156, 412)
BASE = (92, 404, 384, 420)
# straight glass with rounded bottom + side handle
RIM_L, RIM_R, RIM_Y, CUP_BOT = 178, 302, 310, 404
CUP_RB = 36


def bez(p0, p1, p2, t):
    return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])


def half_width_at(y):
    return (RIM_R - RIM_L) / 2


FULL_Y, BOTTOM_Y = RIM_Y + 16, CUP_BOT - 3

_mcache = {}


def cup_mask(off):
    k = round(off * 4) / 4
    if k not in _mcache:
        m = Image.new("L", (W * S, H * S), 0)
        ImageDraw.Draw(m).rounded_rectangle(box(RIM_L + 2.5, RIM_Y + 2.5 + k, RIM_R - 2.5, CUP_BOT - 2.5 + k),
                                            radius=s(CUP_RB - 2.5), corners=(False, False, True, True), fill=255)
        _mcache[k] = m
    return _mcache[k]


SHADE = blank()
_sd = ImageDraw.Draw(SHADE)
for px in range(s(RIM_L), s(RIM_R)):
    u = (px / S - CX) / ((RIM_R - RIM_L) / 2)
    a = int(115 * abs(u) ** 2.4 * (1.25 if u > 0 else 1))
    _sd.line([(px, 0), (px, H * S)], fill=(20, 10, 4, min(140, a)))

BEAN_MASK = rr_mask((BEAN_T[0] + 3, BEAN_T[1] + 3, BEAN_T[2] - 3, BEAN_T[3] - 3), 10)
WATER_MASK = rr_mask((WATER_T[0] + 3, WATER_T[1] + 3, WATER_T[2] - 3, WATER_T[3] - 3), 8)

random.seed(7)
BEANS = []
yy = BEAN_T[3] - 8
row = 0
while yy > BEAN_T[1] + 7:
    xx = BEAN_T[0] + 9 + (5 if row % 2 else 0) + random.uniform(0, 2)
    while xx < BEAN_T[2] - 7:
        BEANS.append((xx, yy + random.uniform(-1.5, 1.5), random.uniform(0, 180), random.uniform(0, 6.28)))
        xx += 9.5 + random.uniform(-0.5, 1)
    yy -= 6
    row += 1
random.seed(3)
BUBBLES = [(random.uniform(-34, 34), random.uniform(0, 1), random.uniform(1.2, 2.6), random.uniform(0.5, 1.1))
           for _ in range(12)]
WBUBBLES = [(random.uniform(-9, 9), random.uniform(0, 1), random.uniform(1, 2), random.uniform(0.9, 1.6))
            for _ in range(9)]


def draw_bean(img, cx, cy, ang, alpha=255):
    b = Image.new("RGBA", (s(13), s(9)), (0, 0, 0, 0))
    bd = ImageDraw.Draw(b)
    bd.ellipse([s(1), s(1), s(12), s(8)], fill=BEAN + (alpha,), outline=BEAN_LINE + (alpha,), width=s(1))
    bd.arc([s(3), s(3), s(10), s(7)], 200, 340, fill=BEAN_LINE + (alpha,), width=s(1))
    bd.ellipse([s(4), s(2), s(6.5), s(3.8)], fill=(170, 120, 80, alpha // 2))
    b = b.rotate(ang, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(b, (int(s(cx) - b.width / 2), int(s(cy) - b.height / 2)))


def wave_pts(sy, amp, wl, ph, x0, x1, bottom, dip=0.0, dcx=CX):
    pts = []
    x = x0
    while x <= x1:
        pts.append((s(x), s(sy + amp * math.sin(2 * math.pi * x / wl + ph) + dip * math.exp(-((x - dcx) / 14) ** 2))))
        x += 2
    return pts + [(s(x1), s(bottom)), (s(x0), s(bottom))]


def cylinder_text(img, text, base_y, font, shine=None):
    d = ImageDraw.Draw(img)
    widths = [d.textlength(ch, font=font) for ch in text]
    total = sum(widths)
    Rc = s(half_width_at(base_y) + 2)
    pos = -total / 2
    for ch, w in zip(text, widths):
        phi = (pos + w / 2) / Rc
        x = s(CX) + Rc * math.sin(phi)
        y = s(base_y) - s(6) * (1 - math.cos(phi))
        tilt = math.degrees(math.atan2(-s(6) * math.sin(phi), Rc * math.cos(phi)))
        shade = min(1.0, abs(phi) / 1.1)
        main = lerp(GREEN, GREEN_D, shade * 0.9)
        if shine is not None and abs(phi - shine) < 0.35:
            main = lerp(main, (120, 220, 170), (1 - abs(phi - shine) / 0.35) * 0.8)
        tile = Image.new("RGBA", (s(30), s(30)), (0, 0, 0, 0))
        td = ImageDraw.Draw(tile)
        td.text((s(15) + s(0.8), s(17) + s(0.8)), ch, font=font, fill=(20, 12, 6, 110), anchor="ms")
        td.text((s(15) - s(0.5), s(17) - s(0.5)), ch, font=font, fill=CREAM + (200,), anchor="ms")
        td.text((s(15), s(17)), ch, font=font, fill=main + (255,), anchor="ms",
                stroke_width=s(0.9), stroke_fill=CREAM + (235,))
        tile = tile.resize((max(1, int(tile.width * max(0.25, math.cos(phi)))), tile.height), Image.LANCZOS)
        tile = tile.rotate(tilt, resample=Image.BICUBIC, expand=True)
        tile.putalpha(tile.getchannel("A").point(lambda v: int(v * (1 - 0.35 * shade))))
        img.alpha_composite(tile, (int(x - tile.width / 2), int(y - tile.height / 2 - s(2))))
        pos += w


def steam_layer(rt, off, strength):
    """Soft hot steam rising from the cup (blurred translucent wisps)."""
    lay = blank()
    ld = ImageDraw.Draw(lay)
    for i, (cx, ph, sp) in enumerate(((214, 0.0, 1.0), (240, 1.7, 1.25), (264, 3.1, 0.9), (228, 4.4, 1.1), (252, 5.5, 0.95))):
        for k in range(3):
            cyc = ((rt * 0.018 * sp + k / 3 + i * 0.13) % 1.0)
            base = RIM_Y + off - 4 - cyc * 95
            a = int(110 * strength * math.sin(math.pi * cyc))
            pts = []
            for t in range(0, 26):
                y = base - t * 1.3
                x = cx + (5 + 10 * cyc) * math.sin(t / 5 + ph + rt * 0.12) + cyc * 14 * (1 if i % 2 else -0.6)
                pts.append((s(x), s(y)))
            ld.line(pts, fill=(255, 255, 255, a), width=s(5 + 7 * cyc), joint="curve")
    return lay.filter(ImageFilter.GaussianBlur(s(3.2)))


LCD_MSG = "Le café infuse, vos données aussi."
LCD_MASK = None
MSG_LINES = [("Torréfié aux granulés", "de bois"), ("Le café infuse,", "vos données aussi."),
             ("Transporté par", "voilier-cargo")]
f_cloud = ImageFont.truetype(FR, 13 * S)
LCD_MASK = rr_mask((153, 161, 219, 183), 3)


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def message_cloud(img, lines, tl, off, out=0.0):
    """A single message that rises once from the cup steam and stays until the coffee is ready."""
    a = smooth((tl - 4) / 10) * (1 - smooth(out))
    if a <= 0.01:
        return
    sc = 0.85 + 0.15 * smooth((tl - 4) / 12)
    cx, cy = 378, 266 + 6 * (1 - smooth((tl - 4) / 12)) - 6 * smooth(out)
    lay = blank()
    ld = ImageDraw.Draw(lay)
    for (dx, dy, r) in ((0, 0, 0), (-52, -18, 18), (-14, -26, 22), (30, -22, 19), (60, -6, 16), (-70, 2, 14), (70, 10, 13)):
        if r == 0:
            ld.ellipse(box(cx - 82 * sc, cy - 24 * sc, cx + 82 * sc, cy + 26 * sc), fill=(255, 255, 255, int(225 * a)))
        else:
            ld.ellipse(box(cx + dx * sc - r * sc, cy + dy * sc - r * sc, cx + dx * sc + r * sc, cy + dy * sc + r * sc),
                       fill=(255, 255, 255, int(225 * a)))
    # puffs rising from the cup towards the cloud
    for i, (px, py, r) in enumerate(((292, 300 + off, 3), (299, 289 + off, 4.5), (308, 279 + off, 6))):
        pa = smooth((tl - i * 2) / 6) * (1 - smooth(out))
        if pa > 0.01:
            ld.ellipse(box(px - r, py - r, px + r, py + r), fill=(255, 255, 255, int(210 * pa)))
    lay = lay.filter(ImageFilter.GaussianBlur(s(1.6)))
    img.alpha_composite(lay)
    d = ImageDraw.Draw(img)
    col = lerp((255, 255, 255), MSG, a)
    for k, line in enumerate(lines):
        w = d.textlength(line, font=f_cloud)
        d.text((s(cx) - w / 2, s(cy - 16 + k * 16)), line, font=f_cloud, fill=col)


def center_text(d, y, text, font, fill):
    w = d.textlength(text, font=font)
    d.text(((W * S - w) / 2, s(y)), text, font=font, fill=fill)


def frame(st):
    f, level, pouring, ready, rt = st["f"], st["level"], st["pouring"], st["ready"], st["rt"]
    ph = f * 0.28
    img = Image.new("RGBA", (W * S, H * S), BG + (255,))
    d = ImageDraw.Draw(img)
    sh = 0.45 * math.sin(f * 2.3) if pouring else 0.0
    shl = blank()
    ImageDraw.Draw(shl).ellipse(box(78, 410, 400, 430), fill=(40, 30, 20, 60))
    img.alpha_composite(shl.filter(ImageFilter.GaussianBlur(s(4))))
    d = ImageDraw.Draw(img)
    remain = max(0.0, 1.0 - level)

    # ---------- bean hopper (left tank)
    x0, y0, x1, y1 = BEAN_T
    d.rounded_rectangle(box(x0 + sh, y0, x1 + sh, y1), radius=s(12), fill=GLASS)
    top = y1 - 4 - remain * (y1 - y0 - 10)
    dip = 5 * min(1, remain * 4) if pouring else 1.5
    lay = blank()
    ldr = ImageDraw.Draw(lay)
    if remain > 0.004:
        mcx = (x0 + x1) / 2
        for (bx, by, ba, bp) in BEANS:
            surf = top + dip * math.exp(-((bx - mcx) / 14) ** 2)
            if by - 2 > surf:
                near = max(0.0, 1 - abs(bx - mcx) / 26)
                jig = (0.8 + 1.4 * near) * math.sin(ph * 2.1 + bp) if pouring else 0.0
                draw_bean(lay, bx + jig * 0.6 + sh, by + 0.5 * math.cos(ph * 1.5 + bp),
                          ba + (24 * near * math.sin(ph * 0.9 + bp) if pouring else 0) + jig * 6,
                          int(255 * min(1.0, (by - 2 - surf) / 4)))
    paste_masked(img, lay, BEAN_MASK)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box(x0 + sh, y0, x1 + sh, y1), radius=s(12), outline=INK, width=s(4))
    d.rounded_rectangle(box(x0 - 4 + sh, y0 - 12, x1 + 4 + sh, y0 + 4), radius=s(6), fill=INK)
    d.rounded_rectangle(box((x0 + x1) / 2 - 10 + sh, y0 - 18, (x0 + x1) / 2 + 10 + sh, y0 - 10), radius=s(3), fill=INK)
    d.line([(s(x0 + 9 + sh), s(y0 + 12)), (s(x0 + 9 + sh), s(y1 - 14))], fill=(255, 255, 255), width=s(3))

    # ---------- machine (side column + head carrying the two tanks)
    d.rounded_rectangle(box(*COL_L), radius=s(12), fill=GREEN, outline=INK, width=s(5))
    d.rounded_rectangle(box(*BASE), radius=s(7), fill=GREEN, outline=INK, width=s(4))
    d.line([(s(BASE[0] + 12), s(BASE[1] + 5)), (s(BASE[2] - 12), s(BASE[1] + 5))], fill=GREEN_HI, width=s(2))
    # ---------- short transparent water tank built into the leg
    x0, y0, x1, y1 = WATER_T
    d.rounded_rectangle(box(x0, y0, x1, y1), radius=s(8), fill=(235, 244, 240))
    wleft = 0.3 + 0.7 * remain
    wtop = y1 - 5 - wleft * (y1 - y0 - 14)
    lay = blank()
    ldr = ImageDraw.Draw(lay)
    if True:
        ldr.polygon(wave_pts(wtop, 1.1 if pouring else 0.4, 20, ph * 1.4, x0, x1, y1 + 2), fill=WATER + (235,))
        ldr.polygon(wave_pts(wtop + 3, 1.0 if pouring else 0.3, 18, -ph * 1.2, x0, x1, y1 + 2), fill=WATER_D + (225,))
        if pouring:
            for (bxo, b0, sp, r) in WBUBBLES:
                p = (b0 + f * 0.02 * sp) % 1.0
                by = y1 - 6 - p * (y1 - 6 - wtop - 4)
                if by > wtop + 5:
                    cxw = (x0 + x1) / 2 + bxo
                    ldr.ellipse(box(cxw - r, by - r, cxw + r, by + r), outline=(235, 248, 255, 230), width=s(0.9))
    paste_masked(img, lay, WATER_MASK)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box(x0, y0, x1, y1), radius=s(8), outline=INK, width=s(3))
    for ty in range(int(y0 + 22), int(y1 - 10), 22):
        d.line([(s(x1 - 9), s(ty)), (s(x1 - 4), s(ty))], fill=INK, width=s(2))
    d.line([(s(x0 + 7), s(y0 + 12)), (s(x0 + 7), s(y1 - 16))], fill=(255, 255, 255), width=s(3))
    dcx = (x0 + x1) / 2
    d.polygon([(s(dcx), s(y0 - 16)), (s(dcx - 4), s(y0 - 10)), (s(dcx + 4), s(y0 - 10))], fill=(170, 215, 240))
    d.ellipse(box(dcx - 4, y0 - 13, dcx + 4, y0 - 6), fill=(170, 215, 240))

    bx0, by0, bx1, by1 = BODY
    d.rounded_rectangle(box(bx0 + sh, by0, bx1 + sh, by1), radius=s(22), fill=GREEN, outline=INK, width=s(5),
                        corners=(True, True, True, False))
    d.rectangle(box(COL_L[0] + 2.6, by1 - 6, COL_L[2] - 2.6, by1 + 4), fill=GREEN)
    d.line([(s(bx0 + 22 + sh), s(by0 + 10)), (s(bx1 - 22 + sh), s(by0 + 10))], fill=GREEN_HI, width=s(3))
    d.text((s(240 + sh), s(132)), "Litha Espresso", font=f_brand, fill=(255, 255, 255), anchor="mm")
    d.line([(s(bx0 + 16 + sh), s(by1 - 12)), (s(bx1 - 16 + sh), s(by1 - 12))], fill=(225, 189, 143), width=s(3))
    d.rounded_rectangle(box(150 + sh, 158, 222 + sh, 186), radius=s(5), fill=(18, 36, 28), outline=INK, width=s(2))
    pct = int(round(level * 100))
    lcd_col = LIGHT_ON if (not ready or (rt // 4) % 2 == 0) else (80, 170, 130)
    scroll = st.get("scroll")
    if ready or scroll is None:
        d.text((s(186 + sh), s(172)), "READY" if ready else f"{pct:3d}%", font=f_lcd, fill=lcd_col, anchor="mm")
    else:
        lcd = blank()
        ImageDraw.Draw(lcd).text((s(222 + sh - scroll), s(172)), LCD_MSG, font=f_lcd, fill=LIGHT_ON, anchor="lm")
        paste_masked(img, lcd, LCD_MASK)
        d = ImageDraw.Draw(img)
    for i, bxx in enumerate((246, 268, 290)):
        pr = 1 if (pouring and i == 1) else 0
        d.ellipse(box(bxx - 7 + sh, 165 + pr, bxx + 7 + sh, 179 + pr), fill=(225, 232, 226), outline=INK, width=s(2))
    if st["light"]:
        glow = 0.5 + 0.5 * math.sin(f * 0.35) if pouring else 0.6
        gl = blank()
        r = 8 + 5 * glow
        ImageDraw.Draw(gl).ellipse(box(334 - r + sh, 172 - r, 334 + r + sh, 172 + r), fill=LIGHT_ON + (int(70 * glow),))
        img.alpha_composite(gl)
        d = ImageDraw.Draw(img)
    d.ellipse(box(327 + sh, 165, 341 + sh, 179), fill=LIGHT_ON if st["light"] else LIGHT_OFF, outline=INK, width=s(3))
    # group head + portafilter + two spouts
    d.rounded_rectangle(box(204, 204, 276, 218), radius=s(4), fill=STEEL, outline=INK, width=s(3))
    d.rounded_rectangle(box(198, 216, 282, 228), radius=s(5), fill=INK)
    d.rounded_rectangle(box(276, 218, 324, 226), radius=s(4), fill=INK)
    d.rounded_rectangle(box(234, 228, 246, 238), radius=s(2), fill=INK)

    # ---------- thick saucer with upturned rims + glass with side handle
    off = -4 * math.sin(math.pi * rt / 10) * (1 - rt / 14) if (ready and rt < 10) else 0.0
    so = off * 0.3
    d.rounded_rectangle(box(294, 318 + off, 330, 354 + off), radius=s(15), outline=INK, width=s(5))
    gfill = blank()
    ImageDraw.Draw(gfill).rounded_rectangle(box(RIM_L, RIM_Y + off, RIM_R, CUP_BOT + off), radius=s(CUP_RB),
                                            corners=(False, False, True, True), fill=(255, 255, 255, 70))
    img.alpha_composite(gfill)
    d = ImageDraw.Draw(img)
    surf = BOTTOM_Y + off - level * (BOTTOM_Y - FULL_Y)
    cm = cup_mask(off)
    if level > 0.001:
        lay = blank()
        ldr = ImageDraw.Draw(lay)
        amp = (3.0 if level > 0.06 else 1.0) * (1 if not ready else max(0.3, 1 - rt / 30))
        ldr.polygon(wave_pts(surf, amp, 64, ph, RIM_L - 10, RIM_R + 10, CUP_BOT + off + 10), fill=CREMA)
        ldr.polygon(wave_pts(surf + 8, amp * 0.9, 52, -ph * 1.3 + 1.2, RIM_L - 10, RIM_R + 10, CUP_BOT + off + 10), fill=COFFEE)
        if pouring or (ready and rt < 20):
            for (bx, b0, sp, r) in BUBBLES:
                p = (b0 + f * 0.012 * sp) % 1.0
                by = BOTTOM_Y + off - 3 - p * (BOTTOM_Y - surf - 6)
                if by > surf + 10:
                    ldr.ellipse(box(CX + bx * 0.8 - r, by - r, CX + bx * 0.8 + r, by + r), outline=(190, 140, 100), width=s(0.8))
        sh_l = SHADE.copy()
        sh_l.putalpha(Image.composite(SHADE.getchannel("A"), Image.new("L", SHADE.size, 0), lay.getchannel("A")))
        lay.alpha_composite(sh_l)
        paste_masked(img, lay, cm)
        d = ImageDraw.Draw(img)

    # double coffee stream from the two spouts + splash
    if st.get("stream"):
        s_top, s_bot = st["stream"]
        bot = min(s_bot, surf + 2)
        if bot > s_top + 1:
            d.rounded_rectangle(box(CX - 2.6, s_top, CX + 2.6, bot), radius=s(2.6), fill=COFFEE)
            d.line([(s(CX - 0.8), s(s_top + 2)), (s(CX - 0.8), s(bot - 2))], fill=(140, 95, 65), width=s(1.2))
        if pouring and s_bot >= surf:
            for k in range(4):
                tt = ((f * 0.22 + k * 0.25) % 1.0)
                dx = (-1 if k % 2 else 1) * (4 + 9 * tt)
                dy = -6 * math.sin(math.pi * tt)
                rr = 1.3 * (1 - tt) + 0.4
                d.ellipse(box(CX + dx - rr, surf + dy - rr, CX + dx + rr, surf + dy + rr), fill=COFFEE)
    if st.get("drop") is not None:
        d.ellipse(box(CX - 2.5, st["drop"] - 3, CX + 2.5, st["drop"] + 3), fill=COFFEE)

    # glass highlights + sweep
    gl = blank()
    gd = ImageDraw.Draw(gl)
    gd.rounded_rectangle(box(188, RIM_Y + 12 + off, 195, CUP_BOT - 32 + off), radius=s(3), fill=(255, 255, 255, 150))
    gd.rounded_rectangle(box(199, RIM_Y + 12 + off, 210, CUP_BOT - 42 + off), radius=s(5), fill=(255, 255, 255, 55))
    gd.rounded_rectangle(box(287, RIM_Y + 16 + off, 292, CUP_BOT - 38 + off), radius=s(2), fill=(255, 255, 255, 90))
    if ready and 6 <= rt <= 22:
        p = (rt - 6) / 16
        bxp = RIM_L - 30 + p * (RIM_R - RIM_L + 60)
        gd.polygon([(s(bxp), s(RIM_Y + off)), (s(bxp + 16), s(RIM_Y + off)), (s(bxp - 10), s(CUP_BOT + off)), (s(bxp - 26), s(CUP_BOT + off))],
                   fill=(255, 255, 255, 80))
    paste_masked(img, gl, cm)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(box(RIM_L, RIM_Y + off, RIM_R, CUP_BOT + off), radius=s(CUP_RB),
                        corners=(False, False, True, True), outline=INK, width=s(5))
    d.ellipse(box(RIM_L - 2, RIM_Y - 6 + off, RIM_R + 2, RIM_Y + 6 + off), outline=INK, width=s(4))
    d.arc(box(RIM_L + 4, RIM_Y - 3 + off, RIM_R - 4, RIM_Y + 4 + off), 200, 340, fill=(255, 255, 255), width=s(2))
    cylinder_text(img, "Litha Espresso", 380 + off, f_cup,
                  (-1.2 + (rt - 6) / 16 * 2.4) if (ready and 6 <= rt <= 22) else None)

    # ---------- hot steam after filling (cup + steam wand puff)
    if ready:
        strength = min(1.0, rt / 16) * (1 - max(0, rt - 44) / 10)
        if strength > 0:
            img.alpha_composite(steam_layer(rt, off, strength))
    d = ImageDraw.Draw(img)
    d = ImageDraw.Draw(img)

    # ---------- texts
    if ready:
        g = min(1.0, rt / 22)
        g = g * g * (3 - 2 * g)
        size = int(S * (14 + 13 * g))
        col = lerp(BG, GREEN, g)
        center_text(d, 436 - (size / S - 27) / 2, "Bon café ☕", font_b(max(10, size)), col)
        if rt > 16:
            center_text(d, 478, "Prêt à être dégusté", f_msg, lerp(BG, MSG, (rt - 16) / 10))
    else:
        title = "Loading"
        tw = d.textlength(title, font=f_title)
        tx = (W * S - (tw + s(50))) / 2
        d.text((tx, s(434)), title, font=f_title, fill=INK)
        for i in range(3):
            jump = max(0.0, math.sin(f * 0.32 - i * 0.8)) * 4
            cx = tx + tw + s(14) + s(14) * i
            cy = s(456 - jump)
            d.ellipse([cx - s(4), cy - s(4), cx + s(4), cy + s(4)], fill=INK)

    out = img.convert("RGB").resize((W, H), Image.LANCZOS)
    if st["fade"] > 0:
        out = Image.blend(out, Image.new("RGB", (W, H), BG), min(1, st["fade"]))
    return out


MSGS = ["Torréfié aux granulés de bois", "Le café infuse, vos données aussi.", "Transporté par voilier-cargo"]
ON, P0, P1, FIN, RD, END = 8, 14, 112, 124, 176, 188
frames, durs = [], []
level = 0.0
for f in range(END + 1):
    st = {"f": f, "light": f >= ON and f not in (ON + 1, ON + 3), "drop": None}
    if P0 <= f < P1:
        level = 0.9 * (1 - math.exp(-(f - P0) / 30))
    elif P1 <= f < FIN:
        k = (f - P1 + 1) / (FIN - P1)
        level = level + (1 - level) * (1 - (1 - k) ** 3)
    elif f >= FIN:
        level = 1.0
    st["level"] = level
    st["pouring"] = P0 <= f < FIN - 1
    SP = 238
    if P0 <= f < FIN - 4:
        st["stream"] = (SP, SP + (f - P0 + 1) * 22)
    elif FIN - 4 <= f < FIN + 2:
        k = f - (FIN - 4) + 1
        st["stream"] = (SP + k * 14, SP + 400)
    st["ready"] = f >= FIN
    lcd_w = ImageDraw.Draw(Image.new("RGB", (1, 1))).textlength(LCD_MSG, font=f_lcd) / S
    sc_t = f - (P0 + 20)
    if 0 <= sc_t and sc_t * 4 < lcd_w + 72 and f < FIN:
        st["scroll"] = sc_t * 4
    st["rt"] = f - FIN
    slot = max(0, f - P0) / 40
    i = int(slot)
    st["msg"] = (MSGS[(i - 1) % 3], MSGS[i % 3], min(1.0, (slot - i) / 0.15) if i > 0 else 1.0)
    st["fade"] = (1 - f / 8) if f < 8 else ((f - RD) / (END - RD) if f > RD else 0)
    frames.append(frame(st))
    durs.append(50)
durs[0], durs[-1] = 300, 700
frames[0].save("litha-loader-v11.gif", save_all=True, append_images=frames[1:], duration=durs, loop=0,
               optimize=True, disposal=2)
for n in (14, 70, 140, 160):
    frames[n].save(f"v11_{n}.png")
print("ok", len(frames))
