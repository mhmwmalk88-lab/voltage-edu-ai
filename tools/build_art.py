# -*- coding: utf-8 -*-
"""Generates the original SVG illustrations used by VOLTAGE EDU AI into static/art/."""
from pathlib import Path
import hashlib
OUT = Path(__file__).resolve().parent.parent / "static" / "art"
OUT.mkdir(parents=True, exist_ok=True)

def wrap(inner, c1, c2, uid):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200"><defs>
<linearGradient id="g{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>
<radialGradient id="s{uid}" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="240" height="200" rx="26" fill="url(#g{uid})"/><rect width="240" height="200" rx="26" fill="url(#s{uid})"/>
<circle cx="28" cy="30" r="5" fill="#fff" opacity=".5"/><circle cx="212" cy="40" r="3.5" fill="#fff" opacity=".6"/><circle cx="205" cy="165" r="6" fill="#fff" opacity=".35"/>
{inner}</svg>'''

def face(x, y, s=1, mood="smile"):
    m = {"smile": f'<path d="M{x-9*s} {y+8*s}q{9*s} {10*s} {18*s} 0" fill="none" stroke="#3b2a1e" stroke-width="{3*s}" stroke-linecap="round"/>',
         "open": f'<path d="M{x-8*s} {y+6*s}q{8*s} {14*s} {16*s} 0z" fill="#7a2b2b"/>'}[mood]
    return (f'<circle cx="{x-11*s}" cy="{y-4*s}" r="{3.2*s}" fill="#2b1d14"/><circle cx="{x+11*s}" cy="{y-4*s}" r="{3.2*s}" fill="#2b1d14"/>'
            f'<circle cx="{x-18*s}" cy="{y+5*s}" r="{4*s}" fill="#ff8f8f" opacity=".6"/><circle cx="{x+18*s}" cy="{y+5*s}" r="{4*s}" fill="#ff8f8f" opacity=".6"/>' + m)

def kid(x, y, skin="#f2c49b", hair="#2d1f17", shirt="#fff", s=1, girl=False, mood="smile"):
    h = f'<path d="M{x-30*s} {y-6*s}q0 -{38*s} {30*s} -{38*s}t{30*s} {38*s}q-{14*s} -{14*s} -{30*s} -{14*s}t-{30*s} {14*s}z" fill="{hair}"/>'
    if girl:
        h += (f'<rect x="{x-34*s}" y="{y-8*s}" width="{12*s}" height="{40*s}" rx="{6*s}" fill="{hair}"/>'
              f'<rect x="{x+22*s}" y="{y-8*s}" width="{12*s}" height="{40*s}" rx="{6*s}" fill="{hair}"/>')
    return (f'<path d="M{x-34*s} {y+78*s}q0 -{34*s} {34*s} -{34*s}t{34*s} {34*s}z" fill="{shirt}"/>'
            f'<circle cx="{x}" cy="{y+10*s}" r="{30*s}" fill="{skin}"/>' + h + face(x, y+12*s, s, mood))

def m_school():
    return ('<rect x="55" y="80" width="130" height="80" rx="8" fill="#fff"/><path d="M45 84l75-46 75 46z" fill="#ffd166"/>'
            '<rect x="108" y="116" width="24" height="44" rx="4" fill="#ff7a59"/><rect x="68" y="98" width="24" height="24" rx="4" fill="#6ec6ff"/>'
            '<rect x="148" y="98" width="24" height="24" rx="4" fill="#6ec6ff"/><path d="M120 38V18" stroke="#fff" stroke-width="4"/>'
            '<path d="M120 18h26l-7 7 7 7h-26z" fill="#ff4f81"/>' + kid(40, 110, s=.55, shirt="#7bd88f", mood="open") + kid(205, 110, s=.55, shirt="#ff9ecb", girl=True))

def m_prep():
    return ('<rect x="40" y="120" width="160" height="14" rx="7" fill="#fff" opacity=".9"/><rect x="58" y="134" width="10" height="36" fill="#fff" opacity=".8"/>'
            '<rect x="172" y="134" width="10" height="36" fill="#fff" opacity=".8"/><rect x="80" y="40" width="80" height="52" rx="6" fill="#0f2a44" stroke="#fff" stroke-width="5"/>'
            '<path d="M92 58h40M92 70h56M92 82h28" stroke="#9ee7ff" stroke-width="4" stroke-linecap="round"/>'
            + kid(52, 70, s=.5, shirt="#ffb347", hair="#3a2a1a") + kid(190, 70, s=.5, shirt="#b69bff", girl=True, mood="open"))

def m_secondary():
    return ('<path d="M30 150h180" stroke="#fff" stroke-width="6" stroke-linecap="round"/><rect x="62" y="108" width="116" height="42" rx="5" fill="#fff"/>'
            '<path d="M120 42l62 24-62 24-62-24z" fill="#15264d"/><path d="M82 78v24q38 22 76 0V78l-38 15z" fill="#233b7a"/>'
            '<path d="M178 66v34" stroke="#ffd166" stroke-width="4"/><circle cx="178" cy="104" r="6" fill="#ffd166"/>'
            '<path d="M108 128h24m-24 12h40" stroke="#6a5acd" stroke-width="5" stroke-linecap="round"/><circle cx="46" cy="50" r="10" fill="#ffe28a"/>')

def m_grade(n):
    return (f'<circle cx="120" cy="96" r="58" fill="#fff" opacity=".95"/><circle cx="120" cy="96" r="48" fill="none" stroke="#ffd166" stroke-width="6" stroke-dasharray="6 9"/>'
            f'<text x="120" y="116" text-anchor="middle" font-family="Arial,Tahoma,sans-serif" font-weight="900" font-size="64" fill="#2a2a7a">{n}</text>'
            '<path d="M70 164h100" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
            '<path d="M60 40l10 14 14-4-6 14 12 8-16 4-2 14-12-12-14 6 4-16-12-10 16-2z" fill="#fff" opacity=".7"/>')

def m_explain():
    return ('<rect x="44" y="46" width="152" height="92" rx="8" fill="#fff" stroke="#bfe9ff" stroke-width="6"/>'
            '<path d="M62 70h70M62 88h96M62 106h52" stroke="#2b6fdc" stroke-width="6" stroke-linecap="round"/><circle cx="168" cy="108" r="14" fill="#ffd166"/>'
            '<path d="M162 108l5 5 9-11" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M44 150h152" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
            '<path d="M178 26l22 22-34 12z" fill="#ffd166"/>')

def m_exam():
    return ('<rect x="68" y="30" width="104" height="132" rx="10" fill="#fff"/><path d="M86 62h68M86 82h68M86 102h40" stroke="#c0392b" stroke-width="5" stroke-linecap="round" opacity=".75"/>'
            '<circle cx="164" cy="128" r="30" fill="#ffd166"/><circle cx="164" cy="128" r="23" fill="#fff"/><path d="M164 112v18l12 7" stroke="#1b3a6b" stroke-width="5" fill="none" stroke-linecap="round"/>'
            '<path d="M95 136l9 9 20-23" stroke="#2ecc71" stroke-width="7" fill="none" stroke-linecap="round"/>')

def m_practice():
    return ('<path d="M120 36l14 30 33 4-25 22 8 33-30-17-30 17 8-33-25-22 33-4z" fill="#ffd166"/><path d="M60 150h120" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
            '<circle cx="48" cy="120" r="14" fill="#fff" opacity=".8"/><path d="M42 120l5 5 9-10" stroke="#2ecc71" stroke-width="4" fill="none"/>'
            '<circle cx="192" cy="114" r="12" fill="#fff" opacity=".8"/><path d="M186 114h12" stroke="#ff4f81" stroke-width="4"/>')

def m_pdf():
    return ('<rect x="70" y="30" width="100" height="130" rx="10" fill="#fff"/><rect x="84" y="94" width="72" height="28" rx="6" fill="#ff4f4f"/>'
            '<text x="120" y="114" text-anchor="middle" font-family="Arial" font-weight="900" font-size="19" fill="#fff">PDF</text>'
            '<path d="M86 66h50M86 78h60" stroke="#8aa" stroke-width="4" stroke-linecap="round"/><circle cx="172" cy="140" r="22" fill="none" stroke="#fff" stroke-width="7"/>'
            '<path d="M188 156l18 18" stroke="#fff" stroke-width="8" stroke-linecap="round"/>'
            '<text x="172" y="148" text-anchor="middle" font-family="Arial" font-weight="900" font-size="22" fill="#fff">?</text>')

def m_dict():
    return ('<path d="M52 52q34-14 68 6v100q-34-20-68-6z" fill="#fff"/><path d="M188 52q-34-14-68 6v100q34-20 68-6z" fill="#f4f0ff"/><path d="M120 58v100" stroke="#a88bff" stroke-width="4"/>'
            '<text x="86" y="104" text-anchor="middle" font-family="Tahoma,Arial" font-weight="900" font-size="38" fill="#7a4cff">أ</text>'
            '<text x="154" y="104" text-anchor="middle" font-family="Arial" font-weight="900" font-size="38" fill="#ff4f81">A</text>'
            '<path d="M64 126h42M134 126h42" stroke="#bbb" stroke-width="4" stroke-linecap="round"/>')

def m_units():
    return ('<rect x="48" y="104" width="144" height="36" rx="8" fill="#fff"/><rect x="60" y="68" width="120" height="36" rx="8" fill="#ffe28a"/>'
            '<rect x="74" y="34" width="92" height="34" rx="8" fill="#9fe3ff"/><path d="M62 122h50M76 86h40M92 51h30" stroke="#2a3a8a" stroke-width="5" stroke-linecap="round"/>'
            '<path d="M40 160h160" stroke="#fff" stroke-width="7" stroke-linecap="round"/>')

def m_review():
    return ('<circle cx="120" cy="92" r="56" fill="#fff" opacity=".95"/><path d="M84 92a36 36 0 0 1 62-25" fill="none" stroke="#2f80ed" stroke-width="9" stroke-linecap="round"/>'
            '<path d="M146 52l2 22-22-2z" fill="#2f80ed"/><path d="M156 92a36 36 0 0 1-62 25" fill="none" stroke="#ff7a59" stroke-width="9" stroke-linecap="round"/>'
            '<path d="M94 132l-2-22 22 2z" fill="#ff7a59"/><circle cx="120" cy="92" r="12" fill="#ffd166"/>')

def m_final():
    return ('<path d="M92 40h56v36q0 28-28 34-28-6-28-34z" fill="#ffd166"/><path d="M92 50H72q0 28 24 34M148 50h20q0 28-24 34" fill="none" stroke="#ffd166" stroke-width="8"/>'
            '<rect x="108" y="108" width="24" height="26" fill="#ffb300"/><rect x="88" y="134" width="64" height="16" rx="6" fill="#ff8f00"/>'
            '<path d="M120 54l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="#fff"/>')

SUBJ = {
 "arabic": ('<rect x="58" y="44" width="124" height="112" rx="10" fill="#fff"/><text x="120" y="118" text-anchor="middle" font-family="Tahoma,Arial" font-weight="900" font-size="78" fill="#c0392b">ع</text><path d="M78 140h84" stroke="#e6a" stroke-width="5" stroke-linecap="round"/>', ("#ff7a59", "#c2185b")),
 "english": ('<rect x="58" y="44" width="124" height="112" rx="10" fill="#fff"/><text x="120" y="116" text-anchor="middle" font-family="Georgia,Arial" font-weight="900" font-size="66" fill="#2a5bd7">Aa</text><path d="M78 140h84" stroke="#9bb8ff" stroke-width="5" stroke-linecap="round"/>', ("#3aa0ff", "#5b3fd1")),
 "math": ('<text x="70" y="96" font-family="Arial" font-weight="900" font-size="52" fill="#fff">+</text><text x="120" y="96" font-family="Arial" font-weight="900" font-size="52" fill="#ffe28a">×</text><text x="160" y="96" font-family="Arial" font-weight="900" font-size="52" fill="#fff">÷</text><rect x="62" y="112" width="116" height="40" rx="10" fill="#fff"/><text x="120" y="142" text-anchor="middle" font-family="Arial" font-weight="900" font-size="30" fill="#2a8a5e">π = 3.14</text>', ("#2bd48a", "#1b7f9e")),
 "science": ('<path d="M104 40h32M112 40v42l-36 58q-6 14 10 14h68q16 0 10-14l-36-58V40" fill="#fff" fill-opacity=".85" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M88 128h64l14 24H74z" fill="#7cf29a"/><circle cx="108" cy="116" r="5" fill="#fff"/><circle cx="128" cy="104" r="4" fill="#fff"/>', ("#33d6a6", "#2b6cd3")),
 "social": ('<circle cx="120" cy="92" r="56" fill="#fff" opacity=".9"/><path d="M64 92h112M120 36q-40 56 0 112M120 36q40 56 0 112" fill="none" stroke="#2f80ed" stroke-width="5"/><path d="M92 70q16-10 30 4t-4 26-30-6z" fill="#34c77b"/><path d="M128 100q18-6 26 8t-14 22z" fill="#34c77b"/>', ("#f2a33a", "#c24d2c")),
 "ict": ('<rect x="52" y="48" width="136" height="88" rx="10" fill="#fff"/><rect x="62" y="58" width="116" height="68" rx="5" fill="#12294a"/><path d="M76 78l14 10-14 10M100 100h30" stroke="#6ef2a8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 150h160l-14-14H54z" fill="#fff" opacity=".85"/>', ("#6a5cff", "#17b6d6")),
 "religion": ('<path d="M120 36q-48 6-48 56t48 56q-26-8-34-34t8-44 26-34z" fill="#ffe28a"/><circle cx="148" cy="62" r="8" fill="#fff"/><path d="M60 156h120" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M84 156v-24q0-18 14-18t14 18v24M128 156v-30h28v30" fill="#fff" opacity=".85"/>', ("#14b8a6", "#2563eb")),
 "physics": ('<circle cx="120" cy="96" r="12" fill="#fff"/><ellipse cx="120" cy="96" rx="68" ry="26" fill="none" stroke="#fff" stroke-width="6"/><ellipse cx="120" cy="96" rx="68" ry="26" fill="none" stroke="#ffe28a" stroke-width="6" transform="rotate(60 120 96)"/><ellipse cx="120" cy="96" rx="68" ry="26" fill="none" stroke="#9fe3ff" stroke-width="6" transform="rotate(120 120 96)"/>', ("#7c4dff", "#00b0ff")),
 "chemistry": ('<path d="M96 40h48M108 40v36l-34 62q-6 14 10 14h72q16 0 10-14l-34-62V40" fill="#fff" fill-opacity=".85" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M84 124h72l12 28H72z" fill="#ff6bd6"/><circle cx="104" cy="110" r="6" fill="#fff"/><circle cx="130" cy="96" r="5" fill="#fff"/>', ("#ff5db1", "#6c3fe0")),
 "biology": ('<path d="M120 164c-66-40-58-92-14-108 34-12 68 10 66 46-2 28-24 48-52 62z" fill="#fff" opacity=".28" stroke="#fff" stroke-width="6"/><path d="M96 142c14-30 30-44 60-62M118 110l-18-4M134 94l-4-18M112 128l22 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="168" cy="52" r="14" fill="#ffe28a"/>', ("#52d273", "#168a6c")),
 "history": ('<path d="M52 82l68-40 68 40zM62 160h116M74 90v62m30-62v62m32-62v62m30-62v62" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="120" cy="66" r="8" fill="#ffe28a"/>', ("#d49a3a", "#8a4b1f")),
 "geography": ('<circle cx="120" cy="92" r="56" fill="#fff" opacity=".9"/><path d="M92 62q18-12 34 2t-6 28-30-6zM132 98q22-8 30 10t-18 24z" fill="#3ccf7f"/><path d="M64 92h112" stroke="#2f80ed" stroke-width="4"/><path d="M60 150h120" stroke="#fff" stroke-width="7" stroke-linecap="round"/>', ("#2f9bff", "#1a5fb4")),
 "geology": ('<path d="M44 160l48-92 32 52 28-74 48 114z" fill="#fff" opacity=".35" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="M100 82l12 36 8-12 10 14" fill="none" stroke="#ffe28a" stroke-width="6"/><path d="M60 170h120" stroke="#fff" stroke-width="7" stroke-linecap="round"/>', ("#b07a4c", "#6b3f2a")),
 "philosophy": ('<circle cx="120" cy="84" r="40" fill="#fff" opacity=".9"/><path d="M104 150v-20q0-14 16-14t16 14v20" fill="#fff"/><path d="M106 76q6-14 18-8t0 18v10" fill="none" stroke="#6a2fd0" stroke-width="7" stroke-linecap="round"/><circle cx="124" cy="112" r="4.5" fill="#6a2fd0"/>', ("#8e54e9", "#4776e6")),
 "psychology": ('<path d="M84 126q-28-6-24-40t40-40q18-14 40 0 36 4 36 40t-28 40v26H98z" fill="#fff" opacity=".9"/><path d="M104 74q10-10 22 0t-6 22v10" fill="none" stroke="#e0508a" stroke-width="6" stroke-linecap="round"/><circle cx="118" cy="120" r="4.5" fill="#e0508a"/>', ("#ff6b9d", "#c06c84")),
 "pure_math": ('<text x="120" y="96" text-anchor="middle" font-family="Arial" font-weight="900" font-size="64" fill="#fff">∫ x dx</text><path d="M52 150q40-78 136 0" fill="none" stroke="#ffe28a" stroke-width="7" stroke-linecap="round"/>', ("#00c9a7", "#3b6fd8")),
 "applied_math": ('<path d="M56 150h128" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M70 150l50-90 50 90z" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-width="6"/><circle cx="120" cy="60" r="14" fill="#ffe28a"/><path d="M120 74v34M120 108l-8-8M120 108l8-8" stroke="#ff5b5b" stroke-width="6" stroke-linecap="round"/>', ("#ff8a3d", "#d1345b")),
}
SUBJ["discover"] = SUBJ["science"]
SUBJ["default"] = (m_final(), ("#6a5cff", "#ff4f81"))

PALETTES = [("#ff4fa3", "#7a3cff"), ("#00d4ff", "#3a63ff"), ("#00e6a8", "#0a7ea4"), ("#ffb020", "#ff3d6e"),
            ("#b04dff", "#2f6bff"), ("#2effa0", "#00a2ff"), ("#ff6a3d", "#c2185b"), ("#ffd000", "#ff6a00")]

def save(name, inner, pal):
    uid = hashlib.md5(name.encode()).hexdigest()[:6]
    (OUT / f"{name}.svg").write_text(wrap(inner, pal[0], pal[1], uid), encoding="utf-8")

save("stage_primary", m_school(), ("#ffb020", "#ff3d6e"))
save("stage_prep", m_prep(), ("#00d4ff", "#3a63ff"))
save("stage_secondary", m_secondary(), ("#b04dff", "#2f6bff"))
for i in range(1, 7): save(f"grade_p{i}", m_grade(str(i)), PALETTES[i % 8])
for i in range(1, 4):
    save(f"grade_m{i}", m_grade(str(i)), PALETTES[(i + 2) % 8])
    save(f"grade_s{i}", m_grade(str(i)), PALETTES[(i + 5) % 8])
for k, f, p in [("explain", m_explain, ("#2bd48a", "#1b7f9e")), ("exam", m_exam, ("#ff5b5b", "#c2185b")),
                ("practice", m_practice, ("#ffb020", "#ff6a3d")), ("pdf", m_pdf, ("#6a5cff", "#17b6d6")),
                ("dict", m_dict, ("#a88bff", "#ff4f81"))]:
    save(f"mode_{k}", f(), p)
for k, f, p in [("units", m_units, ("#00d4ff", "#6a5cff")), ("review", m_review, ("#2effa0", "#00a2ff")),
                ("final", m_final, ("#ffd000", "#ff6a00"))]:
    save(f"misc_{k}", f(), p)
for k, (inner, pal) in SUBJ.items(): save(f"subj_{k}", inner, pal)

for s, (inner, _) in SUBJ.items():
    for n in range(1, 25):
        pal = PALETTES[(n * 3 + len(s)) % 8]
        badge = (f'<circle cx="198" cy="32" r="22" fill="#fff"/><text x="198" y="41" text-anchor="middle" '
                 f'font-family="Arial" font-weight="900" font-size="26" fill="{pal[1]}">{n}</text>')
        save(f"lesson_{s}_{n}", inner + badge, pal)
print("art files:", len(list(OUT.glob("*.svg"))))
