# Arman Portfolio Site ( UI/UX Designer )

One-page portfolio site for Arman, UI/UX Designer & Product Researcher,
built from the Figma design ("Portfolio Ui /Ux designer" frame, 1920px canvas).

## Stack

Plain **HTML, CSS and JavaScript** — no framework, no build step.
Animation libraries (e.g. GSAP) will be added later, section by section.

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Structure

```
index.html        Page markup (semantic sections, data-section hooks)
css/style.css     All styles; scales proportionally below the 1920 design width
js/main.js        Mobile nav, form chips, footer year (minimal for now)
assets/           Images and icons exported from Figma (WebP/PNG/SVG)
```

## Status

Static build first. Animations are planned next, defined section by section.
Sections carry `data-section` / `data-animate` attributes ready for that pass.

Known placeholders (from the design, to be replaced):
- Selected Works shows repeated "01 / Cool Towel" cards, as in Figma.
- Social sticker links and the Download CV link point to `#`.
- The contact form has no backend yet; submitting shows a note to email
  hello@armandesigns.com instead.
