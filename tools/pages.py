"""Build the inner pages and sitemap.xml.

Usage: python tools/pages.py

The header, footer, contact details and quote form are copied from index.html,
so change them there and run this again. The text of each page is below.

Videos are listed in tools/videos.json. A video is shown once it has a "youtube" id or a
"file" (such as assets/video/milling.mp4). Until then its "sample" is shown: a free stock clip,
always labelled as a sample. While any sample is left, our-work.html is kept out of the sitemap
and search results. To drop a sample, delete it. filming-plan.html lists what to film.
"""
import datetime
import html
import json
import math
import pathlib
import re
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://rahihosen.github.io/Meixiao-dental/"
ARROW = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>'

home = (ROOT / "index.html").read_text(encoding="utf-8")
VIDEOS = json.loads((ROOT / "tools/videos.json").read_text(encoding="utf-8"))
READY_VIDEOS = [v for v in VIDEOS if v.get("youtube") or v.get("file")]
# a sample replaces the length, picture and file of its video, and "sample" keeps the credit
SHOWN_VIDEOS = [v if v in READY_VIDEOS else {**v, **v["sample"], "sample": v["sample"]} for v in VIDEOS if v in READY_VIDEOS or v.get("sample")]

# the landing page menu and footer link to the videos only when there is something to watch
WORK_LINK = '<a href="our-work.html">Our work</a>'
linked = home.replace(WORK_LINK, "")
if SHOWN_VIDEOS:
    linked = linked.replace('<a href="send-a-case.html">Send a case</a>', WORK_LINK + '<a href="send-a-case.html">Send a case</a>')
if linked != home:
    home = linked
    (ROOT / "index.html").write_text(home, encoding="utf-8")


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
            ("Screw or cement retained", "and where you want the screw channel"),
            ("Soft tissue", "a scan or impression that shows the gum around the implant"),
            ("Shade", "as for any crown"),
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
        choose="Three ways <em>to order it.</em>",
        options=[
            ("Single crowns", "One tooth, front or back, with a metal coping under the porcelain."),
            ("Bridges", "Several units joined on one metal frame."),
            ("Porcelain margin", "Porcelain to the edge instead of a metal collar, so less metal shows at the gum. Often asked for on front teeth."),
        ],
        send=[
            ("Tooth numbers", "with abutments and pontics marked for bridges"),
            ("Margin design", "metal collar or porcelain, tooth by tooth if it differs"),
            ("Alloy preference", "and any metal the patient must avoid, without naming the patient"),
            ("Shade", "with photos for front teeth"),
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
            ("A complete margin", "dry, visible and without gaps"),
            ("Neighbouring teeth", "scanned fully, including the contact areas"),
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

# glance: the strip under the headline. spots: teeth 1 to 16 of the upper arch lit for each option, posts are implants.
# suits / instead: when to choose it, and when to look elsewhere (text, page). scan / cast: additions for each way of sending.
DETAIL = {
    "bridge": dict(
        glance=[("Type", "Fixed"), ("Often used for", "Back teeth and bridges"), ("Metal-free", "Yes")],
        spots=[("2 3 4 5 12 13 14 15", "", "Often molars and premolars"), ("6 7 8 9 10 11", "", "Often front teeth"), ("4 5 6 7 8 9 10 11 12 13", "", "Often front teeth and premolars")],
        suits=["Single crowns on back teeth", "Bridges", "Heavier bites, as monolithic zirconia", "Patients who want no metal"],
        instead=[("A single front tooth where appearance leads", "Compare E.max", "emax-restorations")]),
    "implant": dict(
        glance=[("Type", "Fixed, on implants"), ("Often used for", "One or more missing teeth"), ("We need", "System and platform")],
        spots=[("3", "3", "Example: one implant, one crown"), ("3 4 5", "3 5", "Example: three teeth on two implants"), ("8", "8", "Example: a front site shaped for the gum line")],
        suits=["One missing tooth", "Several missing teeth side by side", "Sites where a stock abutment does not follow the gum", "Implants placed at an angle"],
        other="Check first",
        instead=[("The implant brand is not known", "Ask us before you order", "contact"), ("The implant system is unusual", "Ask if we can work with it", "contact")],
        scan=[("Scan body in place", "tell us its brand and type")], cast=[("Implant parts", "ask us which ones to include with the impression")]),
    "emax": dict(
        glance=[("Type", "Fixed"), ("Often used for", "Single teeth where appearance leads"), ("Metal-free", "Yes")],
        spots=[("4 5 6 7 8 9 10 11 12 13", "", "Often front teeth and premolars"), ("3 4 5 12 13 14", "", "Often premolars and molars"), ("6 7 8 9 10 11", "", "Usually front teeth")],
        suits=["Single crowns", "Veneers", "Inlays and onlays", "Front teeth that need translucency"],
        instead=[("A long bridge or a very heavy bite", "Look at zirconia", "zirconia-crowns-bridges")]),
    "pfm": dict(
        glance=[("Type", "Fixed"), ("Often used for", "Crowns and bridges"), ("Metal-free", "No")],
        spots=[("2 3 4 5 6 7 8 9 10 11 12 13 14 15", "", "Front or back teeth"), ("12 13 14", "", "Example: a three-unit bridge"), ("6 7 8 9 10 11", "", "Often front teeth")],
        suits=["Single crowns", "Bridges", "Matching PFM work already in the mouth"],
        instead=[("A known metal allergy", "Look at zirconia", "zirconia-crowns-bridges"), ("A front tooth that needs translucency", "Compare E.max", "emax-restorations")]),
    "denture": dict(
        glance=[("Type", "Removable"), ("Often used for", "A full arch or several missing teeth"), ("Materials", "Acrylic or flexible")],
        spots=[("1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16", "", "The whole arch"), ("2 3 4 12 13 14", "", "Example: gaps on both sides"), ("4 5", "", "Example: a small gap that shows")],
        suits=["A full arch without teeth", "Several gaps in one arch", "Partials that may need changes later, in acrylic", "Visible areas where metal clasps would show, in flexible"],
        instead=[("A thinner, more rigid base", "Look at cobalt-chrome", "cobalt-chrome-frameworks")],
        scan=[("Ridge and gum borders", "scanned fully")], cast=[("Final impressions", "with the borders clearly recorded")]),
    "framework": dict(
        glance=[("Type", "Removable or fixed"), ("Often used for", "Rigid partial dentures"), ("Metal-free", "No")],
        spots=[("2 3 4 12 13 14 15", "", "Example: gaps on both sides"), ("3 4 5", "", "Example: a three-unit bridge"), ("2 3 4 12 13 14 15", "", "The metal part only, for your lab to finish")],
        suits=["Partial dentures that need a thin, rigid base", "Mouths with healthy teeth to hold the clasps", "Labs that add the teeth and acrylic themselves"],
        instead=[("A known metal allergy", "Look at PEEK", "peek-pmma-restorations"), ("Clasps that must not show", "Look at flexible dentures", "dentures")]),
    "peek": dict(
        glance=[("Type", "Removable or temporary"), ("Often used for", "Metal-free frameworks, temporaries"), ("Metal-free", "Yes")],
        spots=[("2 3 4 12 13 14 15", "", "Example: gaps on both sides"), ("3 4 5", "", "Example: a temporary three-unit bridge"), ("6 7 8 9 10 11", "", "Example: checking the shape of front teeth")],
        suits=["Partial dentures without metal, in PEEK", "Temporary crowns and bridges, in PMMA", "Checking shape and bite before the final material, in PMMA"],
        instead=[("Very little space for the framework", "Look at cobalt-chrome", "cobalt-chrome-frameworks"), ("A final crown or bridge", "Look at zirconia", "zirconia-crowns-bridges")]),
    "disc": dict(
        glance=[("Type", "Design and milling"), ("Files", "STL, PLY or OBJ"), ("Often used by", "Clinics and labs that scan")],
        suits=["Clinics with an intraoral scanner", "Labs with a model scanner", "Cases that should move without posting an impression"],
        other="No scanner?",
        instead=[("Clinics and labs without one", "Send impressions or models", "send-a-case")],
        scan=[("Scan body in place", "for implant cases")]),
}

# finder: the filter on the restorations page. Best match first, with the reason shown on the card.
NEEDS = [
    ("front", "Front tooth", [("emax", "Lets light through, for a natural look on single front teeth."), ("bridge", "Choose layered or high-translucency zirconia."), ("pfm", "Often used to match PFM work next to it.")]),
    ("back", "Back tooth", [("bridge", "Monolithic zirconia is often chosen for heavier bites."), ("pfm", "A metal coping supports the porcelain."), ("emax", "Inlays, onlays and single crowns with a moderate bite.")]),
    ("bridge", "Bridge", [("bridge", "Often used for bridges, front and back."), ("pfm", "Several units on one metal frame."), ("implant", "When the bridge stands on implants.")]),
    ("implant", "Implant", [("implant", "Crowns, bridges and custom abutments.")]),
    ("removable", "Removable", [("denture", "Full or partial, in acrylic or flexible."), ("framework", "A thin, rigid metal base for a partial."), ("peek", "A partial framework without metal, in PEEK.")]),
    ("temporary", "Temporary", [("peek", "PMMA crowns and bridges, or a try-in.")]),
    ("nometal", "No metal", [("bridge", "Zirconia is a ceramic, with no metal coping."), ("emax", "Glass ceramic, for single teeth."), ("peek", "PEEK frameworks and PMMA temporaries."), ("denture", "Flexible partials can clasp without metal.")]),
    ("files", "Design or milling only", [("disc", "Send scan files and tell us where to stop.")]),
]

# compare: general differences between materials. The number draws the bar, from 1 to 5.
FIXED = [
    ("Monolithic zirconia", "bridge", "zirconia-crowns-bridges", "Back teeth, bridges, heavier bites", (5, "Very high"), (2, "Lower"), "Yes", "One solid piece, so there is no porcelain layer to chip."),
    ("High-translucency zirconia", "crown", "zirconia-crowns-bridges", "Front teeth and premolars", (4, "High"), (3, "Medium"), "Yes", "Gives up some strength to let more light through."),
    ("Layered zirconia", "chewing", "zirconia-crowns-bridges", "Front teeth that need depth", (3, "Strong core, softer porcelain"), (4, "High"), "Yes", "The porcelain layer can chip under a heavy bite."),
    ("E.max", "emax", "emax-restorations", "Single crowns, veneers, inlays, onlays", (3, "Medium"), (5, "Very high"), "Yes", "A dark tooth underneath can show through."),
    ("PFM", "pfm", "pfm-crowns-bridges", "Crowns, bridges, matching older PFM", (3, "Strong core, softer porcelain"), (1, "Low"), "No", "A metal line may show at the gum."),
    ("PMMA", "peek", "peek-pmma-restorations", "Temporary crowns, bridges and try-ins", (1, "Low"), (3, "Medium"), "Yes", "Meant for a limited time in the mouth."),
]
FIXED_HEAD = ["Often used for", "Strength", "Lets light through", "Metal-free", "Worth knowing"]
REMOVABLE = [
    ("Acrylic partial", "denture", "dentures", "Partials that may change later", (3, "Medium"), (4, "Easier"), "Often has metal clasps", "Usually thicker in the mouth than metal."),
    ("Flexible partial", "denture", "dentures", "Small gaps in visible areas", (1, "Low, it bends"), (1, "Harder"), "Yes", "Clasps can be close to gum colour."),
    ("Cobalt-chrome partial", "framework", "cobalt-chrome-frameworks", "Partials held by healthy teeth", (5, "Very high"), (2, "Limited"), "No", "Can be made thin, but clasps may show."),
    ("PEEK partial", "peek", "peek-pmma-restorations", "Frameworks without metal", (3, "Medium"), (2, "Limited"), "Yes", "Light, but needs more thickness than metal."),
]
REMOVABLE_HEAD = ["Often used for", "Stiffness", "Later changes", "Metal-free", "Worth knowing"]

# ---------------------------------------------------------------- drawings
SHAPES = {  # chewing-side outlines in a 40 x 40 box, the same ones the case builder uses
    "molar": (41, 43, "M8 3Q20 7 32 3Q38 5 37 13Q34 20 37 27Q38 36 31 37Q20 33 9 37Q2 36 3 27Q6 20 3 13Q2 5 8 3Z"),
    "premolar": (33, 41, "M20 3Q37 3 37 14Q33 20 37 26Q37 37 20 37Q3 37 3 26Q7 20 3 14Q3 3 20 3Z"),
    "canine": (31, 38, "M20 2Q37 11 37 24Q33 37 20 37Q7 37 3 24Q3 11 20 2Z"),
    "incisor": (30, 33, "M5 8Q20 0 35 8Q39 14 34 28Q29 38 20 38Q11 38 6 28Q1 14 5 8Z"),
}
ROW = ["molar"] * 3 + ["premolar"] * 2 + ["canine"] + ["incisor"] * 2
ROW += ROW[::-1]


def arch(lit="", posts=""):
    """An upper arch seen from below, with some teeth lit."""
    path = [(200 - 165 * math.cos(math.pi * i / 400), 242 - 205 * math.sin(math.pi * i / 400)) for i in range(401)]
    run = [0]
    for a, b in zip(path, path[1:]):
        run.append(run[-1] + math.dist(a, b))
    widths = [SHAPES[k][0] for k in ROW]
    scale, at, out = run[-1] / sum(widths), 0, []
    for n, kind in enumerate(ROW, 1):
        w, d, shape = SHAPES[kind]
        mid = (at + w / 2) * scale
        at += w
        i = min(range(401), key=lambda i: abs(run[i] - mid))
        (x, y), (x0, y0), (x1, y1) = path[i], path[max(i - 1, 0)], path[min(i + 1, 400)]
        turn = math.degrees(math.atan2(y1 - y0, x1 - x0))
        on = (" on" if str(n) in lit.split() else "") + (" post" if str(n) in posts.split() else "")
        out.append(f'<g class="t{on}" data-n="{n}" transform="translate({x:.1f} {y:.1f}) rotate({turn:.1f}) scale({w / 40 * scale * .97:.3f} {d / 40:.3f}) translate(-20 -20)"><path d="{shape}"/><circle cx="20" cy="20" r="6"/></g>')
    return "".join(out)


def box_drawing():
    """An open shipping box seen from above, with numbered layers."""
    pads = "".join(f'<circle cx="{x}" cy="{y}" r="7"/>' for x in range(96, 510, 19) for y in range(96, 420, 19) if not (134 < x < 466 and 134 < y < 376))
    marks = "".join(f'<g class="mark-n" transform="translate({x} {y})"><circle r="16"/><text y="6">{n}</text></g>' for n, x, y in [(1, 232, 172), (2, 438, 172), (3, 150, 150), (4, 98, 98)])
    return f'''<svg class="drawing" viewBox="0 0 600 510" role="img" aria-label="An open box seen from above: a wrapped impression and a sealed bag with the prescription lie in a rigid inner box, with padding on all sides.">
          <path class="flap" d="M84 84L120 20H480L516 84ZM84 426L120 490H480L516 426ZM84 84L20 120V390L84 426ZM516 84L580 120V390L516 426Z"/>
          <rect class="carton" x="84" y="84" width="432" height="342"/><g class="pads">{pads}</g>
          <rect class="inner" x="138" y="138" width="324" height="234" rx="10"/>
          <rect class="wrapped" x="156" y="172" width="150" height="166" rx="26"/>
          <g class="cast" transform="translate(166 188) scale(.32)">{arch()}</g><g class="cast" transform="translate(166 326) scale(.32 -.32)">{arch()}</g>
          <rect class="bag" x="328" y="168" width="116" height="174" rx="8"/><path class="zip" d="M328 184h116"/><rect class="sheet-s" x="344" y="198" width="84" height="128"/>
          <path class="lines" d="M354 216h42M354 234h64M354 248h64M354 262h50M354 284h64M354 298h38"/>{marks}
        </svg>'''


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


def piece(r, size="third", quote_link=False):
    name = esc(r["name"])
    needs = {key: [rank, why] for key, _, found in NEEDS for rank, (image, why) in enumerate(found) if image == r["image"]}
    finder = f' data-needs="{esc(json.dumps(needs))}"' if quote_link else ""
    ask = f'<a class="more" href="{contact_link(r)}" aria-label="Request a quote for {name}">Get a quote</a>' if quote_link else ""
    return f'''<article class="piece {size} {r["tone"]}"{finder}>
          <figure><img class="solid" src="assets/img/{r["image"]}.webp" alt="{name}, 3D illustration" width="900" height="900" loading="{"eager" if quote_link else "lazy"}" decoding="async"><img class="cad" src="assets/img/{r["image"]}-cad.webp" alt="" width="900" height="900" loading="lazy" decoding="async"></figure>
          <div class="piece-text"><h3><a href="{r["slug"]}.html">{name}</a></h3><p>{esc(r["lead"])}</p><a class="more" href="{r["slug"]}.html" aria-label="Read about {name}">Read more {ARROW}</a>{ask}</div>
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


def level(value):
    """A cell with a bar for (1 to 5, words), or plain text."""
    return f'<span class="level" style="--n:{value[0]}">{esc(value[1])}</span>' if isinstance(value, tuple) else esc(value)


def table(kind, caption, heads, rows):
    body_rows = "".join(f'<tr data-img="{img}" data-url="{url}.html"><th scope="row"><a class="text-link" href="{url}.html">{esc(name)}</a></th>' + "".join(f'<td data-label="{h}">{level(c)}</td>' for h, c in zip(heads, cells)) + "</tr>"
                        for name, img, url, *cells in rows)
    return f'<table class="materials" data-kind="{kind}"><caption>{caption}</caption><thead><tr><th scope="col">Material</th>{"".join(f"""<th scope="col">{h}</th>""" for h in heads)}</tr></thead><tbody>{body_rows}</tbody></table>'


def pills(name, legend, options, checked):
    return f'<fieldset class="pills"><legend>{legend}</legend>' + "".join(f'<label><input type="radio" name="{name}" value="{v}"{" checked" if v == checked else ""}><span>{esc(t)}</span></label>' for v, t in options) + "</fieldset>"


def seconds(length):
    minutes, secs = length.split(":")
    return int(minutes) * 60 + int(secs)


def clip(v, level=3, link=True, plan=False):
    """A video card. Nothing loads from YouTube until play is pressed."""
    art = box_drawing() if v["art"] == "box" else f'<img src="assets/img/{v["art"]}.webp" alt="" width="900" height="900" loading="lazy" decoding="async">'
    focus = f' style="object-position: {v["focus"]}"' if v.get("focus") else ""
    if v.get("poster") and not plan:
        art = f'<img class="photo" src="{v["poster"]}" alt=""{focus} loading="{"eager" if level == 2 else "lazy"}" decoding="async">'
    title, shape = esc(v["title"]), " upright" if v.get("upright") else ""
    time = f'<span class="time">{v["length"]}</span>'
    more = f'<a class="more" href="{v["restoration"]}.html">About this restoration {ARROW}</a>' if link and v.get("restoration") else ""
    sample = v.get("sample") if v not in READY_VIDEOS else None
    # the text of a finished case describes its own video, so it would be wrong under a sample
    text = "" if sample and not plan and v["group"] == "work" else f'<p>{esc(v["text"])}</p>'
    if not plan:
        href = f'https://www.youtube.com/watch?v={v["youtube"]}' if v.get("youtube") else v["file"]
        data = f' data-youtube="{v["youtube"]}"' if v.get("youtube") else f' data-captions="{v.get("captions", "")}"'
        data += f' data-focus="{v.get("focus", "50% 50%")}"' if sample else ""
        tag = '<span class="soon">Sample</span>' if sample else ""
        screen = f'<a class="clip-play" href="{href}"{data} data-title="{title}" aria-label="Play {"sample " if sample else ""}video: {title}, {seconds(v["length"])} seconds">{art}<span class="play" aria-hidden="true"></span>{tag}{time}</a>'
        film = f'<p class="credit"><b>Sample clip:</b> {esc(sample["shows"])} <a href="{sample["source"]}" rel="noopener">{esc(sample["by"])}, Pexels</a></p>' if sample else ""
    else:
        screen = f'<div class="clip-play planned">{art}<span class="soon">Video to come</span>{time}</div>'
        film = '<div class="shots"><p>What to film</p><ul>' + "".join(f"<li>{esc(x)}</li>" for x in v["film"]) + "</ul></div>"
    return f'<article class="clip{shape}"><div class="screen">{screen}</div><div class="clip-text"><h{level}>{title}</h{level}>{text}{film}{"" if plan else more}</div></article>'


def video_data(v):
    data = {"@type": "VideoObject", "name": v["title"], "description": v["text"], "uploadDate": v["date"], "duration": f"PT{seconds(v['length'])}S",
            "thumbnailUrl": SITE + (v.get("poster") or f"assets/img/{'crown' if v['art'] == 'box' else v['art']}.webp")}
    data |= {"embedUrl": f"https://www.youtube-nocookie.com/embed/{v['youtube']}"} if v.get("youtube") else {"contentUrl": SITE + v["file"]}
    return data


pages = []


def page(slug, title, description, body, trail, extra=None, index=True, base="", under=""):
    url = SITE + slug + ".html"
    graph = [{"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": SITE + ("" if u == "index.html" else u) if u else url} for i, (n, u) in enumerate(trail, 1)]}]
    graph += extra or []
    header = HEADER.replace(f'href="{slug}.html"', f'href="{slug}.html" aria-current="page"')
    if under:
        header = header.replace(f'href="{under}.html"', f'href="{under}.html" aria-current="true"')
    dock = "" if slug in ("contact", "404", "prescription-form") else f'<div class="dock" aria-label="Quick actions" role="group"><a href="index.html#builder" class="btn btn-line">Build case</a><a href="contact.html" class="btn">Request a quote</a></div>\n'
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
    d = DETAIL[r["image"]]
    glance = d["glance"] + [("Send as", "Scans or impressions" if r["image"] != "disc" else "Scan files"), ("Turnaround", "Confirmed with your quote")]
    body += '\n  <div class="glance light"><dl class="wrap">' + "".join(f"<div><dt>{a}</dt><dd>{esc(b)}</dd></div>" for a, b in glance) + "</dl></div>"
    note = f'<p class="mark">{esc(r["note"])}</p>' if r.get("note") else ""
    if "spots" in d:
        choices = "".join(f'''<label><input type="radio" name="spot" data-teeth="{teeth}" data-posts="{posts}" data-say="{esc(say)}"{" checked" if n == 0 else ""}><span><b>{esc(t)}</b>{esc(text)}</span></label>'''
                          for n, ((t, text), (teeth, posts, say)) in enumerate(zip(r["options"], d["spots"])))
        teeth, posts, say = d["spots"][0]
        options = f'''<div class="spots"><fieldset><legend class="sr">Choose an option to see where it is used</legend>{choices}</fieldset>
        <figure class="map"><svg viewBox="0 8 400 262" aria-hidden="true">{arch(teeth, posts)}</svg><figcaption role="status">{esc(say)}</figcaption></figure></div>'''
    else:
        options = cards(r["options"])
    suits = "".join(f"<li><span>{esc(t)}</span></li>" for t in d["suits"])
    instead = "".join(f'<li><span>{esc(t)}: <a class="text-link" href="{u}.html">{link}</a></span></li>' for t, link, u in d["instead"])
    body += section(head("The options", r["choose"]) + options + f'''<div class="duo fit"><div class="panel"><h3>Suits</h3><ul class="checks">{suits}</ul></div>
        <div class="panel other"><h3>{d.get("other", "Consider something else for")}</h3><ul class="checks">{instead}</ul><p>The clinician decides what suits the patient.</p></div></div>''' + note)
    scan = checks([("Upper and lower scans", "STL, PLY or OBJ"), ("Bite scan", "with the teeth fully closed")] + d.get("scan", []))
    cast = checks([("Impressions or models", "of both arches, disinfected"), ("Bite record", "packed so it cannot bend")] + d.get("cast", []))
    body += section(f'''<div class="split">{head("Your prescription", "What to send <em>with the case.</em>", "Complete details at the start mean fewer questions later. Please leave out patient names.")}<div><h3 class="sub">Every case</h3>{checks(r["send"])}</div></div>
      <div class="duo ways"><div class="panel"><h3>With a scan</h3>{scan}<a class="more" href="send-a-case.html?type=digital#steps">Steps for scan files {ARROW}</a></div>
        <div class="panel"><h3>With an impression</h3>{cast}<a class="more" href="send-a-case.html?type=physical#steps">Steps for impressions {ARROW}</a></div></div>
      <p class="mark"><a class="text-link" href="prescription-form.html">Open the prescription form</a> to fill in, print or save.</p>''', "night")
    body += section(f'<div class="faq-grid">{head("Questions", "Good to know <em>first.</em>")}{faqs(r["faqs"] + [("How long does it take?", "It depends on the restoration, the number of units and shipping distance. We confirm the date with your quote.")])}</div>', "light", "faq")
    seen = [v for v in READY_VIDEOS if v.get("restoration") == r["slug"]]
    if seen:
        body += section(head("On video", "See the <em>finished work.</em>") + '<div class="reel">' + "".join(clip(v, link=False) for v in seen) + "</div>", "night")
    body += section(head("Often sent together", "Related <em>restorations.</em>") + '<div class="gallery">' + "".join(piece(BY_IMAGE[k]) for k in RELATED[r["image"]].split()) + "</div>")
    page(r["slug"], r["title"], r["description"], body, [HOME, ("Restorations", "restorations.html"), (r["name"], None)],
         [{"@type": "Service", "name": r["name"], "description": r["description"], "provider": {"@id": SITE + "#org", "@type": "Organization", "name": "Meixiao Dental", "url": SITE}}], under="restorations")

# ---------------------------------------------------------------- all restorations
trail = [HOME, ("Restorations", None)]
body = f'''
  <section class="page-hero finder">
    <div class="wrap">
      {crumbs(trail)}
      <p class="kicker">Restorations</p><h1>Which restoration <em>do you need?</em></h1>
      {pills("need", "Show what suits", [("all", "Show all")] + [(k, t) for k, t, _ in NEEDS], "all")}
      <p class="found" role="status">Everything we make, in eight categories.</p>
    </div>
  </section>'''
body += section('<h2 class="sr">Restorations</h2><div class="gallery shelf">' + "".join(piece(r, "quarter", True) for r in RESTORATIONS) + "</div>")
body += section(head("Side by side", "Compare two <em>materials.</em>", "General differences, not test results. The clinician decides what suits the patient.")
                + '<div class="versus" hidden></div><details class="all-materials"><summary>See every material in one table</summary><div>'
                + table("Crowns and bridges", "Crowns and bridges", FIXED_HEAD, FIXED) + table("Removable", "Removable partials", REMOVABLE_HEAD, REMOVABLE)
                + '</div></details><p class="mark">Still unsure? <a class="text-link" href="contact.html?service=Several%20%2F%20not%20sure">Describe the case</a> and ask us.</p>', "night", "compare")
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
FORM_LINK = '<a class="text-link" href="prescription-form.html">prescription form</a>'
ROUTES = {
    "digital": ("I have scan files", "STL, PLY or OBJ", '<path d="M14 6h14l8 8v28H14zM28 6v8h8"/><path d="M20 30l5-9 5 9zM20 30l5 4 5-4"/>', [
        ("Check the scan", "The prepared tooth, its neighbours and the opposing arch are complete. No holes near the margin, and the bite closes."),
        ("Export and name the files", "Save as STL, PLY or OBJ. Name each file with your case number, never the patient's name."),
        ("Fill in the prescription", f"Use our {FORM_LINK}, then save it as a PDF next to the scans."),
        ("Request a quote", 'Send the details through the <a class="text-link" href="contact.html">contact page</a>. We reply with price, turnaround and how to upload the files.')]),
    "physical": ("I have impressions or models", "Sent by courier", '<path d="M6 16l18-9 18 9v18l-18 9-18-9zM6 16l18 9 18-9M24 25v18"/>', [
        ("Disinfect and wrap", "Follow your own protocol, then wrap each impression or model separately."),
        ("Bag the prescription", f"Print our {FORM_LINK} and seal it in a bag, so it stays dry."),
        ("Use a rigid inner box", "Put both inside. Nothing should move when you shake it."),
        ("Pad every side", "Put the inner box in a shipping carton with padding all round."),
        ("Ask for the address, then ship", 'Request a quote through the <a class="text-link" href="contact.html">contact page</a>. We confirm where to send the box. Keep the tracking number.')]),
}
FILES = [("1042-upper.stl", 1), ("1042-lower.stl", 1), ("1042-bite.stl", 1), ("1042-prescription.pdf", 1), ("patient-name.stl", 0)]
files = "".join(f'<li class="{"" if ok else "no"}"><span>{name}</span><small>{"Ready" if ok else "Do not use names"}</small></li>' for name, ok in FILES)
VISUAL = {
    "digital": f'<div class="files"><p>Case 1042 <small>Example</small></p><ul>{files}</ul></div>',
    "physical": box_drawing(),
}
choices = "".join(f'''<label><input type="radio" name="route" value="{key}"{" checked" if key == "digital" else ""}><span><svg viewBox="0 0 48 48" aria-hidden="true">{icon}</svg><b>{title}</b><small>{small}</small></span></label>''' for key, (title, small, icon, _) in ROUTES.items())
body = f'''
  <section class="page-hero route-hero">
    <div class="wrap">
      {crumbs(trail)}
      <div class="split"><div><p class="kicker">Send a case</p><h1>What are you <em>sending us?</em></h1><p class="lead">Choose one, and the steps and checklist below follow.</p></div>
        <fieldset class="routes"><legend class="sr">What are you sending?</legend>{choices}</fieldset></div>
    </div>
  </section>'''
steps = ""
for key, (title, _, _, todo) in ROUTES.items():
    items = "".join(f'<li><p class="num">{n:02}</p><h3>{t}</h3><p>{text}</p></li>' for n, (t, text) in enumerate(todo, 1))
    heading = "From scan file <em>to upload.</em>" if key == "digital" else "Packed so it <em>arrives intact.</em>"
    steps += f'''<div class="route" data-route="{key}">{head("Scan files" if key == "digital" else "Impressions and models", heading)}
        <div class="route-grid"><div class="route-view">{VISUAL[key]}</div><ol class="steps">{items}</ol></div></div>'''
body += section(steps, "light", "steps")
READY = [("", "Case number (no patient name)"), ("", "Restoration type and material for each tooth"), ("", "Tooth numbers, with abutments and pontics marked"), ("", "Shade, plus photos for front teeth"),
         ("digital", "Upper and lower scans, complete at the margin"), ("digital", "Bite scan"), ("digital", "Implant system, platform and scan body, if it applies"),
         ("physical", "Impressions or models, disinfected and wrapped"), ("physical", "Bite record"), ("physical", "Implant system, platform and parts, if it applies"), ("physical", "Rigid inner box, with padding on every side"),
         ("", "Margin, contact and bite preferences"), ("", "Date you need it"), ("", "Contact person for questions")]
body += section(f'<div class="split"><div>{head("Checklist", "Before it <em>leaves you.</em>", "Tick what is ready. Nothing here is sent or saved.")}<p class="form-link">{btn("prescription-form.html", "Open the prescription form", True)}</p></div><div class="tick">'
                + "".join(f'<label{f""" data-route="{route}" """.rstrip() if route else ""}><input type="checkbox"><span>{text}</span></label>' for route, text in READY)
                + '<div class="tick-foot"><p class="tick-count" role="status"></p><button type="button" class="chip tick-copy">Copy the checklist</button></div></div></div>', "night", "checklist")
body += section('<div class="split">' + head("What happens next", "Once we have <em>your case.</em>") + '<ol class="steps">'
                + "".join(f'<li><p class="num">{i:02}</p><h3>{t}</h3><p>{d}</p></li>' for i, (t, d) in enumerate([
                    ("Review &amp; quote", "We check the files, confirm materials, price and turnaround, and raise any questions before we start."),
                    ("Design &amp; manufacture", "Technicians design, mill or cast, then finish and stain each restoration."),
                    ("Quality check &amp; delivery", "After quality control, your case is packed and sent with tracking.")], 1)) + "</ol></div>")
page("send-a-case", "How to Send a Dental Case: Scans or Impressions | Meixiao Dental", "Steps for sending scan files or impressions to our dental laboratory, with a packing guide, a checklist and a prescription form to print.", body, trail)

# ---------------------------------------------------------------- prescription form
trail = [HOME, ("Send a case", "send-a-case.html"), ("Prescription form", None)]


def field(label, wide=""):
    return f'<label class="{wide}"><span>{label}</span><input type="text"></label>'


def boxes(label, options, wide="wide"):
    return f'<fieldset class="{wide}"><legend>{label}</legend>' + "".join(f'<label><input type="checkbox"><span>{o}</span></label>' for o in options) + "</fieldset>"


def teeth_row(numbers):
    return "".join(f'<label><input type="checkbox" aria-label="Tooth {n}"><span>{n}</span></label>' for n in numbers)


UPPER = [*range(18, 10, -1), *range(21, 29)]
LOWER = [*range(48, 40, -1), *range(31, 39)]
body = f'''
  <section class="page-hero sheet-hero">
    <div class="wrap">{crumbs(trail)}<h1>Prescription <em>form.</em></h1><p class="lead">Fill it in here, or print it blank and write by hand. Nothing you type is sent or saved by this website.</p>
      <div class="actions"><button type="button" class="btn" data-print>Print or save as PDF</button><button type="reset" form="rx" class="btn btn-line">Clear the form</button></div></div>
  </section>
  <section class="section light sheet-wrap">
    <form class="sheet" id="rx" autocomplete="off">
      <header><b>Meixiao Dental Laboratory</b><span>Case prescription</span></header>
      <p class="warn">Do not write the patient's name. Use your own case number.</p>
      <div class="fields">
        {field("Case number")}{field("Date")}{field("Date needed")}
        {field("Clinic or laboratory")}{field("Contact person")}{field("Email or phone")}
        {boxes("Restoration", ["Zirconia, monolithic", "Zirconia, layered", "E.max", "PFM", "Implant", "Denture", "Cobalt-chrome", "PEEK", "PMMA"])}
        <fieldset class="wide teeth"><legend>Teeth (FDI numbers)</legend><div>{teeth_row(UPPER)}</div><div>{teeth_row(LOWER)}</div></fieldset>
        {field("Abutments and pontics", "two")}{field("Shade")}
        {field("Shade of the prepared tooth")}{field("Margin")}{field("Contacts and bite clearance")}
        {field("Implant system")}{field("Platform")}{field("Scan body")}
        {boxes("Enclosed", ["Upper scan", "Lower scan", "Bite scan", "Upper impression or model", "Lower impression or model", "Bite record", "Photos", "Implant parts"])}
        {boxes("Stage", ["Finish", "Try-in first", "Framework only", "Design only"])}
        <label class="wide"><span>Notes</span><textarea rows="4"></textarea></label>
        {field("Prescribed by", "two")}{field("Signature")}
      </div>
    </form>
  </section>'''
page("prescription-form", "Dental Lab Prescription Form to Print | Meixiao Dental", "A one-page dental laboratory prescription form. Fill it in on screen, print it or save it as a PDF to send with your case.", body, trail, under="send-a-case")

# ---------------------------------------------------------------- videos
def videos_page(shown, plan):
    main_film, process, work = ([v for v in shown if v["group"] == g] for g in ("main", "process", "work"))
    samples = not plan and any(v not in READY_VIDEOS for v in shown)
    trail = [HOME, ("Filming plan" if plan else "Our work", None)]
    notice = ""
    if plan:
        notice = '<p class="plan-note"><b>Filming plan.</b> For our own team: this page is not in the menu or in search results. Each frame below shows which video goes there and what to film.</p>'
    elif samples:
        notice = '<p class="plan-note"><b>Sample videos.</b> Clips marked “Sample” are free stock footage. They do not show our laboratory or our work, and our own videos will replace them.</p>'
    lead_film = clip(main_film[0], 2, plan=plan) if main_film else ""
    body = f'''
  <section class="page-hero work-hero">
    <div class="wrap">
      {crumbs(trail)}{notice}
      <div class="{"page-grid" if lead_film else ""}"><div><p class="kicker">Our work</p><h1>Watch how <em>it is made.</em></h1><p class="lead">See how a case moves through the laboratory, and what it looks like when it is finished.</p>
        <div class="actions">{btn("contact.html", "Request a quote")}{btn("send-a-case.html", "How to send a case", True)}</div></div>
        <div>{lead_film}</div></div>
    </div>
  </section>'''
    if process:
        choices = "".join(f'''<label><input type="radio" name="chapter" value="{n}"{" checked" if n == 1 else ""}><span><i>{n:02}</i><b>{esc(v["title"])}</b><small>{v["length"]}</small></span></label>''' for n, v in enumerate(process, 1))
        films = "".join(f'<div data-chapter="{n}">{clip(v, plan=plan)}</div>' for n, v in enumerate(process, 1))
        body += section(head("How we work", "One case, <em>step by step.</em>", "Choose a step to watch it.") + f'<div class="film"><div class="film-view">{films}</div><fieldset class="chapters"><legend class="sr">Choose a step</legend>{choices}</fieldset></div>', "light", "step-by-step")
    if work:
        body += section(head("Finished cases", "Look <em>closely.</em>", "A short look at each kind of work." if samples else "Short clips of finished restorations.") + f'<div class="reel{" of-three" if len(work) == 3 else ""}">' + "".join(clip(v, plan=plan) for v in work) + "</div>", "night", "cases")
    if plan:
        body += section(head("Before you film", "Simple rules, <em>better videos.</em>") + '<div class="duo"><div class="panel"><h3>Do</h3>' + checks([
            ("Use a recent phone on a stand", "the camera must not shake"), ("Hold it sideways for the steps", "and upright for finished cases"), ("Light from one side", "a window or one lamp, never a flash"),
            ("Hold each shot for 10 seconds", "it makes cutting much easier"), ("Clean the bench first", "and wipe the lens"), ("Add short English captions", "many people watch without sound")])
            + '</div><div class="panel other"><h3>Never show</h3>' + checks([
            ("Patient names, faces or X-rays", "also on labels and screens"), ("Other customers", "their logos, addresses or paperwork"), ("Staff who have not agreed", "ask each person first"),
            ("Popular songs", "platforms can mute or remove the video"), ("Promises we cannot prove", "such as perfect fit every time")]) + "</div></div>")
    if plan:
        return page("filming-plan", "Filming Plan for the Laboratory Videos | Meixiao Dental", "Which videos to film for the Meixiao Dental website, what each one should show, and simple rules for filming them.", body, trail, index=False)
    page("our-work", "Our Work: Videos From the Dental Laboratory | Meixiao Dental", "Watch how crowns, bridges, implant work and frameworks are designed, milled, finished and checked at Meixiao Dental.", body, trail,
         [video_data(v) for v in shown if v in READY_VIDEOS and v.get("date")], index=not samples)


videos_page(VIDEOS, True)
if SHOWN_VIDEOS:
    videos_page(SHOWN_VIDEOS, False)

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
        <p>This website sets no cookies of its own and has no advertising or analytics trackers. The case builder, the checklist and the prescription form work in your browser, and what you enter there is not saved by us.</p>
        <h2>Other companies involved</h2>
        <p>The website is hosted on GitHub Pages, and its fonts load from Google Fonts. Your browser sends both of them technical details, such as your IP address, to load the page. Their own privacy policies explain how they use this.</p>
        <!-- videos -->
        <h2>Your choices</h2>
        <p>To ask what we hold about you, or to have it corrected or deleted, use the details on the <a class="text-link" href="contact.html">contact page</a>.</p>
      </div>'''.replace("        <!-- videos -->\n", '        <p>Our videos are hosted by YouTube. Nothing loads from YouTube until you press play. After that, YouTube receives your IP address and may store information on your device.</p>\n' if any(v.get("youtube") for v in VIDEOS) else ""))
page("privacy", "Privacy | Meixiao Dental", "What the Meixiao Dental website does with the information you enter, and which other companies are involved in showing it.", body, trail)

# ---------------------------------------------------------------- not found
body = hero([HOME, ("Page not found", None)], "Page not found", "This one is <em>missing.</em>", "The page may have moved, or the address may be mistyped.",
            btn("index.html", "Go to the home page") + btn("restorations.html", "See restorations", True), frame("implant", "Implant, abutment and crown"))
page("404", "Page not found | Meixiao Dental", "This page could not be found.", body, [HOME, ("Page not found", None)], index=False, base='\n  <base href="/Meixiao-dental/">')

today = datetime.date.today().isoformat()
urls = "\n".join(f"  <url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod></url>" for p in ["", *pages])
(ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8", newline="\n")
print(len(pages) + 1, "pages built")
