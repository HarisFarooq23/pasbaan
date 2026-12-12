"""Draws Pasbaan's own artwork for the landing page (run once: python scripts/make_art.py).

Outputs into public/art/:
  card-01..24.webp  9:16 cards for the ring hero
  sky.webp          dusk backdrop behind the ring
  panel-1..3.webp   3:2 panels for the cover section
  bill-cutout.webp  the annotated sample bill that crosses the cover seam
Everything is drawn from the sample bill and Pasbaan's own copy; no outside images.
"""
import os, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, "..", "public")
OUT = os.path.join(PUB, "art")
os.makedirs(OUT, exist_ok=True)

INK, PAPER, BONE, SAND = (18, 18, 18), (242, 239, 232), (231, 227, 217), (214, 207, 191)
YELLOW, RED, MUTED = (242, 194, 48), (181, 56, 42), (110, 106, 98)
F = "C:/Windows/Fonts/"
def font(name, size): return ImageFont.truetype(F + name, size)
SERIF, SERIF_B, SERIF_I = "georgia.ttf", "georgiab.ttf", "georgiai.ttf"
SANS, SANS_B, MONO = "segoeui.ttf", "segoeuib.ttf", "consola.ttf"
if not os.path.exists(F + SERIF_I): SERIF_I = SERIF

W, H = 540, 960
BILL = Image.open(os.path.join(PUB, "sample_bill.jpg")).convert("RGB")


def grain(im, amt=10, seed=1):
    rnd = random.Random(seed)
    noise = Image.effect_noise(im.size, amt).convert("L")
    return Image.blend(im, Image.merge("RGB", [noise] * 3), 0.04 + rnd.random() * 0.01)


def wrap(d, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines


def label(d, xy, text, fill, size=20):
    d.text(xy, text.upper(), font=font(MONO, size), fill=fill, spacing=4)


def stat(big, cap, foot, bg, fg, sub):
    im = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(im)
    label(d, (44, 52), "Pasbaan", sub)
    size = 200 if len(big) <= 4 else 150 if len(big) <= 6 else 118
    f = font(SERIF, size)
    while d.textlength(big, font=f) > W - 80: size -= 8; f = font(SERIF, size)
    d.text((40, H * 0.52), big, font=f, fill=fg, anchor="ls")
    label(d, (44, H * 0.52 + 40), cap, fg, 24)
    for i, ln in enumerate(wrap(d, foot, font(SANS, 26), W - 88)):
        d.text((44, H - 120 + i * 34), ln, font=font(SANS, 26), fill=sub)
    return grain(im)


def quote(text, cap, bg=BONE):
    im = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(im)
    d.text((40, 70), "\u201c", font=font(SERIF, 180), fill=INK)
    f = font(SERIF_I, 54)
    y = 300
    for ln in wrap(d, text, f, W - 90):
        d.text((44, y), ln, font=f, fill=INK); y += 68
    label(d, (44, H - 90), cap, MUTED)
    return grain(im)


def clause(no, before, hit, after, note, law):
    im = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(im)
    label(d, (44, 52), f"Clause {no}", MUTED)
    f = font(SERIF, 34)
    words = [(w, False) for w in before.split()] + [(w, True) for w in hit.split()] + [(w, False) for w in after.split()]
    x, y, lh, maxw = 44, 140, 52, W - 88
    for w, on in words:
        tw = d.textlength(w + " ", font=f)
        if x + tw > 44 + maxw: x, y = 44, y + lh
        if on: d.rectangle([x - 3, y + 6, x + tw - 6, y + 44], fill=YELLOW)
        d.text((x, y), w, font=f, fill=INK); x += tw
    y += 110
    d.line([(44, y), (W - 44, y)], fill=RED, width=3)
    d.text((44, y + 26), note, font=font(SANS_B, 38), fill=RED)
    label(d, (44, y + 86), law, MUTED)
    return grain(im)


def bill_crop(box, hl, note, cap):
    im = Image.new("RGB", (W, H), BONE); d = ImageDraw.Draw(im)
    crop = BILL.crop(box)
    s = (W - 60) / crop.width
    crop = crop.resize((W - 60, int(crop.height * s)), Image.LANCZOS)
    if crop.height > H - 300:
        crop = crop.crop((0, 0, crop.width, H - 300))
    over = Image.new("RGBA", crop.size, (0, 0, 0, 0)); od = ImageDraw.Draw(over)
    for (x0, y0, x1, y1) in hl:
        od.rectangle([(x0 - box[0]) * s, (y0 - box[1]) * s, (x1 - box[0]) * s, (y1 - box[1]) * s], fill=YELLOW + (120,))
    crop = Image.alpha_composite(crop.convert("RGBA"), over).convert("RGB")
    im.paste(crop, (30, 120))
    label(d, (44, 52), cap, MUTED)
    y = 120 + crop.height + 40
    for ln in wrap(d, note, font(SANS_B, 40), W - 88):
        d.text((44, y), ln, font=font(SANS_B, 40), fill=RED); y += 52
    return grain(im)


def email(lines, cap):
    im = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(im)
    label(d, (44, 52), cap, MUTED)
    y = 130
    for kind, text in lines:
        if kind == "h":
            d.text((44, y), text, font=font(SANS_B, 30), fill=INK); y += 46
        elif kind == "m":
            d.text((44, y), text, font=font(MONO, 22), fill=MUTED); y += 34
        elif kind == "rule":
            d.line([(44, y + 8), (W - 44, y + 8)], fill=SAND, width=2); y += 34
        else:
            for ln in wrap(d, text, font(SANS, 28), W - 88):
                d.text((44, y), ln, font=font(SANS, 28), fill=INK); y += 40
            y += 14
    d.rounded_rectangle([44, H - 130, 230, H - 70], radius=30, fill=INK)
    d.text((137, H - 100), "Send", font=font(SANS_B, 26), fill=PAPER, anchor="mm")
    return grain(im)


cards = [
    stat("Rs 1,282", "Overcharged", "Found on one PESCO bill, November 2025.", INK, PAPER, (150, 146, 138)),
    bill_crop((25, 380, 625, 700), [(470, 645, 540, 685), (470, 385, 600, 445)], "36 days, and 228 units billed. Meter says 218.", "Readings"),
    clause(11, "The Employee shall not work for any competitor", "for a period of three (3) years", "after leaving, anywhere in Pakistan.", "Likely void", "Contract Act 1872 · s.27"),
    quote("Aap ka bill Rs 1,282 zyada hai.", "Roman Urdu summary"),
    stat("36", "Days between readings", "NEPRA expects meters to be read about every 30 days.", YELLOW, INK, (90, 72, 20)),
    email([("m", "To: PESCO Complaints Cell"), ("m", "CC: NEPRA"), ("rule", ""), ("h", "Overbilling on ref 07 26111"), ("p", "Respected Sir, my November bill charges 228 units while the meter shows 218, and the reading was taken after 36 days."), ("p", "I request a corrected bill under the Consumer Service Manual.")], "Complaint, ready to send"),
    stat("95/100", "Contract risk", "A job offer with seven one-sided clauses.", INK, PAPER, (150, 146, 138)),
    bill_crop((40, 740, 700, 1050), [(45, 865, 540, 900)], "PTV fee removed July 2025.", "Charges"),
    clause(8, "If the Employee resigns, they shall pay", "three months' salary as damages", "without proof of any loss.", "Penalty clause", "Contract Act 1872 · s.74"),
    stat("7 days", "To pay, by law", "Your bill must reach you a week before it is due.", YELLOW, INK, (90, 72, 20)),
    quote("Yeh shart qanooni taur par kamzor hai.", "This clause is legally weak"),
    stat("8", "Problems found", "Units, dates, late fee, removed charges and totals.", INK, PAPER, (150, 146, 138)),
    bill_crop((40, 960, 700, 1160), [(480, 1010, 560, 1045), (560, 1065, 660, 1150)], "Late fee already added to the on-time amount.", "Amount payable"),
    clause(4, "The Landlord", "may revise the rent at any time", "by written notice, and the Tenant shall accept it.", "One-sided change", "Unilateral amendment"),
    stat("200", "Units: protected limit", "Stay under it for six months and you keep cheaper rates.", PAPER, INK, MUTED),
    email([("h", "Questions for your lawyer"), ("rule", ""), ("p", "1. Can a three-year non-compete be enforced in Pakistan?"), ("p", "2. Is three months' salary a fair penalty, or a disguised fine?"), ("p", "3. Can I negotiate the notice period before I sign?")], "Before you sign"),
    stat("11", "DISCOs covered", "LESCO to K-Electric, every company in Pakistan.", YELLOW, INK, (90, 72, 20)),
    clause(6, "The security deposit", "is non-refundable in all circumstances", "including normal wear and tear.", "Deposit trap", "Rent law · deposits"),
    quote("Bijli ka bill, ab bina darr ke.", "Your bill, without the fear"),
    stat("~10s", "Per document", "Photo in, findings out.", INK, PAPER, (150, 146, 138)),
    bill_crop((690, 690, 1000, 960), [(695, 735, 860, 960)], "Six months under 200.", "Usage history"),
    clause(12, "Any dispute", "shall not be taken to any court", "and the Company's decision is final.", "Likely void", "Contract Act 1872 · s.28"),
    stat("3", "Languages", "English, Urdu and Roman Urdu.", PAPER, INK, MUTED),
    quote("Pehle parho, phir sign karo.", "Read first, then sign"),
]
for i, im in enumerate(cards, 1):
    im.save(os.path.join(OUT, f"card-{i:02d}.webp"), quality=86)

# ---- sky: warm dusk
SW, SH = 1920, 1080
sky = Image.new("RGB", (SW, SH)); px = sky.load()
stops = [(0, (186, 196, 205)), (0.45, (226, 205, 184)), (0.75, (238, 214, 183)), (1, (231, 227, 217))]
for y in range(SH):
    t = y / (SH - 1)
    for j in range(len(stops) - 1):
        if stops[j][0] <= t <= stops[j + 1][0]:
            k = (t - stops[j][0]) / (stops[j + 1][0] - stops[j][0]); a, b = stops[j][1], stops[j + 1][1]
            c = tuple(int(a[n] + (b[n] - a[n]) * k) for n in range(3)); break
    for x in range(SW): px[x, y] = c
glow = Image.new("L", (SW, SH), 0); ImageDraw.Draw(glow).ellipse([SW * 0.32, SH * 0.42, SW * 0.68, SH * 0.95], fill=150)
glow = glow.filter(ImageFilter.GaussianBlur(160))
sky = Image.composite(Image.new("RGB", (SW, SH), (246, 214, 160)), sky, glow)
grain(sky, 14).save(os.path.join(OUT, "sky.webp"), quality=84)

# ---- cover panels (3:2)
PW, PH = 1600, 1067
p = Image.new("RGB", (PW, PH), INK); d = ImageDraw.Draw(p)
for i in range(14): d.line([(980, 180 + i * 56), (1500, 180 + i * 56)], fill=(38, 38, 36), width=2)
d.text((110, 560), "Rs 1,282", font=font(SERIF, 230), fill=PAPER, anchor="ls")
label(d, (118, 610), "Overcharged on one PESCO bill", (190, 186, 178), 30)
d.text((118, 680), "Found in about ten seconds, with the complaint already written.", font=font(SANS, 34), fill=(150, 146, 138))
d.rectangle([118, 800, 380, 812], fill=YELLOW)
grain(p, 12).save(os.path.join(OUT, "panel-1.webp"), quality=86)

p = Image.new("RGB", (PW, PH), SAND); d = ImageDraw.Draw(p)
sheet = [200, 120, 1180, 1067]
sh = Image.new("RGBA", (PW, PH), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([s + 18 for s in sheet[:2]] + [sheet[2] + 18, sheet[3]], fill=(0, 0, 0, 70))
p = Image.alpha_composite(p.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(22))).convert("RGB"); d = ImageDraw.Draw(p)
d.rectangle(sheet, fill=PAPER)
label(d, (280, 190), "Employment agreement · Clause 11", MUTED, 24)
f = font(SERIF, 44); x, y = 280, 270
for w, on in [(w, False) for w in "Non-compete. The Employee shall not join, advise or start any competing business".split()] + [(w, True) for w in "for a period of three (3) years".split()] + [(w, False) for w in "after the end of employment, anywhere in Pakistan, without the written consent of the Company.".split()]:
    tw = d.textlength(w + " ", font=f)
    if x + tw > 1100: x, y = 280, y + 66
    if on: d.rectangle([x - 4, y + 8, x + tw - 8, y + 58], fill=YELLOW)
    d.text((x, y), w, font=f, fill=INK); x += tw
d.line([(1212, 300), (1212, 520)], fill=RED, width=5)
d.text((1234, 300), "Likely void", font=font(SANS_B, 52), fill=RED)
d.text((1234, 372), "Contract Act 1872, s.27", font=font(SANS, 30), fill=INK)
d.text((1234, 420), "Restraints of trade are", font=font(SANS, 30), fill=MUTED)
d.text((1234, 460), "void in Pakistan.", font=font(SANS, 30), fill=MUTED)
grain(p, 12).save(os.path.join(OUT, "panel-2.webp"), quality=86)

p = Image.new("RGB", (PW, PH), BONE); d = ImageDraw.Draw(p)
card = [260, 110, 1340, 1067]
sh = Image.new("RGBA", (PW, PH), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([card[0] + 10, card[1] + 24, card[2] + 10, card[3]], 30, fill=(0, 0, 0, 60))
p = Image.alpha_composite(p.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(26))).convert("RGB"); d = ImageDraw.Draw(p)
d.rounded_rectangle(card, 30, fill=PAPER)
y = 180
for t in ["To: PESCO Complaints Cell", "CC: NEPRA Consumer Affairs"]:
    d.text((340, y), t, font=font(MONO, 30), fill=MUTED); y += 48
d.line([(340, y + 16), (1260, y + 16)], fill=SAND, width=3); y += 60
d.text((340, y), "Complaint: overbilling on reference 07 26111 1234567 U", font=font(SANS_B, 40), fill=INK); y += 90
for para in ["Respected Sir,", "My bill for November 2025 charges 228 units, while the meter readings show 218. The reading was taken after 36 days, which pushed the bill past 200 units and removed my protected rates.", "A late payment surcharge of Rs 1,097 has also been added to the amount payable before the due date. I request a corrected bill under the Consumer Service Manual."]:
    for ln in wrap(d, para, font(SANS, 34), 900):
        d.text((340, y), ln, font=font(SANS, 34), fill=INK); y += 50
    y += 22
d.rounded_rectangle([340, 930, 560, 1000], 35, fill=INK)
d.text((450, 965), "Send", font=font(SANS_B, 32), fill=PAPER, anchor="mm")
grain(p, 12).save(os.path.join(OUT, "panel-3.webp"), quality=86)

# ---- bill cut-out (transparent, 720:565) with a highlighter mark and a sticky note
crop = BILL.crop((0, 0, 1240, 975)).convert("RGBA")
hl = Image.new("RGBA", crop.size, (0, 0, 0, 0)); hd = ImageDraw.Draw(hl)
hd.rectangle([40, 645, 560, 690], fill=YELLOW + (125,))
hd.ellipse([440, 630, 580, 700], outline=RED + (255,), width=7)
crop = Image.alpha_composite(crop, hl)
# clear the white photo background around the tilted sheet; the sheet's border line stops the fill
sheet = crop.convert("L").point(lambda v: 255 if v > 200 else 0)
for seed in [(0, 0), (crop.width - 1, 0), (0, crop.height - 1), (crop.width - 1, crop.height - 1)]:
    ImageDraw.floodfill(sheet, seed, 128)
crop.putalpha(sheet.point(lambda v: 0 if v == 128 else 255))
CW, CH = 1440, 1130
out = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
cw = 1180; crop = crop.resize((cw, int(crop.height * cw / crop.width)), Image.LANCZOS)
out.paste(crop, (60, (CH - crop.height) // 2), crop)
note = Image.new("RGBA", (420, 300), YELLOW + (255,)); nd = ImageDraw.Draw(note)
nd.text((32, 40), "Rs 1,282", font=font(SERIF, 86), fill=INK)
nd.text((36, 150), "overcharged", font=font(SANS_B, 40), fill=INK)
nd.text((36, 210), "8 problems found", font=font(SANS, 32), fill=(70, 56, 16))
note = note.rotate(8, expand=True, resample=Image.BICUBIC)
out.alpha_composite(note, (CW - note.width - 10, CH - note.height - 30))
out.save(os.path.join(OUT, "bill-cutout.webp"), quality=90)
print("wrote", len(os.listdir(OUT)), "files to", OUT)
