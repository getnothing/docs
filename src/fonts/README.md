# Fonts of the Open Graph images

Static instances of Recursive (SIL Open Font License 1.1, `OFL.txt`), cut from the variable font that
`@fontsource-variable/recursive` ships and subset to Latin-1 and common punctuation. They are read at build time only,
to draw each page's link preview; readers never download them.

| File                     | Axes                               | Use                    |
| ------------------------ | ---------------------------------- | ---------------------- |
| `recursive-sans-400.ttf` | MONO 0, CASL 0, wght 400, CRSV 0.5 | Description text       |
| `recursive-sans-900.ttf` | MONO 0, CASL 0, wght 900, CRSV 0.5 | Page and project names |
| `recursive-mono-700.ttf` | MONO 1, CASL 0, wght 700, CRSV 0.5 | Labels and title block |

Regenerate with fontTools (`pip install fonttools brotli`):
`fontTools.varLib.instancer.instantiateVariableFont(font, {"MONO": 0, "CASL": 0, "wght": 900, "slnt": 0, "CRSV": 0.5})`,
then `fontTools.subset` with U+0020–007E, U+00A0–00FF, U+2013, U+2014, U+2018, U+2019, U+201C, U+201D, U+2022,
U+2026, U+2190, U+2192.
