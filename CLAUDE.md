# Project: Z8RT (زقرت) portfolio website

Build a single-page, fast, static portfolio site for a freelance/creative marketing team. Everything you need is in this folder. **Do not ask the owner questions. Use the content as given, build it, and list open TODOs at the end of your final message.**

## Read first
- `content/site-content.json` is the single source of truth for all copy, links, stats, paths. Render the site from it (inline it or load it with fetch).
- `assets/` holds logos, brand files, screenshots and video previews. Reference files by those exact paths.

## Stack and constraints
- Plain HTML + CSS + vanilla JS. No framework, no build step, no backend. It must run by opening `index.html` and deploy as-is to Netlify, Vercel or GitHub Pages.
- Arabic is the primary language: `<html lang="ar" dir="rtl">`. Brand/client English names stay LTR where shown.
- Load Cairo (or Tajawal) from Google Fonts with a system-ui fallback.
- Mobile first (most visitors come from phones via WhatsApp/TikTok links). Must look right at 360px and 1440px.
- Performance: lazy-load images, `preload="none"` + poster on videos, no autoplay audio, total page weight small.
- Accessibility: alt text, contrast AA, visible focus states, `prefers-reduced-motion` respected.

## Design tokens (from the brand logo)
- Background navy `#122249`, card `#1a2f62`, text `#ffffff` / muted `#d6dbea`
- Accent coral `#F15B4A`, light gray `#E9E9E9`
- Rounded corners 20–24px, generous spacing, dark theme only.
- Logo tiles: most client logos need a **white** tile; `muscle-house.png` needs a **dark (#111)** tile; `aura.png` is a full navy square (use cover, no padding). See `assets/clients/clients-overview.png` for the exact look to match.

## Page structure (in order)
1. **Hero**: play `assets/brand/z8rt-logo-intro.mp4` muted, playsinline, once, on the navy background (it is a 840x1080 portrait video with the same navy, so blend it seamlessly or show the static logo `z8rt-logo-transparent.png` with a CSS fade-in as fallback). Under it: tagline and a coral WhatsApp CTA button.
2. **Headline stat**: big animated counter "1B+" with the label and `special_line_ar` from `headline_stat`. Strongest proof; make it prominent and repeat it (hero badge, this section, why-us, footer).
3. **Services**: cards from `services`.
4. **Featured work**: Aura first:  show the preview video (with poster) and the TikTok link.
5. **Clients**: grid of all 8 clients, logo tile + name (AR/EN) + `delivered_ar`.
6. **Why us** (`why_us` in the JSON, and `assets/clients/why-us.png` as an optional shareable image): 6 cards in the colloquial Gulf voice; includes the algorithms point, so do not render a separate algorithms section as well. Original item below is merged into this.
6b. **Algorithms section**: use `algorithms_section_draft_ar` as is. Do not invent numbers.
7. **Contact**: WhatsApp button (`whatsapp_link`), email as a `mailto:` link, short line inviting briefs.
8. Footer: brand name, email, © current year.

## Behaviour details
- Sticky top bar with logo and WhatsApp button (small).
- Floating WhatsApp button bottom-left on mobile. Prefilled message: "السلام عليكم، أبي أستفسر عن خدماتكم".
- Smooth scroll, subtle reveal-on-scroll (fade + 24px rise, ease-out, ~600ms) to echo the logo intro.
- Contact is shown prominently in the hero CTA, the Contact section and the footer: WhatsApp 0538605892 and email z8rt.edit@gmail.com (both, always together).
- Never name or attack specific competitor companies in copy.
- Never mention any individual creator by name, and the only view figure written in site copy is "1B+" (screenshots in assets/work/powr may be shown as images as they are).
- Tools line wherever tools are listed: After Effects, DaVinci Resolve, Adobe apps and more.
- Open Graph + Twitter meta tags with the logo; Arabic `<title>` and description.
- Add `robots.txt` and a simple `sitemap.xml`.

## Known gaps (leave as TODO in code comments, do not block the build)
- POWR work samples (in `assets/work/powr/`) are optional screenshots for a small gallery under the POWR card; `TODO_MATCH_URL` entries: the 4 YouTube Shorts URLs are in `known_youtube_shorts_urls_unmatched` but not yet matched to titles.
- Fifth short of the POWR package: no data yet.
- WhatsApp number assumed Saudi `+966`; confirm.
- Crunch Plus, Pix Store, Muscle House, Burghi, Peaks, Minbar Alhilal have no work samples yet; render the client card without a gallery.
- No pricing: do not show prices. Contact via WhatsApp only.

## Final message format
Short: what was built, how to run/deploy, and the TODO list above (updated).
