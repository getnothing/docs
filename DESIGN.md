---
name: nothing docs
description: The getnothing documentation shell, built as a field manual for each library.
colors:
  sheet-light: '#e9ebea'
  sheet-dark: '#1b1d1f'
  ink-light: '#15181b'
  ink-dark: '#e6e8e7'
  plate-light: '#f7f8f7'
  plate-dark: '#25282b'
  theme-primary: '#0e5a85'
  accent-ui: '#2f4bd8'
  accent-icons: '#f5c518'
  accent-cli: '#ff6a1a'
  accent-mcp: '#7b3fe4'
  accent-config: '#3ddc97'
  accent-docs: '#0f8b8d'
  accent-storybook: '#ff4f8b'
  accent-website: '#e5402a'
  faceplate-ink-light: '#ffffff'
  faceplate-ink-dark: '#0b0c0e'
typography:
  display:
    fontFamily: 'Recursive Variable, Recursive, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(3.25rem, 9vw, 6rem)'
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: '-0.04em'
  headline:
    fontFamily: 'Recursive Variable, Recursive, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(2.25rem, 4.4vw, 3.25rem)'
    fontWeight: 880
    lineHeight: 1.1
    letterSpacing: '-0.035em'
  title:
    fontFamily: 'Recursive Variable, Recursive, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 720
    letterSpacing: '-0.015em'
  body:
    fontFamily: 'Recursive Variable, Recursive, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.7
  figure:
    fontFamily: 'Recursive Variable, Recursive, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1.125rem, 2.2vw, 1.625rem)'
    fontWeight: 800
    letterSpacing: '-0.02em'
  micro:
    fontFamily: 'Recursive Variable, Recursive, ui-monospace, monospace'
    fontSize: '0.6875rem'
    fontWeight: 700
    letterSpacing: '0.08em'
    fontVariation: "'MONO' 1"
  label:
    fontFamily: 'Recursive Variable, Recursive, ui-monospace, monospace'
    fontSize: '0.75rem'
    fontWeight: 600
    letterSpacing: '0.08em'
    fontVariation: "'MONO' 1"
rounded:
  tick: '2px'
  control: '6px'
  surface: '9px'
  screen: '14px'
  module: '14px'
  device: '22px'
  marker: '999px'
spacing:
  grid: '32px'
  band-gap: '80px'
  gutter: '24px'
components:
  button-primary:
    backgroundColor: '{colors.accent-ui}'
    textColor: '{colors.faceplate-ink-light}'
    rounded: '{rounded.control}'
    height: '44px'
  device:
    backgroundColor: '{colors.accent-ui}'
    textColor: '{colors.faceplate-ink-light}'
    rounded: '{rounded.device}'
    padding: '8px 12px 12px'
  device-screen:
    backgroundColor: '{colors.sheet-light}'
    textColor: '{colors.ink-light}'
    rounded: '{rounded.screen}'
  readout:
    backgroundColor: '{colors.ink-light}'
    textColor: '{colors.sheet-light}'
    rounded: '{rounded.control}'
    padding: '12px 16px'
  marker:
    backgroundColor: '{colors.ink-light}'
    textColor: '{colors.sheet-light}'
    rounded: '{rounded.marker}'
    size: '22px'
---

# Design System: nothing docs

## Overview

**Creative North Star: "The Field Manual"**

Every getnothing library is an instrument, and its site is the instrument's manual. The home is a sheet of that
manual: a registration grid, crop marks, a title block in the corner, and the instrument itself running live in a
device whose faceplate is the project's colour. Its controls carry numbered markers, and the parts legend under the
hero names what each one does. Doc pages are the manual's chapters: a calm reading column, ruled sections, and
nothing on the page that competes with the text.

The system is set in one variable family, Recursive: heavy and tight for names, plain for reading, its monospace axis
for labels, part numbers and readouts. Colour is rationed by role. The project's colour owns the device, the primary
action, the header rule and the active marks; everything else is the ui theme's neutral sheet. The org landing turns
the same grammar into a rack of modules, one faceplate per project.

The world rejects the category default: a centred hero over a framed screenshot, three feature cards and a logo strip.
It also rejects decoration standing in for proof; the device always runs the real library.

**Key Characteristics:**

- One colour per project, carried by the faceplate, never sprinkled.
- The demo is live; parts are numbered and lit together with their legend entry.
- Labels speak in uppercase monospace with wide tracking; names speak in heavy display type.
- Bands open with a heavy rule and a side head; spec rows end in a dotted leader.
- An inverted colophon closes every page.

## Colors

A neutral manual sheet from the ui theme, and one saturated faceplate colour per project.

### Primary

- **Project Faceplate** (`--nd-accent`, per project: Cobalt `#2f4bd8` ui, Signal Yellow `#f5c518` icons, Safety
  Orange `#ff6a1a` cli, Violet `#7b3fe4` mcp, Mint `#3ddc97` config, Teal `#0f8b8d` docs, Rose `#ff4f8b` storybook,
  Vermilion `#e5402a` website): the device body, the primary action, the 3 px header rule, the brand badge, lit
  markers, the selection and the active sidebar mark. Set from `docs.config.ts` `accent`, defaulting to the project's
  colour.
- **Faceplate Ink** (`--nd-accent-ink`, `#ffffff` or `#0b0c0e`): text on the faceplate, whichever contrasts more;
  every project colour clears 4.5:1 with its ink.

### Neutral

- **Manual Sheet** (`#e9ebea` light, `#1b1d1f` dark): the page and the device's screen.
- **Plate** (`#f7f8f7` / `#25282b`): the docs reading sheet, code blocks, rack modules.
- **Ink** (`#15181b` / `#e6e8e7`): text, band rules, markers at rest, the readout's ground, the colophon.
- **Rule** (ink at 14%) and **Strong Rule** (ink at 55%): hairlines, title block, leaders, crop marks.
- **Registration Grid** (ink at 5%): the 32 px grid behind the hero only.
- **Theme Primary** (`#0e5a85` / `#8ccfe8`): links and the ui components' own primary, untouched by the faceplate.

### Named Rules

**The Faceplate Rule.** The project's colour fills surfaces that own a region (device, primary key, rack plate) or
marks smaller than text (badge, rule, active square). It is never a text colour on the sheet.

**The Measured Ink Rule.** Text on a faceplate uses the ink `readableOn` picks; a new project colour must keep 4.5:1
with its ink.

## Typography

**Display Font:** Recursive Variable (with ui-sans-serif, system-ui)
**Body Font:** Recursive Variable
**Label/Mono Font:** Recursive Variable on its `MONO` axis (with ui-monospace)

**Character:** One family in three voices: a heavy, tight display for names, an even text face for reading, and the
same letters set monospace for everything that labels, counts or reports.

### Hierarchy

- **Display** (900, `clamp(3.25rem, 9vw, 6rem)`, 0.92, -0.04em): the project name in the hero, once per site.
- **Headline** (880, `clamp(2.25rem, 4.4vw, 3.25rem)`, -0.035em): a doc page's title. Band side heads use 850 at
  1.5rem.
- **Title** (720, 1.125rem, -0.015em): parts, chapters, previous and next.
- **Body** (400, 1rem, 1.7): reading text, measure 68ch.
- **Figure** (800, `clamp(1.125rem, 2.2vw, 1.625rem)`): a value on the spec sheet.
- **Label** (600, 0.75rem, 0.08em, uppercase, `MONO` 1): device bar, readouts, breadcrumbs, TOC title.
- **Micro** (700, 0.6875rem, `MONO` 1): marker numbers and title-block captions; nothing smaller.

### Named Rules

**The Three Voices Rule.** Names are heavy display, prose is text, anything that labels or measures is mono. Mono is
never used for prose.

## Layout

The hero is a full-bleed sheet: a 32 px registration grid, content held to 76rem by a computed edge, copy and device
in a 5:6 grid from 64rem, a title block anchored to the bottom right. Below it, bands repeat one structure: a 2 px ink
rule, a 13rem side head, the content; they stack under 56rem. Doc pages keep the sidebar (15.5rem), a 68ch column and
a sticky TOC from 75rem. No page scrolls sideways at 360 px; long titles shorten in the phone header.

## Elevation & Depth

Flat sheets with one lifted object. Only the device and hovered rack modules cast a shadow; everything else is
separated by rules.

### Shadow Vocabulary

- **Device lift** (`inset 0 1px 0 ink 18%, 0 2px 4px shadow 14%, 0 32px 64px -28px shadow 42%`): the device.
- **Screen well** (`inset 0 0 0 1px ink 14%, inset 0 2px 6px shadow 12%`): the screen sunk into the faceplate.
- **Key** (`inset 0 -2px 0 shadow 22%, 0 1px 2px shadow 24%`): the primary action.
- **Module hover** (`0 12px 28px -18px shadow 50%`): a rack module under the pointer.

## Shapes

Hardware radii grow with the object: 2 px ticks (brand square, LED, search highlight), 6 px controls, 9 px sheets, 14 px screens and modules, 22 px device. Markers
are discs whatever the theme inside the demo says. Crop marks and title-block cells are square.

## Components

### Device

The hero's signature: a faceplate in the project's colour, a label bar (LED, "Live", model and revision) and a sunken
screen that runs `home.demo`. It powers on once (a clip-path line opening with a blur, 900 ms, skipped under reduced
motion). Its accessible name is "Live demo: <title> <version>".

### Parts and markers

`data-nd-part="n"` on a demo element draws disc n at its corner; `home.features[n-1]` is its legend entry. Pointing
at or focusing either lights both: accent fill, ink ring, a ring around the part.

### Readout

`.nd-readout`: an ink panel of label and value rows in mono, for the state a demo reports.

### Buttons

- **Primary (hero key):** faceplate colour and ink, 6 px radius, 650 weight, the key shadow.
- **Secondary:** ui outline, neutral tone.

### Rack module

A project row with a faceplate plate (its id in mono), name, description, version, status and repository link; the
whole row opens the project.

### Navigation

Sticky header with the 3 px faceplate rule, brand badge, project switcher and search. Sidebar: the active page gets an
accent-tinted ground and a small faceplate square. Breadcrumbs sit above the title in mono labels.

## Do's and Don'ts

### Do:

- **Do** run the real library in the device and number the parts the legend describes.
- **Do** keep figures on the spec sheet real and countable from the repository.
- **Do** label replayed or example output as such inside the demo.
- **Do** keep every page axe-clean in light, dark and at 360 px.

### Don't:

- **Don't** use the project colour as text on the sheet.
- **Don't** put a kicker or eyebrow above a heading; the title block and the device bar carry metadata.
- **Don't** replace the demo with a screenshot or the parts legend with feature cards.
- **Don't** let a demo widen the page on a phone.
