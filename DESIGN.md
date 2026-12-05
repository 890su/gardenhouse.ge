---
name: Courtyard
description: A wooden house in a Georgian yard at golden hour; limewash and stone grounds, terracotta for the one action, ochre for prices.
colors:
  limewash: "#f4efe5"
  stone: "#e7dfcf"
  sheet: "#fbf8f2"
  ink: "#29251e"
  ink-soft: "#4a4338"
  ink-muted: "#655d4f"
  terracotta: "#a4472a"
  terracotta-deep: "#8a3a21"
  ochre-price: "#8c6418"
  amber: "#c8902e"
  saperavi: "#4a1b25"
  saperavi-tint: "#efe2dc"
  vine: "#56664e"
  vine-deep: "#434f3c"
  vine-tint: "#e3e6d8"
  water: "#2c5877"
  water-tint: "#dfe7ec"
  line: "#d9cfbe"
typography:
  display:
    fontFamily: "Bitter, Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(2.6rem, 4.8vw, 4.3rem)"
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: "-0.018em"
  display-ka:
    fontFamily: "Noto Serif Georgian, Bitter, Georgia, serif"
    fontSize: "clamp(2rem, 3.9vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  headline:
    fontFamily: "Bitter, Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(1.9rem, 3.2vw, 2.8rem)"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.018em"
  headline-ka:
    fontFamily: "Noto Serif Georgian, Bitter, Georgia, serif"
    fontSize: "clamp(1.6rem, 2.8vw, 2.5rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0em"
  title:
    fontFamily: "Bitter, Noto Serif Georgian, Georgia, serif"
    fontSize: "1.45rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.018em"
  numeral:
    fontFamily: "Bitter, Georgia, serif"
    fontSize: "2.2rem"
    fontWeight: 500
    lineHeight: 1
  body:
    fontFamily: "FiraGO, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "FiraGO, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 700
    lineHeight: 1.3
  fine:
    fontFamily: "FiraGO, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "0.84rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  card: "16px"
  pill: "999px"
spacing:
  gutter: "clamp(16px, 4.5vw, 64px)"
  section: "clamp(72px, 9vw, 128px)"
  head-gap: "clamp(32px, 4vw, 56px)"
  column-gap: "clamp(32px, 6vw, 96px)"
  card-pad: "clamp(18px, 2.2vw, 26px)"
  stack: "14px"
  container: "1280px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-deep}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "52px"
  button-outline-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
  price-chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ochre-price}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  quiz-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  quiz-option:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
    height: "76px"
  quiz-option-selected:
    backgroundColor: "#f8ebe3"
  quiz-chip:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  quiz-chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "#ffffff"
  input:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
    height: "52px"
  wine-band:
    backgroundColor: "{colors.saperavi}"
    textColor: "#f7e9e3"
  footer:
    backgroundColor: "{colors.ink}"
    textColor: "#cfc6b8"
  header:
    backgroundColor: "{colors.limewash}"
    textColor: "{colors.ink}"
    height: "66px"
---

# Design System: Courtyard

## Overview

**Creative North Star: "The Courtyard at Golden Hour"**

The page sells a life before it sells a product: a wooden house standing in a Georgian yard, photographed in late warm light, and then a short conversation that turns that wish into a fitting model and an honest price range. Everything around the photograph is built from the yard's own materials: limewash walls for the ground, worn stone for the alternate ground, terracotta roof tile for the single thing to press, ochre for money, and one deep Saperavi band where the process is told.

Density is calm and generous. Sections breathe (72 to 128px vertical), grounds alternate flat between limewash and stone with no dividing ornaments except one: a thin amber carved-balcony lattice strip that tops the wine band. Surfaces are soft: 10 to 16px corners, warm diffuse shadows only on floating cards (the quiz, the final form). Photographs carry the colour; the interface stays quiet around them and never captions them. A single footer line states that house images are visualizations.

Two voices per script. A slab-serif display (Bitter 500, Noto Serif Georgian 600 for Mkhedruli) speaks the headlines like painted signage on wood; FiraGO 400/700 carries everything a visitor reads or taps, in Georgian, Russian and English alike.

**Key Characteristics:**
- Full-bleed golden-hour photograph as the first viewport, copy bottom-left over a radial scrim, quiz card on the right.
- Flat alternating grounds: limewash, stone, one Saperavi band, ink footer.
- Terracotta is the only action colour; ochre is the only price colour.
- Soft radii (10/12/16px), soft warm shadows, no decorative outlines.
- Slab-serif display, FiraGO text, Georgian sized down and opened up.

## Colors

A warm, earthen palette taken from a Georgian yard: lime plaster, stone, roof tile, dried ochre and Saperavi wine, with ink for text.

### Primary
- **Roof-Tile Terracotta** (terracotta): every primary button, the quiz progress bar, selected quiz options, focus ring, link underlines, the open FAQ marker, check marks in the kit list. Nothing else on the page is terracotta.
- **Fired Terracotta** (terracotta-deep): hover state of terracotta, text links, error text, the promo nav item.

### Secondary
- **Dried Ochre** (ochre-price): prices only: the hero price chip, house-card prices, the first row of the quiz price range.
- **Lattice Amber** (amber): the lattice strip, step numerals on the wine band, small dots in hero facts, text selection. Decorative accent, never text on light grounds.

### Tertiary
- **Saperavi** (saperavi): the single "how it works" band. **Saperavi Wash** (saperavi-tint): the current item in the mobile menu.

### Neutral
- **Limewash** (limewash): page ground, header glass, mobile dock glass.
- **Courtyard Stone** (stone): alternate section ground (kit, promo, final call), quiet fills for icon wells, language switch track, FAQ markers, progress track.
- **Whitewashed Sheet** (sheet): floating cards (quiz, final form, roof note, mobile menu), price chip.
- **Walnut Ink** (ink): text, footer ground, selected quiz chip, outline-button stroke. **Ink Soft** (ink-soft) for secondary copy, **Ink Muted** (ink-muted) for fine print and step counters.
- **Lime Seam** (line): hairline dividers and input/option strokes at rest.
- **Vine** (vine, vine-deep, vine-tint) and **Water** (water, water-tint): shared state colours: vine-tint/vine-deep is the success status, water is informational (floor-plan windows and source links on the business and property pages). Their names are shared with the calculator and promo race.

### Named Rules
**The One Tile Rule.** Terracotta means "press this". If it is not an action, a selection or a focus state, it is not terracotta.

**The Ochre Means Money Rule.** Ochre colours a price and nothing else; a price is never terracotta.

**The One Wine Band Rule.** Saperavi appears once per page, on the process band, topped by the amber lattice. Every other section sits on limewash or stone.

**The Shared Names Rule.** Token names (`--paper`, `--paper-2`, `--sheet`, `--ink`, `--ink-2`, `--ink-3`, `--route`, `--land`, `--water`, `--price`, `--line`) are shared with the calculator and promo race stylesheets. Change values, never names.

## Typography

**Display Font:** Bitter 500/600 (Noto Serif Georgian 600 for Mkhedruli, Georgia fallback)
**Body Font:** FiraGO 400/700 (Noto Sans Georgian, system-ui fallback)

**Character:** A sturdy, friendly slab serif for headings, like carved or painted lettering on timber, set against FiraGO's clear humanist sans that covers all three scripts in one family.

### Hierarchy
- **Display** (Bitter 500, clamp(2.6rem, 4.8vw, 4.3rem), 1.06, -0.018em): the hero H1 only, white with a soft dark text-shadow over the photograph. Georgian: Noto Serif Georgian 600, clamp(2rem, 3.9vw, 3.5rem), 1.2, no tracking. Phones: 2.3rem (Georgian 1.7rem).
- **Headline** (Bitter 500, clamp(1.9rem, 3.2vw, 2.8rem), 1.12): section H2s, balanced wrap. Georgian 600, clamp(1.6rem, 2.8vw, 2.5rem), 1.25.
- **Title** (Bitter 500, 1.3 to 2rem, 1.05 to 1.2): house names (2rem), quiz title and offer (1.35 to 1.6rem), process steps (1.45rem), trust items (1.3rem), FAQ questions (1.12rem). Georgian titles drop to 1.05 to 1.5rem at 600.
- **Numeral** (Bitter 500, 2.2rem, 1, amber): step numbers on the wine band.
- **Body** (FiraGO 400, 17px, 1.6; 16px on phones): all reading copy, max 44 to 68ch.
- **Label** (FiraGO 700, 0.84 to 1rem): buttons, nav links, option names, field labels, step counter. Sentence case, never tracked uppercase.
- **Fine** (FiraGO 400, 0.78 to 0.86rem, ink-muted): consent lines, notes, footer disclaimer.

### Named Rules
**The Two Voices Rule.** Display face for headings and step numerals only; everything tappable or readable at length is FiraGO. Two weights each: Bitter 500/600, FiraGO 400/700. FiraGO 900 is retired.

**The Mkhedruli Step-Down Rule.** Georgian headings use Noto Serif Georgian 600, roughly 15 to 25% smaller, line-height opened to 1.2 to 1.25, zero tracking.

**The Tabular Price Rule.** Every price, size and step counter uses tabular figures.

## Layout

Single centred container, `min(100% - 2 × gutter, 1280px)`, gutter clamp(16px, 4.5vw, 64px). Sections are full-bleed grounds with clamp(72px, 9vw, 128px) vertical padding. Section heads are a two-column grid (headline left, lead right, aligned to the bottom) above the content.

Rhythm by section: hero photograph → house trio (3 columns) → Saperavi process band (4 steps) → kit on stone (three columns: intro with roof note, "from the factory", "done separately") → trust (photo left, list right) → promo strip on stone → FAQ (heading left, list right) → final call on stone (copy left, form card right) → ink footer.

Breakpoints: 1180px collapses the menu into a round "more" button with a dropdown sheet; 900px stacks every two-column grid, moves the hero photo above the copy on an ink ground (4:3, max 52svh) and drops the quiz below it; 640px goes single column, hides hero facts, and shows a sticky bottom dock (primary button plus round outline button) on a limewash glass with safe-area padding. The dock slides away when the quiz or form is on screen.

## Elevation & Depth

Mostly flat: depth comes from alternating grounds and from photographs. Shadows are reserved for things that float above a ground: the quiz card, the final form card, the mobile menu sheet, the quiz dialog.

### Shadow Vocabulary
- **Card float** (`box-shadow: 0 24px 50px -28px rgb(41 37 30/.42), 0 4px 14px -6px rgb(41 37 30/.14)`): quiz card, final form, mobile menu.
- **Button lift** (`box-shadow: 0 8px 18px -12px rgb(138 58 33/.7)`): primary terracotta buttons only.
- **Dialog** (`box-shadow: 0 30px 80px -20px rgb(0 0 0/.55)`): the quiz when opened as a modal, over a 60% ink backdrop with 3px blur.
- **Glass** (limewash at 92 to 94% with 10px backdrop blur): sticky header and mobile dock.

### Named Rules
**The Float Only Rule.** A shadow means the element sits above the ground (a card, a sheet, a dialog). Sections, house cards and lists never cast shadows.

## Shapes

Soft and domestic. Buttons and inputs 10px, cards, photos and options 12px, floating cards (quiz, forms) 16px, the quiz dialog 22px, small thumbnails 8px. Pills (999px) for the price chip, language switch, quiz chips and small price-note tags. Round 40 to 44px wells for icon buttons (close, menu) and the FAQ plus/minus. Photographs are clipped to 12px with no frame. Dividers are 1px Lime Seam hairlines; the only heavier rule is the 1.5px ink underline under kit column headings.

## Components

### Buttons
- **Shape:** gently rounded (10px), min height 52px (44 to 50px in header and dock), padding 0 24px, FiraGO 700.
- **Primary:** terracotta fill, white label, optional trailing arrow, button-lift shadow.
- **Hover / Focus:** fills Fired Terracotta and lifts 1px; trailing arrow nudges 3px right; focus is a 3px terracotta outline at 3px offset. Busy state drops to 70% opacity.
- **Outline:** transparent with a 1.5px inset ink stroke (2px currentColor variant on dark), fills ink with sheet text on hover. Used for secondary actions ("pick a house" in the final call, dock companion).
- **Header WhatsApp:** ink fill, 44px, shown only when a number is configured; hidden on phones.
- **Text link:** Fired Terracotta 700 with a 45% terracotta underline that firms up on hover.

### Header
Sticky, 66px, limewash glass with a hairline bottom. Bitter 600 wordmark with mark left, centred nav (FiraGO 700, 0.92rem, ink-soft; hover and current get a 2px terracotta underline; promo item in Fired Terracotta), right side a pill language switch on stone (current tab is a sheet pill with a small shadow). Below 1180px the nav becomes a round stone "more" button opening a sheet dropdown.

### Photo Hero
Full-bleed golden-hour photograph (object-position 62% 55%), min height min(100svh - 66px, 940px), with a bottom-left radial scrim (ink-brown 62% to transparent at 62%). Bottom-left stack: price chip, display H1, one-line lead (#fbf6ee), optional facts with amber dots and a WhatsApp underline link. Right column 360 to 460px holds the quiz card at step 1. On tablets and phones the photograph becomes a 4:3 (16:10 on phones) block on an ink ground, copy below in white, quiz after.

### Price Chip
Sheet pill, ochre 700 tabular text, 6px 14px. The only place a price sits over the photograph.

### Quiz Card (signature)
Sheet card, 16px radius, card-float shadow, 14px internal gap. Head: Bitter title, step counter "Step n of 4" at right in ink-muted. A 5px stone progress track with a terracotta fill that eases (0.5s) between 25% steps. Steps slide in 28px from the right (from the left when going back), 0.42s.
- **Options (purpose, size):** two-column grid of white tiles, 76px min, 1.5px Lime Seam stroke, 12px radius, with a 64x48 photo thumbnail (or a stone well) plus 700 name and muted 0.82rem note. Hover: terracotta stroke and 1px lift. Selected: terracotta stroke doubled inset and a pale terracotta wash (#f8ebe3). Single column on phones.
- **Chips (region, timing):** white pills, 44px, 1.5px Lime Seam; selected becomes ink with white text.
- **Result:** 16:8 photo of the fitting model, Bitter offer title, size line, a hairline price list whose first row is ochre, a short note, then phone field and primary button; WhatsApp link only when configured; consent line in fine.
- **Back:** underlined muted text button. **Error:** Fired Terracotta 700 text. **Status:** warm yellow note (#fbf0d9 on #5a3d06).
- **Done:** centred terracotta check disc (56px) over a Bitter confirmation line.
- **Dialog mode:** same card in a native dialog (22px outer radius), full screen on phones with the close well visible.

### House Cards
No container: a 4:3 photo clipped at 12px on a stone placeholder (slow 1.035 zoom on hover), then Bitter name (2rem), muted 700 use line, ink-soft size, "kit from" with ochre 1.35rem price and a small stone pill tag, then a primary button and a text link. Three columns, two at 900px, one on phones. A hairline "more models" row closes the section.

### Wine Band (how it works)
Saperavi ground, amber lattice strip (18px, 50% opacity) as its top edge, white headline (max 18ch), four steps each opened by a 22% white hairline: amber Bitter numeral, white Bitter title, #ecd6d0 body. Closes with a season note on an 8% white panel with an amber calendar icon.

### Kit Columns
On stone. Column one: headline, intro, and a sheet roof note (12px, 18px 20px). Column two "from the factory": Bitter heading with 1.5px ink underline, list rows with terracotta check, 700 item and ink-soft detail, hairline separated. Column three "done separately": same heading in ink-soft with a Lime Seam underline, plain dashed-hairline rows.

### Trust List
On limewash. 5:4 photo at 12px left, headline and list right; each item opens with a hairline, Bitter 1.3rem title, ink-soft 0.95rem body.

### Promo Strip
Stone band, short padding, headline (clamp(1.6rem, 2.6vw, 2.3rem)) and one line left, primary button right; wraps on narrow screens.

### FAQ
Heading left, list right. Native disclosure rows between hairlines, Bitter 500 1.12rem questions (hover Fired Terracotta), a 28px stone circle plus that turns terracotta and becomes a minus when open. Answers ink-soft, max 68ch.

### Inputs / Fields
White, 52px, 1.5px Lime Seam stroke, 10px radius, 12px 16px. Hover ink-muted stroke; focus terracotta stroke plus a 4px 18% terracotta halo; invalid terracotta stroke on #fff6f1. Labels FiraGO 700 0.9rem with optional muted hint. Status messages: success vine-tint/vine-deep, warning #fbf0d9/#5a3d06, error #fbe3da/Fired Terracotta.

### Final Form
On stone: headline, ink-soft lead and an outline "pick a house" button left; a sheet form card (16px, card-float) right with phone and place fields side by side, full-width primary button, consent fine print.

### Footer and Dock
Ink ground, #cfc6b8 text, white Bitter wordmark and 700 white nav links, the exhibition address, and one fine line under a 14% white hairline stating that house images are visualizations. Phones add a fixed dock (limewash glass, hairline top): primary button plus a 54px outline companion.

## Do's and Don'ts

### Do:
- **Do** open with a real golden-hour photograph of the house in a yard, copy bottom-left over the radial scrim, quiz on the right.
- **Do** alternate sections flat between limewash (#f4efe5) and stone (#e7dfcf); use Saperavi once, for the process band, under the amber lattice strip.
- **Do** keep terracotta for actions, selection and focus, and ochre for prices, with tabular figures.
- **Do** set headings in Bitter 500 (Noto Serif Georgian 600 for Georgian, smaller and with opened line height) and everything else in FiraGO 400/700.
- **Do** keep corners soft (10px controls, 12px cards and photos, 16px floating cards) and shadows on floating cards only.
- **Do** show WhatsApp actions only when a number is configured.

### Don't:
- **Don't** caption photographs; one footer line states that images are visualizations.
- **Don't** add a second action colour or colour a price terracotta.
- **Don't** add a second wine band or tint other sections with Saperavi.
- **Don't** draw outlines around cards or sections as decoration; separation comes from grounds, hairlines and float shadows.
- **Don't** use FiraGO 900 or tracked uppercase labels.
- **Don't** rename the shared tokens used by the calculator and promo race.
