# Meixiao Dental: website

Static HTML, CSS and JavaScript with no build step. Open `index.html` in a browser.

- `assets/img/` holds original 3D illustrations of restorations (finished and design views).
- `python tools/render.py` redraws them from `tools/render.html` (needs Edge or Chrome).
- To add a video, give its entry in `tools/videos.json` a `youtube` id or a `file`, plus a `poster` picture and a `date` (YYYY-MM-DD), then run `python tools/pages.py`. It then replaces the sample. `filming-plan.html` lists what to film.
- Files named `sample-*` in `assets/video` are free stock clips from [Pexels](https://www.pexels.com/license/), credited on the page. They must stay labelled as samples, and are to be deleted once the laboratory's own videos are in.
- `index.html` is edited by hand. Every other page is built by `python tools/pages.py`, which holds their text and copies the header, footer, contact details and form from `index.html`. Run it after changing either, and never edit the built pages directly.

## Before launch

- [ ] Replace the example email, phone, address and hours in `index.html` (quote section, footer and form `action`).
- [ ] Connect the quote form to a form service or backend. It currently opens the visitor's email app.
- [ ] Confirm every service, material, quality check, unbranded packaging, tracked shipping and single-case offer with the laboratory.
- [ ] Have the laboratory check the options, prescription lists and answers on the restoration, clinic and lab pages.
- [ ] Have the laboratory check the material comparison, the tooth maps, the finder and the prescription form (`FIXED`, `REMOVABLE`, `DETAIL` and `NEEDS` in `tools/pages.py`).
- [ ] Have the privacy page reviewed, and update it when a form service or analytics is added.
- [ ] Add real laboratory and case photographs when available (with permission).
- [ ] If the site moves to its own domain, update the canonical URL, social image URL, structured data, and `SITE` and the 404 `base` in `tools/pages.py`.
