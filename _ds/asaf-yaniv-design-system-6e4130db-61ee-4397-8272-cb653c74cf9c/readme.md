# Asaf Yaniv — Design System

Source: one hand-built personal site ("Hero Prototype.dc.html" in the sibling
website project), created for Asaf Yaniv — an AI/automation consultant who
helps companies wire AI agents into how their business runs. No Figma or
codebase link was provided; every value here was extracted directly from the
live page's markup, inline styles and scroll-interaction logic.

Products represented: one — the personal marketing site (single page: Hero →
Problem → How I Build → Proof → About → Talk to me).

## Index
- `styles.css` — root stylesheet, imports everything below
- `tokens/` — colors, typography, spacing, effects (radii/shadows/blur/easing)
- `assets/imagery/` — the site's illustrated "textile character" scenes + the About photo
- `assets/video/` — hero x-ray reveal clip, "talk to me" selfie clip
- `assets/scripts/` — the cursor dot-lens / dot-trail interaction engine, copied verbatim
- `guidelines/` — foundation specimen cards (Colors, Type, Spacing, Foundations)
- `components/core/` — PillButton, SectionHeading
- `components/navigation/` — NavBar
- `components/cards/` — StackedCard
- `ui_kits/website/` — a recreation of the homepage composed from the components above

## Content fundamentals
Copy is written in first person, direct address ("you"), short declarative
lines with a wry, self-aware edge — e.g. the nav's rotating label reads "Fine,
it's about me" for the About section and "They did it, not me" for Proof. The
About copy is plainly autobiographical and slightly deadpan: "Father of three
(husband of one)." No emoji anywhere. Sentences are short and punchy in
headlines, longer and explanatory in body paragraphs. The recurring rhetorical
move is a two-line setup/twist: a confident claim, then a wry qualifier
("You're better with AI. Just not as good as you could be.").

## Visual foundations
- **Palette**: warm cream/tan neutrals (`#EFE6D8`, `#DBC8B1`, `#F1EAE0`) against
  near-black ink and nav (`#2E2B27`, `#15130F`), with a single wine-red accent
  (`#6B2B3A`) reserved for the word "AI" and the name "Asaf," and navy
  (`#22335C`) reserved for links and the CTA. Rust (`#C4622D`) appears only as
  the link hover state. Four near-black/near-navy darks (`#15130F`, `#241E17`,
  `#0C1424`, `#1B1D20`) back the "How I Build" stacked cards — max two
  background colors otherwise (cream tones only).
- **Type**: Switzer (loaded via Fontshare CDN), one family for everything, no
  serif or mono. Weights 400/500/600 only. Tracking is consistently tight to
  very tight (−0.02em to −0.05em) on anything large; body copy is untracked.
  Headline sizes are enormous and fluid (`clamp()`-based), from a 132px hero
  H1 to a 400px wordmark for "Asaf."
- **Imagery**: full-bleed illustrated "textile character" scenes (soft,
  handcrafted, muted-warm) for every major section, plus one real photo (Asaf
  on a sofa) for About. No stock photography, no icon illustrations — imagery
  carries the storytelling, text sits on top or beside it.
- **Backgrounds**: solid cream fields; section boundaries are marked by a
  ~140–180px frosted `backdrop-filter: blur()` band masked to fade top and
  bottom, never a hard line or divider rule.
- **Animation**: scroll-triggered word-by-word reveals (`clip-path` wipe +
  translateY, ease `cubic-bezier(0.16,1,0.3,1)`), a nav label that
  crossfades/wipes to new copy per section, and a scroll-scrubbed "stacked
  card" sequence where four dark panels slide up and cover one another 1:1
  with scroll position. No bounce, no spring easing — every motion is a soft
  ease-out.
- **Hover/press**: buttons darken slightly (navy → darker navy) or lighten
  (cream → white) and scale up ~2.5% on hover; no shadows appear on press,
  only background + scale change.
- **Shadows**: soft and infrequent — a diffuse shadow under the floating nav
  pill, a soft navy glow under the primary CTA, and a blurred radial "ground
  shadow" beneath the About photo. Never a sharp drop-shadow.
- **Corners**: pill/999px for every button and the nav; 40px for desktop
  stacked cards; 28px for the video frame; 20–26px on mobile equivalents.
  Nothing is a hard rectangle except full-bleed photography.
- **Transparency/blur**: used exactly once as a motif — the frosted seam
  between sections — plus a translucent cream chip for the "drag to see
  inside" touch hint. Not used decoratively elsewhere.
- **Cursor interaction**: on desktop/non-touch, a soft dot-grid lens follows
  the cursor across the hero (revealing an x-ray video underneath the surface
  image) and trails a wine-colored dot pattern site-wide, suppressed over
  interactive/text elements (`data-dot-trail-suppress`). Purely a desktop
  flourish — absent on touch and `prefers-reduced-motion`.

## Iconography
No icon system and no logo — the wordmark "Asaf Yaniv" set in Switzer stands
in for a mark. The only recurring icon is a hand-drawn 8-point "compass/burst"
SVG (radiating lines, no fill) used once per stacked card in "How I Build";
copy that exact SVG rather than substituting a CDN icon. No emoji, no unicode
glyphs as icons.

## Intentional additions
- `SectionHeading` — the site itself has no single "heading" component (each
  H1/H2 is hand-styled inline); this factors out the one real pattern (huge,
  tight-tracked, balanced type at 3 sizes) since it recurs 5+ times.

## Caveats
- The page declares `"PP Neue Montreal"` first in its font stack but never
  loads it (no `@font-face`/link for it anywhere) — Switzer, loaded from
  Fontshare, is what actually renders. If real PP Neue Montreal files exist,
  send them and I'll wire up the `@font-face` and swap the primary token.
- The scroll-driven behaviors (nav label swap, word-reveal, stacked-card
  scrub, cursor dot-lens) are page-level interaction logic, not visual
  primitives, so they're documented in Visual Foundations and copied as
  source (`assets/scripts/`) rather than rebuilt as components.
- Component mount namespace is assumed to be `window.Asaf` in the card/kit
  HTML — flag it if your bundler resolves it under a different name.
