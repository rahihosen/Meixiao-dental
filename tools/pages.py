"""Build the inner pages and sitemap.xml.

Usage: python tools/pages.py

The header, footer, contact details and quote form are copied from index.html,
so change them there and run this again. The text of each page is below.
"""
import datetime
import html
import json
import pathlib
import re
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://rahihosen.github.io/Meixiao-dental/"
ARROW = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>'

home = (ROOT / "index.html").read_text(encoding="utf-8")


def part(pattern):
    return re.search(pattern, home, re.S).group(0)


def relink(text):
    """Links that work inside the landing page, made to work from any page."""
    text = text.replace('href="#quote"', 'href="contact.html"').replace('href="#top"', 'href="index.html"')
    return re.sub(r'href="#(?!main)', 'href="index.html#', text)


HEADER = relink(part(r'<header class="header">.*?</header>'))
FOOTER = relink(part(r'<footer class="footer night">.*?</footer>'))
CONTACT = part(r'<dl class="contact">.*?</dl>\s*(<p class="example">.*?</p>)?')
FORM = part(r'<form class="form light".*?</form>')
FONTS = part(r'<link href="https://fonts.googleapis.com[^>]*>')
VERSION = re.search(r"style\.css\?v=(\d+)", home).group(1)

# ---------------------------------------------------------------- restorations
# service: the matching option in the quote form. planner: False when the case builder has no such type.
RESTORATIONS = [
    dict(
        slug="zirconia-crowns-bridges", name="Zirconia crowns & bridges", h1="Zirconia crowns <em>&amp; bridges.</em>",
        image="bridge", tone="night", service="Zirconia crown or bridge",
        title="Zirconia Crowns & Bridges | Meixiao Dental Laboratory",
        description="Outsource zirconia crowns and bridges: monolithic for strength, layered for appearance. See the options and what to include with your case.",
        lead="Monolithic zirconia where strength leads, layered zirconia where appearance does. Designed from your scan or impression.",
        choose="Which zirconia <em>suits the case?</em>",
        options=[
            ("Monolithic", "One solid piece with no porcelain layer that could chip. Often chosen for back teeth and heavier bites."),
            ("Layered", "A zirconia core with porcelain added for depth and translucency. Often chosen for front teeth."),
            ("High-translucency", "Lets more light through than conventional zirconia, usually with some trade-off in strength."),
        ],
        send=[
            ("Tooth numbers", "and, for a bridge, which teeth are abutments and which are pontics"),
            ("Monolithic or layered", "or ask us to suggest one"),
            ("Shade", "with a photo beside the shade tab for front teeth"),
            ("Contacts and bite", "how tight, and how much clearance you want"),
            ("Opposing arch and bite record", "as scans or impressions"),
        ],
        faqs=[
            ("Monolithic or layered: how do I decide?", "Think about position and bite first. Monolithic is commonly used where force is high, and layered where appearance matters most. Send the case notes and we will raise any concern before we make it."),
            ("Can I send an impression instead of a scan?", "Yes. Disinfect and pack it securely, include the prescription, and ask us for the shipping address first."),
        ],
    ),
    dict(
        slug="implant-restorations", name="Implant restorations", h1="Implant <em>restorations.</em>",
        image="implant", tone="sand", service="Implant restoration",
        title="Implant Crowns, Bridges & Custom Abutments | Meixiao Dental",
        description="Outsource implant crowns, bridges and custom abutments. See which implant system, platform and scan body details to send with your case.",
        lead="Implant crowns, bridges and custom abutments. The more exactly we know the implant, the better the part fits.",
        choose="What we can <em>make for you.</em>",
        options=[
            ("Implant crowns", "Single units on an abutment, made to your shade and contact notes."),
            ("Implant bridges", "Several units joined across two or more implants. Tell us the path and the position of each one."),
            ("Custom abutments", "Shaped for the site and the gum line, rather than taken from a stock range."),
        ],
        send=[
            ("Implant system and platform", "brand, line and diameter for every site"),
            ("Scan body used", "brand and type, if you are sending a scan"),
            ("Screw or cement retained", "and where you want the screw channel"),
            ("Soft tissue", "a scan or impression that shows the gum around the implant"),
            ("Shade, opposing arch and bite", "as for any crown"),
        ],
        faqs=[
            ("Which implant systems do you support?", "Tell us the system and platform when you ask for a quote. We confirm whether we can work with it before you send the case."),
            ("Do I need a scan body?", "For a digital case, yes. The scan has to show a scan body that matches the implant, so its position can be read. For a physical case, ask us which parts to include with the impression."),
        ],
    ),
    dict(
        slug="emax-restorations", name="E.max restorations", h1="E.max crowns, inlays <em>&amp; veneers.</em>",
        image="emax", tone="", service="E.max restoration",
        title="E.max Crowns, Inlays, Onlays & Veneers | Meixiao Dental",
        description="Outsource lithium disilicate crowns, inlays, onlays and veneers. See why the shade of the prepared tooth matters and what to send.",
        lead="Lithium disilicate restorations for cases where appearance leads.",
        choose="Three ways <em>to use it.</em>",
        options=[
            ("Crowns", "Full coverage with natural-looking translucency, mostly for single teeth."),
            ("Inlays and onlays", "Partial coverage that keeps more of the natural tooth than a full crown."),
            ("Veneers", "Thin facings that change the shape and shade of front teeth."),
        ],
        send=[
            ("Final shade", "and the shade of the prepared tooth underneath"),
            ("Photos", "of the teeth beside a shade tab, without the patient's face or name"),
            ("Translucency and surface notes", "edge effects, texture and gloss"),
            ("A clear margin", "visible all the way round in the scan or impression"),
            ("Opposing arch and bite record", "as scans or impressions"),
        ],
        faqs=[
            ("Why do you ask for the shade of the prepared tooth?", "Lithium disilicate lets light through, so a dark tooth underneath can change the final colour. Knowing that shade helps us choose a suitable material opacity."),
            ("E.max or zirconia?", "Lithium disilicate is commonly chosen when appearance leads, and zirconia when strength does. Position, preparation and bite all matter, so the choice stays with the clinician."),
        ],
        note="E.max is a trademark of Ivoclar Vivadent.",
    ),
    dict(
        slug="pfm-crowns-bridges", name="PFM crowns & bridges", h1="PFM crowns <em>&amp; bridges.</em>",
        image="pfm", tone="", service="PFM",
        title="PFM Crowns & Bridges for Dentists and Labs | Meixiao Dental",
        description="Outsource porcelain-fused-to-metal crowns and bridges. Choose the margin and alloy, and see what to include in your prescription.",
        lead="A metal coping for support, with porcelain fired over it for appearance. Built to your shade and design notes.",
        choose="Decide these <em>three things.</em>",
        options=[
            ("Unit or bridge", "Single crowns, or several units joined on one metal frame."),
            ("Margin", "A metal collar or a porcelain margin. Tell us which you prefer for each tooth."),
            ("Alloy", "Ask which alloy will be used, and tell us about any known metal allergy."),
        ],
        send=[
            ("Tooth numbers", "with abutments and pontics marked for bridges"),
            ("Margin design", "metal collar or porcelain, tooth by tooth if it differs"),
            ("Alloy preference", "and any metal the patient must avoid, without naming the patient"),
            ("Shade", "with photos for front teeth"),
            ("Opposing arch and bite record", "as scans or impressions"),
        ],
        faqs=[
            ("When is PFM still a good choice?", "It is commonly used for bridges and for matching existing PFM work in the same mouth. The clinician decides what suits the case."),
            ("Can I ask what is in the alloy?", "Yes. Ask for the material brand and batch details for any restoration we make for you."),
        ],
    ),
    dict(
        slug="dentures", name="Dentures", h1="Full and partial <em>dentures.</em>",
        image="denture", tone="sand", service="Denture",
        title="Full & Partial Dentures, Acrylic or Flexible | Meixiao Dental",
        description="Outsource full and partial dentures in acrylic or flexible materials. Compare the options and see which records to send.",
        lead="Full and partial dentures in acrylic or flexible materials, made from your impressions, models or scans.",
        choose="Rigid, flexible <em>or full.</em>",
        options=[
            ("Full dentures", "Replace a whole arch. Tooth shape, shade and gum colour follow your notes."),
            ("Acrylic partials", "Rigid, and generally easier to adjust, reline or add to later."),
            ("Flexible partials", "Nylon that can clasp in a gum-like colour instead of metal, but is harder to adjust and reline."),
        ],
        send=[
            ("Final impressions, models or scans", "of both arches"),
            ("Bite registration", "with the midline and smile line marked"),
            ("Tooth shade and shape", "and the gum shade"),
            ("Clasp positions", "for partial dentures"),
            ("Try-in request", "if you want to check the set-up before it is finished"),
        ],
        faqs=[
            ("Acrylic or flexible?", "Acrylic is easier to adjust and reline. Flexible nylon avoids visible metal clasps. How the ridge and remaining teeth look usually decides it."),
            ("Can I ask for a try-in?", "Say so in the prescription. We confirm the stages and the timing with your quote."),
        ],
    ),
    dict(
        slug="cobalt-chrome-frameworks", name="Cobalt-chrome frameworks", h1="Cobalt-chrome <em>frameworks.</em>",
        image="framework", tone="", service="Cobalt-chrome framework",
        title="Cobalt-Chrome Partial Denture Frameworks | Meixiao Dental",
        description="Outsource cobalt-chrome frameworks for removable and fixed prosthetics. See which design details to include with your case.",
        lead="Metal frameworks for removable and fixed prosthetics, made to your design notes.",
        choose="Where a framework <em>does the work.</em>",
        options=[
            ("Removable partials", "A thin, rigid base with clasps and rests that hold on to the remaining teeth."),
            ("Fixed work", "A metal structure that supports the visible part of a crown or bridge."),
            ("Framework only", "For labs that finish the case themselves. Tell us where our part should stop."),
        ],
        send=[
            ("Design drawing", "connector, clasps and rests, on paper or on the model photo"),
            ("Abutment teeth", "and any teeth with a doubtful outlook"),
            ("Accurate model or scan", "of the arch, plus the opposing arch and bite"),
            ("Framework only or finished", "with teeth and acrylic"),
            ("Metal allergy", "if one is known, without naming the patient"),
        ],
        faqs=[
            ("I do not have a design drawing. Can I still send the case?", "Ask when you request the quote. We agree how the design will be settled before the case is made."),
            ("Can you stop at the framework?", "Tell us in the prescription which stage you want to receive, and we confirm it with the quote."),
        ],
    ),
    dict(
        slug="peek-pmma-restorations", name="PEEK & PMMA restorations", h1="PEEK and PMMA <em>restorations.</em>",
        image="peek", tone="sand", service="PEEK or PMMA restoration",
        title="PEEK Frameworks & PMMA Restorations | Meixiao Dental",
        description="Outsource PEEK frameworks and PMMA restorations. See how the two polymers differ and what to include with your case.",
        lead="Two dental polymers with different jobs: PEEK for metal-free frameworks, PMMA mostly for temporary work.",
        choose="Two materials, <em>two jobs.</em>",
        options=[
            ("PEEK frameworks", "A light, metal-free alternative for removable frameworks."),
            ("PMMA crowns and bridges", "Commonly used as temporaries while the final restoration is planned or made."),
            ("PMMA try-ins", "A way to check shape and bite in the mouth before the final material is chosen."),
        ],
        send=[
            ("Which material", "PEEK or PMMA, and what the restoration is for"),
            ("How long it should serve", "for temporary work"),
            ("Design notes", "clasps and rests for frameworks, tooth numbers for crowns and bridges"),
            ("Shade", "for PMMA"),
            ("Opposing arch and bite record", "as scans or impressions"),
        ],
        faqs=[
            ("Is PMMA a permanent material?", "It is mostly used for temporary restorations. How long one stays in the mouth is the clinician's decision."),
            ("Why choose PEEK over metal?", "It is lighter and has no metal colour or taste. Metal frameworks can be made thinner, so the available space matters."),
        ],
    ),
    dict(
        slug="digital-design-manufacturing", name="Digital design & manufacturing", h1="From scan file <em>to milled part.</em>",
        image="disc", tone="night", service="Several / not sure", planner=False,
        title="Dental CAD Design & CAM Milling from Your Scans | Meixiao Dental",
        description="CAD design and CAM milling from your STL, PLY or OBJ scan files. See how to prepare a scan so the case can start without questions.",
        lead="CAD design and CAM milling from your STL, PLY or OBJ files, with fewer manual steps between.",
        choose="How a file <em>becomes a part.</em>",
        options=[
            ("Scan", "Your files are checked for gaps, margins and a usable bite before anything is designed."),
            ("Design", "Margin, contacts and bite are set on screen, following your prescription."),
            ("Mill", "The finished design is milled, then completed by a technician."),
        ],
        send=[
            ("STL, PLY or OBJ files", "upper, lower and bite, named clearly"),
            ("A complete margin", "dry, visible and without gaps"),
            ("Neighbouring teeth", "scanned fully, including the contact areas"),
            ("Scan body details", "for implant cases"),
            ("The prescription", "restoration, material, shade and date needed"),
        ],
        faqs=[
            ("Which file types can I send?", "STL, PLY or OBJ. PLY and OBJ can also carry colour, which helps when reading the margin."),
            ("How do I send the files?", "Request a quote first. We reply with the upload method for your scans and prescription."),
        ],
    ),
]
BY_IMAGE = {r["image"]: r for r in RESTORATIONS}
RELATED = {"bridge": "emax pfm implant", "implant": "bridge disc emax", "emax": "bridge pfm disc", "pfm": "bridge framework emax",
           "denture": "framework peek implant", "framework": "denture peek pfm", "peek": "framework denture bridge", "disc": "bridge implant emax"}

# ---------------------------------------------------------------- building blocks
esc = html.escape


def contact_link(r):
    return "contact.html?service=" + quote(r["service"])


def head(kicker, title, text="", level=2):
    return f'<header class="head"><p class="kicker">{kicker}</p><h{level}>{title}</h{level}>{f"<p>{text}</p>" if text else ""}</header>'


def cards(items):
    return '<ol class="ledger trio">' + "".join(f"<li><span>{i:02}</span><h3>{esc(t)}</h3><p>{esc(d)}</p></li>" for i, (t, d) in enumerate(items, 1)) + "</ol>"


def checks(items):
    return '<ul class="checks">' + "".join(f"<li><span><b>{esc(t)}</b>{': ' if d else ''}{esc(d)}</span></li>" for t, d in items) + "</ul>"


def faqs(items):
    return '<div class="faqs">' + "".join(f'<details name="faq"{" open" if i == 0 else ""}><summary>{esc(q)}</summary><div><p>{esc(a)}</p></div></details>' for i, (q, a) in enumerate(items)) + "</div>"


def piece(r, size="third"):
    name = esc(r["name"])
    return f'''<article class="piece {size} {r["tone"]}">
          <figure><img class="solid" src="assets/img/{r["image"]}.webp" alt="{name}, 3D illustration" width="900" height="900" loading="lazy" decoding="async"><img class="cad" src="assets/img/{r["image"]}-cad.webp" alt="" width="900" height="900" loading="lazy" decoding="async"></figure>
          <div class="piece-text"><h3><a href="{r["slug"]}.html">{name}</a></h3><p>{esc(r["lead"])}</p><a class="more" href="{r["slug"]}.html" aria-label="Read about {name}">Read more {ARROW}</a></div>
        </article>'''


def crumbs(trail):
    items = "".join(f'<li><a href="{u}">{esc(n)}</a></li>' if u else f'<li aria-current="page">{esc(n)}</li>' for n, u in trail)
    return f'<nav class="crumbs" aria-label="Breadcrumb"><ol>{items}</ol></nav>'


def hero(trail, kicker, h1, lead, actions, visual):
    return f'''
  <section class="page-hero">
    <div class="wrap">
      {crumbs(trail)}
      <div class="page-grid">
        <div><p class="kicker">{kicker}</p><h1>{h1}</h1><p class="lead">{lead}</p><div class="actions">{actions}</div></div>
        <div>{visual}</div>
      </div>
    </div>
  </section>'''


def frame(image, alt):
    return f'<div class="frame"><img src="assets/img/{image}.webp" alt="{alt}, 3D illustration" width="900" height="900" fetchpriority="high"></div>'


def section(body, tone="light", ident=""):
    return f'\n  <section class="section {tone}"{f" id={chr(34)}{ident}{chr(34)}" if ident else ""}>\n    <div class="wrap">\n      {body}\n    </div>\n  </section>'


def btn(url, text, line=False):
    return f'<a href="{url}" class="btn{" btn-line" if line else ""}">{text}{"" if line else " " + ARROW}</a>'


pages = []


def page(slug, title, description, body, trail, extra=None, index=True, base=""):
    url = SITE + slug + ".html"
    graph = [{"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": SITE + ("" if u == "index.html" else u) if u else url} for i, (n, u) in enumerate(trail, 1)]}]
    graph += extra or []
    header = HEADER.replace(f'href="{slug}.html"', f'href="{slug}.html" aria-current="page"')
    if any(r["slug"] == slug for r in RESTORATIONS):
        header = header.replace('href="restorations.html"', 'href="restorations.html" aria-current="true"')
    dock = "" if slug in ("contact", "404") else f'<div class="dock" aria-label="Quick actions" role="group"><a href="index.html#builder" class="btn btn-line">Build case</a><a href="contact.html" class="btn">Request a quote</a></div>\n'
    meta = f'<link rel="canonical" href="{url}">' if index else '<meta name="robots" content="noindex">'
    data = f'\n  <script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)}</script>' if index else ""
    text = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">{base}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  {meta}
  <meta name="theme-color" content="#090e1f">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Meixiao Dental">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:image" content="{SITE}assets/img/social.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="assets/logo.svg?v=3" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  {FONTS}
  <link rel="stylesheet" href="style.css?v={VERSION}">{data}
</head>
<body id="top">
<!-- Built by tools/pages.py: edit the text there, not here -->
{"" if base else '<a class="skip" href="#main">Skip to content</a>'}
{header}

<main id="main">{body}
</main>

{FOOTER}

{dock}<script src="script.js?v={VERSION}"></script>
</body>
</html>
'''
    (ROOT / f"{slug}.html").write_text(text, encoding="utf-8", newline="\n")
    if index:
        pages.append(slug + ".html")


HOME = ("Home", "index.html")

# ---------------------------------------------------------------- restoration pages
for r in RESTORATIONS:
    name = esc(r["name"])
    visual = f'''<div class="compare">
          <img class="solid" src="assets/img/{r["image"]}.webp" alt="{name}, finished surface, 3D illustration" width="900" height="900" fetchpriority="high">
          <div class="top"><img src="assets/img/{r["image"]}-cad.webp" alt="{name}, CAD design view, 3D illustration" width="900" height="900"></div>
          <span class="tag tag-l">CAD design</span><span class="tag tag-r">Finished</span>
          <input type="range" id="reveal-range" min="0" max="100" value="50" aria-label="Compare design view and finished surface">
          <span class="handle" aria-hidden="true">&#8249;&#8250;</span>
        </div><p class="hint">Drag to compare. This is an illustration, not a patient case.</p>'''
    second = btn("send-a-case.html", "How to send it", True) if r.get("planner") is False else btn(f'index.html?restoration={quote(r["service"])}#builder', "Build your case", True)
    body = hero([HOME, ("Restorations", "restorations.html"), (r["name"], None)], "Restorations", r["h1"], esc(r["lead"]),
                btn(contact_link(r), "Request a quote") + second, visual)
    body += section(head("The options", r["choose"]) + cards(r["options"]) + (f'<p class="mark">{esc(r["note"])}</p>' if r.get("note") else ""))
    body += section(f'<div class="split">{head("Your prescription", "What to send <em>with the case.</em>", "Complete details at the start mean fewer questions later. Please leave out patient names.")}<div>{checks(r["send"])}</div></div>', "night")
    body += section(f'<div class="faq-grid">{head("Questions", "Good to know <em>first.</em>")}{faqs(r["faqs"] + [("How long does it take?", "It depends on the restoration, the number of units and shipping distance. We confirm the date with your quote.")])}</div>', "", "faq")
    body += section(head("Often sent together", "Related <em>restorations.</em>") + '<div class="gallery">' + "".join(piece(BY_IMAGE[k]) for k in RELATED[r["image"]].split()) + "</div>")
    page(r["slug"], r["title"], r["description"], body, [HOME, ("Restorations", "restorations.html"), (r["name"], None)],
         [{"@type": "Service", "name": r["name"], "description": r["description"], "provider": {"@id": SITE + "#org", "@type": "Organization", "name": "Meixiao Dental", "url": SITE}}])

# ---------------------------------------------------------------- all restorations
trail = [HOME, ("Restorations", None)]
body = hero(trail, "Restorations", "Everything we make, <em>in one place.</em>", "Fixed, removable and digital work from one laboratory. Choose a restoration to see the options and what to send with it.",
            btn("contact.html", "Request a quote") + btn("index.html#builder", "Build your case", True), frame("milled", "Milling disc holding seven crowns"))
body += section(head("Eight categories", "Choose a <em>restoration.</em>") + '<div class="gallery">' + "".join(piece(r, "quarter") for r in RESTORATIONS) + "</div>")
rows = [("Strength for back teeth", "Monolithic zirconia", "zirconia-crowns-bridges"), ("Appearance for front teeth", "E.max or layered zirconia", "emax-restorations"),
        ("A tooth on an implant", "Implant crown and abutment", "implant-restorations"), ("Several missing teeth, removable", "Denture or cobalt-chrome partial", "dentures"),
        ("A metal-free framework", "PEEK", "peek-pmma-restorations"), ("A temporary restoration", "PMMA", "peek-pmma-restorations")]
body += section(f'<div class="split">{head("Starting points", "Not sure <em>which one?</em>", "These are common starting points. The clinician decides what suits the patient.")}<ul class="checks">'
                + "".join(f'<li><span><b>{a}</b>: <a class="text-link" href="{u}.html">{b}</a></span></li>' for a, b, u in rows) + "</ul></div>", "night")
page("restorations", "Dental Restorations We Make for Dentists & Labs | Meixiao Dental", "Zirconia, E.max, PFM, implant restorations, dentures, cobalt-chrome, PEEK and PMMA from one outsourcing dental laboratory. Compare and choose.", body, trail)

# ---------------------------------------------------------------- clinics
trail = [HOME, ("For clinics", None)]
body = hero(trail, "For dentists &amp; clinics", "Your chair time stays <em>with patients.</em>", "Send the prescription and let a laboratory bench elsewhere do the making. No bench of your own required.",
            btn("contact.html", "Request clinic pricing") + btn("send-a-case.html", "How to send a case", True), frame("chewing", "Chewing surface of a molar crown"))
body += section(head("Working together", "Simple for <em>your team.</em>") + cards([
    ("One place to send", "Fixed, removable and implant work go to the same laboratory, with the same prescription details."),
    ("Questions come first", "If a margin, shade or bite is unclear, we ask before the case is made."),
    ("Price before work", "Materials, price and turnaround are confirmed with your quote."),
]))
body += section(f'<div class="split">{head("Your first case", "Start small. <em>Judge the fit.</em>", "Begin with one case, so you can check fit and finish before sending more.")}<div>'
                + checks([("Choose a straightforward case", "a single crown shows you margins, contacts and shade"), ("Request a quote", "with the restoration, tooth number and shade"),
                          ("Send the scan or impression", "once we have confirmed the details"), ("Check it in the mouth", "then tell us what to adjust in your preferences for next time")]) + "</div></div>", "night")
body += section(f'<div class="faq-grid">{head("Questions", "What clinics <em>ask us.</em>")}' + faqs([
    ("Do I need an intraoral scanner?", "No. You can send impressions and models. Ask us for the shipping address first."),
    ("Can I try you with a single case?", "Yes. Start with one case so you can judge fit and finish before sending more."),
    ("What about patient privacy?", "Please leave out patient names and other identifying details. Use your own case number instead."),
    ("What if something does not fit?", "Contact us with the case number, photos and a short description. Ask about the remake terms when you request your quote, so you have them before the first case."),
]) + "</div>", "", "faq")
page("for-clinics", "Dental Lab Outsourcing for Dentists & Clinics | Meixiao Dental", "Send scans or impressions and get crowns, bridges, implant work and dentures made to your prescription. Start with a single case.", body, trail)

# ---------------------------------------------------------------- labs
trail = [HOME, ("For labs", None)]
body = hero(trail, "For dental laboratories", "Capacity when your own <em>bench is full.</em>", "Outsource single units or whole categories, and keep the client relationship yours.",
            btn("contact.html", "Request lab pricing") + btn("restorations.html", "See what we make", True), frame("nesting", "Several crowns nested in one milling disc"))
body += section(head("Ways to use us", "Send what you <em>would rather not make.</em>") + cards([
    ("Overflow", "Pass on the extra units in a busy week and keep your own dates with clients."),
    ("Whole categories", "Hand over a type of work you do not want to equip for, such as frameworks or dentures."),
    ("Single stages", "Need only a design, a milled part or a framework? Ask, and we confirm it with the quote."),
]))
body += section(f'<div class="split">{head("Your name on it", "Your client <em>stays yours.</em>", "Work goes to your client under your name.")}<div>'
                + checks([("Unbranded packaging", "on request"), ("Your case numbers", "put them on every prescription, so units are easy to match on arrival"),
                          ("Material details", "ask for the brand and batch details for any restoration we make for you"), ("Your preferences", "send contacts, bite clearance and finish notes with the first case")]) + "</div></div>", "night")
body += section(f'<div class="faq-grid">{head("Questions", "What labs <em>ask us.</em>")}' + faqs([
    ("Will you contact our clients?", "The client relationship stays yours. Our questions come to you."),
    ("Is there a minimum quantity?", "You can order a single unit or send your full case mix. Tell us the volume you expect when you ask for pricing."),
    ("Can you match how our lab works?", "Send your preferences for contacts, bite clearance, margins and finish with the first case. Adjust them after you have seen the result."),
]) + "</div>", "", "faq")
page("for-labs", "Outsourcing Partner for Dental Laboratories | Meixiao Dental", "Overflow units, whole categories or single stages for dental labs. Unbranded packaging on request, and the client relationship stays yours.", body, trail)

# ---------------------------------------------------------------- sending a case
trail = [HOME, ("Send a case", None)]
body = hero(trail, "Send a case", "Ready the case once. <em>Send it once.</em>", "What to prepare for a digital or a physical case, and a checklist to tick off before it leaves you.",
            btn("#checklist", "Open the checklist") + btn("contact.html", "Request a quote", True), frame("bridge", "Three-unit bridge"))
body += section(head("Two ways to send", "Scan files or <em>impressions.</em>") + '<div class="duo">'
                + "<div class=\"panel\"><h3>Digital case</h3>" + checks([("STL, PLY or OBJ", "upper, lower and bite"), ("Check the scan first", "margins complete, no holes near the preparation"), ("Name files clearly", "with your case number, not the patient's name"), ("Request a quote", "we reply with the upload method")]) + "</div>"
                + "<div class=\"panel\"><h3>Physical case</h3>" + checks([("Disinfect", "impressions and models, following your own protocol"), ("Pack firmly", "a rigid box with padding, and nothing loose"), ("Include the prescription", "in a sealed bag inside the box"), ("Ask for the address first", "we confirm where to ship before you send")]) + "</div></div>")
items = ["Case number (no patient name)", "Restoration type and material for each tooth", "Tooth numbers, with abutments and pontics marked", "Shade, plus photos for front teeth",
         "Upper and lower arch, scan or impression", "Bite record", "Implant system, platform and scan body, if it applies", "Margin, contact and bite preferences", "Date you need it", "Contact person for questions"]
body += section(f'<div class="split">{head("Checklist", "Before it <em>leaves you.</em>", "Tick what is ready. Nothing here is sent or saved.")}<div class="tick">'
                + "".join(f'<label><input type="checkbox"><span>{i}</span></label>' for i in items)
                + '<div class="tick-foot"><p class="tick-count" role="status"></p><button type="button" class="chip tick-copy">Copy the checklist</button></div></div></div>', "light", "checklist")
body += section('<div class="split">' + head("What happens next", "After you <em>press send.</em>") + '<ol class="steps">'
                + "".join(f'<li><p class="num">{i:02}</p><h3>{t}</h3><p>{d}</p></li>' for i, (t, d) in enumerate([
                    ("Review &amp; quote", "We check the files, confirm materials, price and turnaround, and raise any questions before we start."),
                    ("Design &amp; manufacture", "Technicians design, mill or cast, then finish and stain each restoration."),
                    ("Quality check &amp; delivery", "After quality control, your case is packed and sent with tracking.")], 1)) + "</ol></div>", "night")
page("send-a-case", "How to Send a Dental Case: Scans or Impressions | Meixiao Dental", "How to prepare scan files or impressions for our dental laboratory, with a checklist to tick off before your case leaves the practice or lab.", body, trail)

# ---------------------------------------------------------------- contact
trail = [HOME, ("Contact", None)]
body = f'''
  <section class="page-hero" id="quote">
    <div class="wrap">
      {crumbs(trail)}
      <div class="quote-grid">
        <div>
          <header class="head"><p class="kicker">Contact</p><h1>Tell us about <em>your next case.</em></h1><p>Share what you need and we will come back with pricing and turnaround.</p></header>
          <!-- Copied from index.html -->
          {CONTACT}
        </div>
        {FORM}
      </div>
    </div>
  </section>''' + section(f'<div class="split">{head("Before you write", "This helps us <em>answer quickly.</em>")}<div>'
    + checks([("What you need made", "restoration, tooth numbers and shade"), ("How you will send it", "scan files or impressions"), ("Where it goes", "your country, so shipping can be included"), ("When you need it", "the date it should reach you")])
    + '<p class="mark"><a class="text-link" href="index.html#builder">Outline the case on the tooth chart</a> and it fills in most of this for you.</p></div></div>')
page("contact", "Contact & Quote Requests | Meixiao Dental Laboratory", "Contact Meixiao Dental for pricing and turnaround on crowns, bridges, implant work, dentures and frameworks.", body, trail)

# ---------------------------------------------------------------- privacy
trail = [HOME, ("Privacy", None)]
body = f'''
  <section class="page-hero">
    <div class="wrap">{crumbs(trail)}<p class="kicker">Privacy</p><h1>What this website <em>does with data.</em></h1></div>
  </section>''' + section('''<div class="prose">
        <h2>The quote form</h2>
        <p>The form asks for your name, email address and case details. You can add your clinic and country. This website does not store what you type. Pressing send opens your own email app with the details filled in, and nothing leaves your device until you send that email.</p>
        <p>Once you send it, we receive your message by email and use it to answer you and handle your case.</p>
        <h2>Patient information</h2>
        <p>Please do not include patient names, dates of birth or photos that show a patient's face. Use your own case number.</p>
        <h2>Cookies and tracking</h2>
        <p>This website sets no cookies of its own and has no advertising or analytics trackers. The case builder and the checklist work in your browser and are not saved.</p>
        <h2>Other companies involved</h2>
        <p>The website is hosted on GitHub Pages, and its fonts load from Google Fonts. Your browser sends both of them technical details, such as your IP address, to load the page. Their own privacy policies explain how they use this.</p>
        <h2>Your choices</h2>
        <p>To ask what we hold about you, or to have it corrected or deleted, use the details on the <a class="text-link" href="contact.html">contact page</a>.</p>
      </div>''')
page("privacy", "Privacy | Meixiao Dental", "What the Meixiao Dental website does with the information you enter, and which other companies are involved in showing it.", body, trail)

# ---------------------------------------------------------------- not found
body = hero([HOME, ("Page not found", None)], "Page not found", "This one is <em>missing.</em>", "The page may have moved, or the address may be mistyped.",
            btn("index.html", "Go to the home page") + btn("restorations.html", "See restorations", True), frame("implant", "Implant, abutment and crown"))
page("404", "Page not found | Meixiao Dental", "This page could not be found.", body, [HOME, ("Page not found", None)], index=False, base='\n  <base href="/Meixiao-dental/">')

today = datetime.date.today().isoformat()
urls = "\n".join(f"  <url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod></url>" for p in ["", *pages])
(ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8", newline="\n")
print(len(pages) + 1, "pages built")
