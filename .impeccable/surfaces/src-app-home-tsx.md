---
version: 1
slug: 'src-app-home-tsx'
primary_target: 'src/app/Home.tsx'
related_targets: ['src/app/DocPage.tsx', 'src/app/App.tsx', 'src/styles/docs.css']
---

# Surface: getnothing sites (project homes, org landing, doc pages)

Scope: the shell of @getnothing/docs: every project's home (Persuade), the org landing (Persuade), and doc pages (Read).
Audience: developers deciding whether to try a getnothing library, then reading its docs; maintainers configuring sites.
Action: try the library (install, open the docs); on doc pages, find and read an answer.
Proof: the library itself running in the hero; real counts only (12 components, 4 themes, 1,512 icons x 6 styles, 11 tools).
Constraints: built from @getnothing/ui and @getnothing/icons; WCAG 2.1 AA, axe clean light and dark; readable without JS;
per-project look through docs.config.ts (accent, ui theme, hero demo, home sections, own CSS) inside one shared identity.
Maintainer: not sober/flat; doc pages must stay easy to read.

## Direction contract

SEED: 9725ca1f (assigned, kind assigned)

THESIS: Each getnothing library is an instrument shown in its field manual. The home's hero IS the working device,
its controls numbered and named in a parts legend the reader can operate; doc pages are the manual's chapters. It
refuses the category default: centred hero, framed screenshot, three feature cards, logo strip.

OWN-WORLD: A manual sheet on a graphite or bone panel with a visible registration grid and corner crop marks. The
project accent is the faceplate: it owns the device body and one full-bleed band, never sprinkled. Recursive set
heavy and tight for names; the same family on its MONO axis for every label, part number and readout, uppercase,
tracked. Numbered marker discs, hairline leader rules, spec tables with mono values, section marks (§ 02).

STORY: 01 the device running: name, one claim, install key, two actions. 02 parts legend: what each part does,
numbered. 03 spec sheet of real numbers. 04 wiring: code beside the render it produces, kept in sync. 05 the manual
index into the docs. Back cover colophon: version, revision, repository.

FIRST VIEWPORT: Left column: mono kicker "FIELD MANUAL · <PROJECT> · REV <version>", the name at monumental scale,
the claim, the install key with copy, primary and secondary action. Right: the device in the accent faceplate with
its live demo, a control strip whose controls carry numbered markers, and a readout display showing state and
value. On phones the device follows the title, full width.

SIGNATURE: Operating a control updates the live demo and the readout; hovering or focusing a legend entry lights the
marker and the control it names, and the reverse.

RISK: The device grammar must stay generic industrial-manual (markers, legends, readouts), never a pastiche of a synth
brand's palette or type; doc pages keep a calm 68ch column so the frame never competes with reading.

Raises kept from challengers: code and render stay in sync (jacquard, declined); every item carries its provenance
tag, version and file (moon-shadow bazaar, declined); colour rationed by role (Bauhaus, competitive); one claim per
band at monumental scale (linocut, declined); readouts show state as well as value (night six-pack, competitive);
one-bit desktop (competitive) lent nothing beyond whole-pixel crispness of hairlines.
