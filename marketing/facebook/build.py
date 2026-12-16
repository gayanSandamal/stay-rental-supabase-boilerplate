#!/usr/bin/env python3
"""Builds the Easy Rent Facebook page images into marketing/facebook/images/.

Each image is a small HTML page rendered by headless Chrome (or Edge/Brave) at Facebook's exact pixel size, so Sinhala
text is shaped properly. Fonts load from Google Fonts (Manrope, the site font, and Noto Sans Sinhala), so this needs
internet. Colours are the site tokens in app/globals.css; the mark is HOUSE_D in components/brand/easy-rent-logo.tsx.

Claims are limited to what stays true while brokers and agents are a revenue line: listing is free, searching and
contacting are free, numbers are verified, listings are reviewed. Never "no commission", "no brokers", "100% free" or
"direct from the owner" — commission terms with brokers are not settled. Never "affordable" either.

This revision assumes the fixes in docs/market-position-2026-11.md §4 have shipped: WhatsApp intake asks about power,
water and fiber; feature + area pages exist; social posts and cards carry "WhatsApp verified" / "Reviewed by Easy Rent"
stamps; brokers get a free "Verified agent" badge and can send many properties over WhatsApp; listing pages carry
scam-safety tips. Check each one is live before posting the image that shows it (README §4).

Run: python3 marketing/facebook/build.py            (all images)
     python3 marketing/facebook/build.py post-3      (only names containing "post-3")
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "images"

BROWSERS = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
]

# app/globals.css: --primary 178 72% 21%, --accent 41 100% 39%, --background 42 39% 95%, --foreground 210 24% 16%
TEAL, STRONG, TINT, AMBER, GOLD, PAPER, INK = "#0F5C5A", "#0A4240", "#E2EFED", "#C78A00", "#F2B530", "#F6F3EC", "#1F2933"
MUTED, WA = "#66707A", "#25D366"
HOUSE_D = ("M43.09,26.76 Q50.00,21.00 56.91,26.76 L73.09,40.24 Q80.00,46.00 80.00,55.00 L80.00,73.00 Q80.00,82.00 "
           "71.00,82.00 L29.00,82.00 Q20.00,82.00 20.00,73.00 L20.00,55.00 Q20.00,46.00 26.91,40.24 L43.09,26.76 Z")
WHATSAPP_NUMBER = "077 071 1939"  # NEXT_PUBLIC_WHATSAPP_SUPPORT, already public on easyrent.lk and the Page


def house(size, colour="#fff", stroke=7, extra=""):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 100 100" style="flex:none;{extra}">'
            f'<path d="{HOUSE_D}" fill="none" stroke="{colour}" stroke-width="{stroke}" stroke-linejoin="round"/></svg>')


def lockup(size=54, dark=False):
    colour = "#fff" if dark else TEAL
    return (f'<div class="lockup" style="color:{colour};font-size:{size * 0.5:.0f}px">{house(size, colour)}'
            f'<span>EASY RENT</span></div>')


CSS = f"""
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Noto+Sans+Sinhala:wght@500;600;700;800&display=block');
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: var(--w); height: var(--h); overflow: hidden; }}
body {{ font-family: 'Manrope', 'Noto Sans Sinhala', sans-serif; color: {INK}; background: {PAPER};
       -webkit-font-smoothing: antialiased; position: relative; }}
.si {{ font-family: 'Noto Sans Sinhala', 'Manrope', sans-serif; }}
.lockup {{ display: flex; align-items: center; gap: .5em; font-weight: 700; letter-spacing: .18em; }}
.chip {{ display: inline-flex; align-items: center; gap: 10px; height: 52px; padding: 0 22px; border-radius: 999px;
        font-size: 22px; font-weight: 700; white-space: nowrap; }}
.card {{ background: #fff; border-radius: 28px; box-shadow: 0 1px 0 rgba(0,0,0,.04), 0 18px 40px rgba(31,41,51,.10); }}
.phone {{ width: 320px; border-radius: 46px; background: #121816; padding: 11px; box-shadow: 0 30px 60px rgba(0,0,0,.30); }}
.screen {{ background: {PAPER}; border-radius: 36px; overflow: hidden; height: 100%; }}
.foot {{ position: absolute; left: 72px; right: 72px; bottom: 60px; display: flex; align-items: center;
        justify-content: space-between; font-size: 27px; font-weight: 800; letter-spacing: -.01em; }}
"""


def tick(colour=GOLD, size=26):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{colour}" stroke-width="3.2" '
            f'stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M20 6 9 17l-5-5"/></svg>')


WA_ICON = ('<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="{c}" style="flex:none"><path d="M12 2a10 10 0 0 0-8.6 '
           '15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 '
           '1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg>')
PHONE_ICON = ('<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2.4" stroke-linecap="round" '
              'stroke-linejoin="round" style="flex:none"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 '
              '19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 '
              '2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>')


def photo(h, hue=0, radius=0):
    """A stand-in property photo: sky, a house silhouette in the brand mark's shape, and a lawn. No stock imagery."""
    skies = [("#BFDCE0", "#EAF4F1"), ("#F3D9B5", "#FBEFDD"), ("#C9D8EE", "#EEF2F9")]
    top, bottom = skies[hue % 3]
    return (f'<div style="position:relative;height:{h}px;border-radius:{radius}px;overflow:hidden;'
            f'background:linear-gradient(180deg,{top},{bottom})">'
            f'<div style="position:absolute;left:0;right:0;bottom:0;height:28%;background:linear-gradient(180deg,#8DB98A,#6E9E6B)"></div>'
            f'<svg viewBox="0 0 100 100" style="position:absolute;left:50%;bottom:12%;width:{h * 0.62:.0f}px;transform:translateX(-50%)">'
            f'<path d="{HOUSE_D}" fill="#FBF8F2" stroke="{TEAL}" stroke-width="4" stroke-linejoin="round"/>'
            f'<rect x="44" y="58" width="12" height="24" rx="2" fill="{TEAL}"/>'
            f'<rect x="28" y="54" width="10" height="10" rx="1.5" fill="#9CC5C9"/><rect x="62" y="54" width="10" height="10" rx="1.5" fill="#9CC5C9"/></svg></div>')


def listing_card(width, scale=1.0, compact=False):
    """An example listing as it appears on easyrent.lk: price, resilience chips, verified number, Call + WhatsApp."""
    s = lambda px: f"{px * scale:.0f}px"
    chips = "".join(f'<span style="padding:{s(7)} {s(14)};border-radius:999px;background:{TINT};color:{STRONG};font-size:{s(17)};font-weight:700">{c}</span>'
                    for c in ("☀ Solar backup", "💧 Mains + Tank", "📶 Fiber"))
    return f"""
<div class="card" style="width:{width}px;overflow:hidden;border-radius:{s(26)}">
  {photo(int(250 * scale) if not compact else int(190 * scale), 0)}
  <div style="padding:{s(24)} {s(28)} {s(28)};display:flex;flex-direction:column;gap:{s(14)}">
    <div style="display:flex;flex-wrap:wrap;gap:{s(8)}">
      <span style="display:inline-flex;align-items:center;gap:{s(6)};padding:{s(6)} {s(12)};border-radius:999px;background:{TEAL};color:#fff;font-size:{s(16)};font-weight:800">{tick("#fff", int(16 * scale))}WhatsApp verified</span>
      <span style="display:inline-flex;align-items:center;gap:{s(6)};padding:{s(6)} {s(12)};border-radius:999px;background:#FFF3D6;color:#7A5400;font-size:{s(16)};font-weight:800">{tick("#7A5400", int(16 * scale))}Reviewed by Easy Rent</span></div>
    <div style="font-size:{s(30)};font-weight:800;letter-spacing:-.02em">2BR Apartment in Nugegoda</div>
    <div style="display:flex;align-items:baseline;gap:{s(10)}"><span style="font-size:{s(36)};font-weight:800;color:{TEAL};letter-spacing:-.02em">Rs. 55,000</span>
      <span style="font-size:{s(18)};font-weight:600;color:{MUTED}">/ month · 2 months deposit</span></div>
    <div style="display:flex;flex-wrap:wrap;gap:{s(8)}">{chips}</div>
    <div style="display:flex;gap:{s(12)};margin-top:{s(6)}">
      <span style="flex:1;height:{s(58)};border-radius:{s(16)};background:{TEAL};color:#fff;display:flex;align-items:center;justify-content:center;gap:{s(10)};font-size:{s(21)};font-weight:800">{PHONE_ICON.format(s=int(22 * scale), c="#fff")}Call</span>
      <span style="flex:1;height:{s(58)};border-radius:{s(16)};background:{WA};color:#063D1E;display:flex;align-items:center;justify-content:center;gap:{s(10)};font-size:{s(21)};font-weight:800">{WA_ICON.format(s=int(24 * scale), c="#063D1E")}WhatsApp</span>
    </div>
  </div>
</div>"""


def page(w, h, body, bg=PAPER):
    return (f'<!doctype html><html><head><meta charset="utf-8"><style>:root{{--w:{w}px;--h:{h}px}}{CSS}'
            f'body{{background:{bg}}}</style></head><body>{body}</body></html>')


def watermark(size, x, y, opacity=0.07, colour="#fff"):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;opacity:{opacity}">{house(size, colour, 5)}</div>'


def post_frame(bg, headline_si, headline_en, inner, dark=False, foot_si="දැන්වීම් නොමිලේ", foot_en="Free to list",
               behind=""):
    ink = "#fff" if dark else INK
    soft = "rgba(255,255,255,.76)" if dark else "rgba(31,41,51,.64)"
    chip_bg, chip_fg = (GOLD, INK) if dark else (TEAL, "#fff")
    return page(1080, 1080, f"""
{behind}
<div style="position:absolute;inset:0;padding:64px 72px;color:{ink};display:flex;flex-direction:column">
  {lockup(54, dark)}
  <h1 class="si" style="margin-top:46px;font-size:64px;line-height:1.3;font-weight:800;letter-spacing:-.01em">{headline_si}</h1>
  <p style="margin-top:14px;font-size:31px;line-height:1.35;font-weight:700;color:{soft};letter-spacing:-.01em">{headline_en}</p>
  <div style="flex:1;display:flex;align-items:center;justify-content:center;padding-bottom:76px">{inner}</div>
</div>
<div class="foot" style="color:{ink}"><span>easyrent.lk</span>
  <span class="chip" style="background:{chip_bg};color:{chip_fg};gap:0"><span class="si">{foot_si}</span>&nbsp;·&nbsp;{foot_en}</span></div>""", bg)


def skyline(width=1640, height=200):
    """A golden-hour Sri Lankan street: houses in the brand-mark shape, an apartment block, an annex, palms and a solar
    roof line. Windows glow gold — the lights stay on, which is the power-backup story without saying a word."""
    W, H = width, height
    g = []
    lit, dark = "#FFD36B", "#0C4E4C"

    def palm(x, h, s=1.0):
        top = H - h
        leaves = "".join(
            f'<path d="M{x} {top} q{dx * 0.5 * s} {-18 * s} {dx * s} {dy * s}" fill="none" stroke="#0B3F3D" stroke-width="{7 * s}" stroke-linecap="round"/>'
            for dx, dy in ((-46, 14), (46, 14), (-36, 30), (38, 30), (-14, 34), (16, 36)))
        return (f'<path d="M{x} {H} C {x - 8 * s} {H - h * 0.5} {x + 6 * s} {top + 20} {x} {top}" fill="none" stroke="#0B3F3D" '
                f'stroke-width="{8 * s}" stroke-linecap="round"/>{leaves}')

    def house_shape(x, w, h, fill, door=True, solar=False, windows=2):  # solar kept for call sites; not drawn
        # The brand mark's rounded-gable silhouette, stretched to (w, h) and sat on the ground line.
        k = 0.15
        y = H - h
        out = [f'<g transform="translate({x} {y}) scale({w / 100} {h / 100})">'
               f'<path d="{HOUSE_D}" transform="translate(-20 -21) scale(1.667 1.639)" fill="{fill}"/></g>']
        ww, wh = w * 0.14, h * 0.16
        for i in range(windows):
            wx = x + w * (0.2 + 0.46 * i / max(windows - 1, 1)) if windows > 1 else x + w * 0.43
            out.append(f'<rect x="{wx:.0f}" y="{y + h * 0.5:.0f}" width="{ww:.0f}" height="{wh:.0f}" rx="3" fill="{lit}"/>')
        if door:
            out.append(f'<rect x="{x + w * 0.44:.0f}" y="{H - h * 0.3:.0f}" width="{w * 0.12:.0f}" height="{h * 0.3:.0f}" rx="3" fill="{dark}"/>')
        return "".join(out)

    def block(x, w, floors, fill):
        fh = 30
        h = floors * fh + 20
        y = H - h
        out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{fill}"/>',
               f'<rect x="{x - 6}" y="{y - 8}" width="{w + 12}" height="12" rx="5" fill="{fill}"/>']
        cols = max(2, int(w // 34))
        for f in range(floors):
            for c in range(cols):
                on = (f * 7 + c * 3 + x) % 5 != 0
                out.append(f'<rect x="{x + 12 + c * (w - 24) / cols:.0f}" y="{y + 16 + f * fh}" width="{(w - 24) / cols - 10:.0f}" '
                           f'height="16" rx="3" fill="{lit if on else dark}"/>')
        return "".join(out)

    g.append(f'<rect x="0" y="{H - 26}" width="{W}" height="26" fill="#0A3836"/>')
    g.append(f'<rect x="0" y="{H - 26}" width="{W}" height="4" fill="#F2B530" opacity=".55"/>')
    # Back row, lighter (distance), then the front row.
    back = "#2A7C77"
    g += [block(120, 120, 4, back), block(880, 140, 5, back), block(1430, 110, 4, back),
          house_shape(560, 120, 110, back, windows=2), house_shape(1240, 120, 100, back)]
    front = "#145F5C"
    g += [palm(40, 170, 1.0), house_shape(70, 150, 120, front, windows=2, solar=True), block(250, 130, 3, front),
          palm(410, 150, 0.9), house_shape(430, 130, 104, front), house_shape(690, 170, 132, front, windows=2, solar=True),
          palm(880, 160, 1.0), block(905, 120, 4, front), house_shape(1050, 140, 112, front),
          palm(1215, 150, 0.9), house_shape(1240, 150, 126, front, windows=2, solar=True), block(1410, 150, 3, front),
          palm(1590, 170, 1.0)]
    return f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="position:absolute;left:0;bottom:0">{"".join(g)}</svg>'


def mini_card(title, place, rent, chips, hue, rot, left, top, z):
    chip = "".join(f'<span style="padding:5px 10px;border-radius:999px;background:{TINT};color:{STRONG};font-size:13px;font-weight:700">{c}</span>'
                   for c in chips)
    return f"""
<div class="card" style="position:absolute;left:{left}px;top:{top}px;width:270px;overflow:hidden;border-radius:20px;
     transform:rotate({rot}deg);z-index:{z};box-shadow:0 24px 50px rgba(0,0,0,.35)">
  {photo(118, hue)}
  <div style="padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px">
    <div style="display:flex;gap:6px">
      <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:{TEAL};color:#fff;font-size:12px;font-weight:800">{tick("#fff", 12)}WhatsApp verified</span>
      <span style="display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;background:#FFF3D6;color:#7A5400;font-size:12px;font-weight:800">{tick("#7A5400", 12)}Reviewed</span></div>
    <b style="font-size:18px;font-weight:800;letter-spacing:-.01em">{title} · {place}</b>
    <div style="display:flex;align-items:baseline;gap:6px"><span style="font-size:22px;font-weight:800;color:{TEAL}">Rs. {rent}</span>
      <span style="font-size:13px;font-weight:600;color:{MUTED}">/ month</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">{chip}</div>
  </div>
</div>"""


def hero_cover():
    # Safe zones: phones show the middle ~1100px (x≈270–1370); the profile picture covers the bottom-left on desktop.
    # Text sits at x 290–960, cards at 1000–1370, the skyline is decoration and may be cropped anywhere.
    pills = "".join(
        f'<span class="chip" style="height:46px;font-size:19px;padding:0 18px;background:{bg};color:{fg}">{icon}{text}</span>'
        for icon, text, bg, fg in ((tick(INK, 20), "Free to list", GOLD, INK),
                                   (tick("#fff", 20), "Every number verified", "rgba(255,255,255,.14)", "#fff"),
                                   ("☀&nbsp;", "Power backup", "rgba(255,255,255,.14)", "#fff")))
    return f"""
<div style="position:absolute;inset:0;overflow:hidden;
  background:radial-gradient(circle at 78% 18%, rgba(242,181,48,.55) 0, rgba(242,181,48,.18) 18%, rgba(242,181,48,0) 38%),
             linear-gradient(160deg,#0A4240 0%,#0F5C5A 52%,#1B7A72 100%)">
  <div style="position:absolute;left:1240px;top:28px;width:150px;height:150px;border-radius:50%;
       background:radial-gradient(circle,#FFE29A 0,#F2B530 60%,rgba(242,181,48,0) 72%)"></div>
  {skyline()}
  <div style="position:absolute;left:290px;top:52px;width:700px;color:#fff">
    <div style="display:flex;align-items:center;gap:14px">{house(46, "#fff", 8)}
      <span style="font-size:22px;font-weight:700;letter-spacing:.22em">EASY RENT</span>
      <span style="margin-left:8px;padding:6px 14px;border-radius:999px;border:1.5px solid rgba(255,255,255,.4);font-size:17px;font-weight:700">easyrent.lk</span></div>
    <h1 class="si" style="margin-top:22px;font-size:70px;line-height:1.22;font-weight:800;letter-spacing:-.01em;
        text-shadow:0 4px 24px rgba(0,0,0,.25)">ගෙදර හොයන එක,<br><span style="color:{GOLD}">දැන් ලේසියි.</span></h1>
    <p style="margin-top:12px;font-size:27px;font-weight:700;color:rgba(255,255,255,.85)">Houses and apartments for rent across Sri Lanka.</p>
    <div style="margin-top:22px;display:flex;gap:10px">{pills}</div>
  </div>
  {mini_card("3BR House", "Maharagama", "85,000", ["☀ Solar", "📶 Fiber"], 1, -8, 955, 118, 1)}
  {mini_card("2BR Apartment", "Nugegoda", "55,000", ["⚡ Generator", "💧 Mains + Tank"], 0, 5, 1080, 66, 2)}
</div>"""


def images():
    yield "profile-picture-720.png", 720, 720, page(720, 720, f"""
<div style="position:absolute;inset:0;background:{TEAL};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px">
  {house(330, "#fff", 6.5)}
  <span style="color:#fff;font-size:54px;font-weight:700;letter-spacing:.2em;margin-left:.2em">EASY RENT</span>
</div>""")

    # Cover: Facebook shows the middle ~1100px on phones, and the profile picture now sits over the bottom-left,
    # so text stays between x≈290 and x≈1000 and above y≈420.
    yield "cover-photo-1640x624.png", 1640, 624, page(1640, 624, f"""
<div style="position:absolute;inset:0;background:{TEAL};overflow:hidden">
  {watermark(900, -200, -180, 0.06)}
  <div style="position:absolute;left:290px;top:78px;width:720px;color:#fff">
    <h1 class="si" style="font-size:62px;line-height:1.3;font-weight:800">ලංකාවේ ගෙවල් කුලියට,<br>එකම තැනකින්.</h1>
    <p style="margin-top:14px;font-size:30px;font-weight:700;color:rgba(255,255,255,.82)">Houses and apartments for rent in Sri Lanka.</p>
    <div style="margin-top:28px;display:flex;gap:12px">
      <span class="chip" style="background:{GOLD};color:{INK}">Free to list</span>
      <span class="chip" style="background:rgba(255,255,255,.14);color:#fff">Verified numbers</span>
      <span class="chip" style="background:rgba(255,255,255,.14);color:#fff">easyrent.lk</span></div>
  </div>
  <div class="phone" style="position:absolute;left:1050px;top:60px;width:360px;height:640px;transform:rotate(4deg)">
    <div class="screen" style="padding:22px 14px">{listing_card(310, 0.6)}</div></div>
</div>""")

    yield "cover-photo-hero-1640x624.png", 1640, 624, page(1640, 624, hero_cover())

    checks = [("දැන්වීම දාන්න ගාස්තුවක් නෑ", "No listing fee"), ("ගෙවල් හොයන්නත් නොමිලේ", "Free to search"),
              ("හැම අංකයක්ම WhatsApp එකෙන් තහවුරු කරලා", "Every number verified"),
              ("කෙටි කාලෙට හෝ දිගු කාලෙට", "Short or long-term rentals")]
    rows = "".join(f'<div style="display:flex;align-items:center;gap:18px">{tick()}<span class="si" style="font-size:31px;font-weight:700">{si}</span>'
                   f'<span style="font-size:22px;font-weight:600;opacity:.72">{en}</span></div>' for si, en in checks)
    yield "post-1-launch.png", 1080, 1080, post_frame(TEAL,
        "ලංකාවේ ගෙවල් කුලියට. දැන්වීම දාන්න නොමිලේ.",
        "Houses and apartments for rent in Sri Lanka, from owners and agents.",
        f'<div style="width:100%;display:flex;flex-direction:column;gap:26px">{rows}</div>',
        dark=True, behind=watermark(560, 600, 470, 0.07))

    tiles = "".join(f'<div style="border-radius:10px;overflow:hidden">{photo(64, i)}</div>' for i in range(3))
    me = lambda body: (f'<div style="align-self:flex-end;max-width:470px;background:#D9FDD3;border-radius:18px 6px 18px 18px;'
                       f'padding:12px 16px;display:flex;flex-direction:column;gap:10px">{body}</div>')
    us = lambda text: (f'<div style="align-self:flex-start;max-width:560px;background:#fff;border-radius:6px 18px 18px 18px;padding:12px 18px">'
                       f'<span class="si" style="font-size:20px;font-weight:600;line-height:1.5">{text}</span></div>')
    say = lambda text: f'<span class="si" style="font-size:20px;font-weight:600;line-height:1.5">{text}</span>'
    chat = f"""
<div class="card" style="width:860px;padding:20px 28px;display:flex;flex-direction:column;gap:10px;background:#EFEAE2">
  <div style="display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid rgba(0,0,0,.08)">
    <span style="width:48px;height:48px;border-radius:50%;background:{TEAL};display:grid;place-items:center">{house(32, "#fff", 8)}</span>
    <span style="flex:1"><b style="display:block;font-size:22px;font-weight:800">Easy Rent</b>
      <span style="font-size:17px;font-weight:600;color:{MUTED}">WhatsApp · {WHATSAPP_NUMBER}</span></span>
    {WA_ICON.format(s=32, c=WA)}</div>
  {me(f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">{tiles}</div>' + say("ලිපිනය: පන්සල ළඟ, හොරණ. මාසෙට රු. 45,000."))}
  {us("ස්තූතියි! කරන්ට් ගියාම බැකප් තියෙනවද? වතුර එන්නේ කොහෙන්ද? ෆයිබර් තියෙනවද?")}
  {me(say("සෝලර් තියෙනවා. මේන්ස් + ටැංකිය. SLT ෆයිබර්."))}
  {us("හරි! අපි චෙක් කරලා easyrent.lk එකේ දාලා ලින්ක් එක එවන්නම් 🏠")}
</div>"""
    yield "post-2-whatsapp-list.png", 1080, 1080, post_frame(PAPER,
        "ෆොටෝ ටිකක් WhatsApp කරන්න. ඉතුරු ටික අපි අහගන්නම්.",
        "Send the photos and address. We ask the rest and list it, free.", chat,
        foot_si="ගාස්තුවක් නෑ", foot_en="Free to list")

    def filter_row(label_si, label_en, options, chosen):
        chips = "".join(
            f'<span style="padding:12px 22px;border-radius:999px;font-size:22px;font-weight:700;'
            f'{"background:" + TEAL + ";color:#fff" if o in chosen else "background:#F1EEE7;color:" + INK}">{o}</span>' for o in options)
        return (f'<div style="display:flex;flex-direction:column;gap:14px"><div style="display:flex;align-items:baseline;gap:12px">'
                f'<span class="si" style="font-size:26px;font-weight:800">{label_si}</span>'
                f'<span style="font-size:19px;font-weight:600;color:{MUTED}">{label_en}</span></div>'
                f'<div style="display:flex;flex-wrap:wrap;gap:10px">{chips}</div></div>')
    filters = (f'<div class="card" style="width:860px;padding:30px 38px;display:flex;flex-direction:column;gap:20px;color:{INK}">'
               + filter_row("විදුලි බැකප්", "Power backup", ["Generator", "Solar", "UPS", "Generator + Solar"], {"Solar", "Generator + Solar"})
               + filter_row("වතුර", "Water source", ["Mains", "Tank", "Borehole", "Mains + Tank"], {"Mains + Tank"})
               + filter_row("ෆයිබර් ඉන්ටර්නෙට්", "Fiber internet", ["Fiber available"], {"Fiber available"})
               + f'<div class="si" style="height:64px;border-radius:18px;background:{TEAL};color:#fff;display:grid;place-items:center;font-size:24px;font-weight:800">ගෙවල් පෙන්නන්න → Show homes</div></div>')
    yield "post-3-power-water-fiber.png", 1080, 1080, post_frame(INK,
        "කරන්ට් ගියත් ලයිට් තියෙන ගෙයක් හොයන්න.",
        "Filter by power backup, water and fiber.", filters, dark=True,
        behind=watermark(520, 640, 520, 0.05))

    def mine(title, area, rent, hue):
        return (f'<div style="display:flex;align-items:center;gap:20px;padding:16px 0;border-top:1px solid #ECE8DF">'
                f'<div style="width:96px;border-radius:14px;overflow:hidden;flex:none">{photo(70, hue)}</div>'
                f'<span style="flex:1;display:flex;flex-direction:column;gap:4px"><b style="font-size:24px;font-weight:800">{title}</b>'
                f'<span style="font-size:19px;font-weight:600;color:{MUTED}">{area} · Rs. {rent} / month</span></span>'
                f'<span style="padding:8px 16px;border-radius:999px;background:{TINT};color:{STRONG};font-size:18px;font-weight:800">Active</span></div>')
    portfolio = (f'<div class="card" style="width:860px;padding:26px 36px 12px">'
                 f'<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:14px">'
                 f'<span style="font-size:26px;font-weight:800">My listings</span>'
                 f'<span style="display:flex;gap:10px"><span style="display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;background:{GOLD};color:{INK};font-size:19px;font-weight:800">'
                 f'{tick(INK, 18)}Verified agent</span>'
                 f'<span style="padding:10px 18px;border-radius:999px;background:{TEAL};color:#fff;font-size:19px;font-weight:700">Unlimited</span></span></div>'
                 + mine("3BR House", "Maharagama", "85,000", 0) + mine("2BR Apartment", "Nugegoda", "55,000", 1)
                 + mine("Annex", "Kottawa", "30,000", 2) + mine("4BR House", "Kandy", "120,000", 0) + '</div>')
    yield "post-4-brokers.png", 1080, 1080, post_frame(TINT,
        "බ්‍රෝකර් කෙනෙක්ද? ඔයාගේ ගෙවල් ඔක්කොම එක තැනක.",
        "Send all your properties on WhatsApp. We list them, with a free Verified agent badge.", portfolio,
        foot_si="ඒජන්ට්ලාටත් නොමිලේ", foot_en="Free for agents")

    yield "post-5-direct-contact.png", 1080, 1080, post_frame(PAPER,
        "කැමති ගෙදර හම්බුණාද? කෙලින්ම කතා කරන්න.",
        "Call or WhatsApp the advertiser. Free, and you don't even need an account.",
        f'<div style="transform:rotate(-1.5deg);margin-top:10px">{listing_card(600, 0.92, compact=True)}</div>',
        foot_si="හොයන්න නොමිලේ", foot_en="Free to search")

    def step(n, si, en, colour, fg):
        return (f'<div style="display:flex;align-items:center;gap:24px;padding:26px 30px;border-radius:24px;background:{colour};color:{fg}">'
                f'<span style="width:58px;height:58px;border-radius:50%;background:{"rgba(255,255,255,.18)" if fg == "#fff" else TINT};'
                f'color:{fg if fg == "#fff" else TEAL};display:grid;place-items:center;font-size:26px;font-weight:800;flex:none">{n}</span>'
                f'<span style="display:flex;flex-direction:column;gap:4px"><span class="si" style="font-size:29px;font-weight:800">{si}</span>'
                f'<span style="font-size:20px;font-weight:600;opacity:.72">{en}</span></span></div>')
    checked = ('<div style="width:100%;display:flex;flex-direction:column;gap:16px">'
               + step("1", "අංකය WhatsApp එකෙන් තහවුරු කරනවා", "The contact number is verified on WhatsApp", "#fff", INK)
               + step("2", "අපේ කණ්ඩායම දැන්වීම බලනවා", "Automated checks, then a review by our team", "#fff", INK)
               + step("3", "ඊට පස්සේ තමයි පළ වෙන්නේ", "Then it goes live with a ‘Reviewed by Easy Rent’ stamp", TEAL, "#fff")
               + '</div>')
    yield "post-6-checked.png", 1080, 1080, post_frame(PAPER,
        "පළ වෙන්න කලින්ම අපි චෙක් කරනවා.",
        "Checked before it goes live, so you rent with confidence.", checked)


    def tip(n, si, en, good=False):
        mark = (f'<span style="width:54px;height:54px;border-radius:50%;background:{TEAL if good else "#FBE3DF"};'
                f'color:{"#fff" if good else "#B4321E"};display:grid;place-items:center;font-size:26px;font-weight:800;flex:none">'
                f'{"✓" if good else "✕"}</span>')
        return (f'<div style="display:flex;align-items:center;gap:22px;padding:20px 0;{"border-top:1px solid #ECE8DF;" if n > 1 else ""}">{mark}'
                f'<span style="display:flex;flex-direction:column;gap:4px"><span class="si" style="font-size:27px;font-weight:800">{si}</span>'
                f'<span style="font-size:19px;font-weight:600;color:{MUTED}">{en}</span></span></div>')
    tips = ('<div class="card" style="width:880px;padding:10px 40px">'
            + tip(1, "ගෙදර බලන්න කලින් ඇඩ්වාන්ස් ගෙවන්න එපා", "Never pay an advance before you see the house")
            + tip(2, "ගෙදරට ගිහින්ම බලන්න", "Visit the property in person", True)
            + tip(3, "ලිඛිත ගිවිසුමක් සහ රිසිට් එකක් ගන්න", "Get a written agreement and a receipt for the deposit", True)
            + tip(4, "“WhatsApp verified” ලකුණ බලන්න", "Look for the WhatsApp verified stamp on Easy Rent", True)
            + '</div>')
    yield "post-7-safety-tips.png", 1080, 1080, post_frame(TINT,
        "ගෙයක් කුලියට ගන්න කලින්, මේ 4 මතක තියාගන්න.",
        "Renting safely: four things to remember.", tips,
        foot_si="ආරක්ෂිතව කුලියට", foot_en="Rent safely")

    stat = lambda label, value: (f'<div style="display:flex;justify-content:space-between;align-items:baseline;padding:10px 0">'
                                 f'<span style="font-size:22px;font-weight:600">{label}</span><b style="font-size:24px;font-weight:800">{value}</b></div>')
    report = f"""
<div class="card" style="width:820px;padding:20px 28px;display:flex;flex-direction:column;gap:12px;background:#EFEAE2">
  <div style="display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid rgba(0,0,0,.08)">
    <span style="width:48px;height:48px;border-radius:50%;background:{TEAL};display:grid;place-items:center">{house(32, "#fff", 8)}</span>
    <span style="flex:1"><b style="display:block;font-size:22px;font-weight:800">Easy Rent</b>
      <span style="font-size:17px;font-weight:600;color:{MUTED}">WhatsApp · every Monday</span></span>
    {WA_ICON.format(s=32, c=WA)}</div>
  <div style="align-self:flex-start;width:600px;background:#fff;border-radius:6px 18px 18px 18px;padding:18px 24px">
    <b style="display:block;font-size:24px;font-weight:800;margin-bottom:6px">📊 Your listing report</b>
    <span style="display:block;font-size:19px;font-weight:600;color:{MUTED};margin-bottom:6px">Hi Nimal, here's how you did last week.</span>
    {stat("👁 Views", "412")}{stat("📈 Trend", "Up 18%")}{stat("🏠 Listings", "3")}{stat("⭐ Best performer", "3BR House, Maharagama")}
  </div>
</div>"""
    yield "post-8-weekly-report.png", 1080, 1080, post_frame(PAPER,
        "ඔයාගේ ගෙදර කීදෙනෙක් බැලුවද? හැම සතියෙම WhatsApp එකට.",
        "Every week, a WhatsApp report on how many people saw your listing.", report)


def main():
    browser = next((b for b in BROWSERS if Path(b).exists()), None) or shutil.which("google-chrome") or shutil.which("chromium")
    if not browser:
        sys.exit("Needs Google Chrome, Microsoft Edge or Brave to render the images.")
    OUT.mkdir(exist_ok=True)
    only = set(sys.argv[1:])
    with tempfile.TemporaryDirectory() as tmp:
        for name, w, h, html in images():
            if only and not any(o in name for o in only):
                continue
            src = Path(tmp) / (name + ".html")
            src.write_text(html, encoding="utf-8")
            subprocess.run([browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            f"--window-size={w},{h}", "--virtual-time-budget=6000", f"--user-data-dir={tmp}/profile",
                            f"--screenshot={OUT / name}", src.as_uri()],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            print("wrote", name)


if __name__ == "__main__":
    main()
