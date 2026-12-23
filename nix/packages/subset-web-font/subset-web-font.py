"""Cuts a font down to what a web page needs and writes it as WOFF2.

Usage: subset-web-font SOURCE OUTPUT --subset NAME [--pin AXIS=VALUE]... [--feature TAG]...

Keeps:
- the characters of one of the SUBSETS below; the @font-face rule for OUTPUT must declare the
  same unicode-range, so the browser fetches the file only for text it can set,
- every variable axis but the pinned ones (--pin wdth=100 fixes the width at 100),
- the subsetter's default OpenType features (kerning, marks, ligatures, localized forms,
  fractions, ...) and the extra ones given (--feature tnum),
- TrueType instructions, as Windows sets TrueType outlines by them; PostScript (CFF/CFF2)
  hints go, renderers do without.
"""

import argparse
import io

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# Google Fonts' subsets: Latin is all that German text needs, Latin Extended holds the rest of
# the Latin script (and Vietnamese, symbols)
SUBSETS = {
    "latin": "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    "latin-ext": "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02D9, U+02DB, U+02DD-0303, U+0305-0307, U+0309-0328, U+032A-036F, U+1E00-1EFF, U+20A0-20AB, U+20AD-20CF, U+2100-2121, U+2123-2190, U+2192, U+2194-2211, U+2213-2214, U+2216-22FF, U+25CA, U+FB00-FB06",
}


def codepoints(unicode_range):
    found = set()
    for part in unicode_range.split(","):
        first, _, last = part.strip().removeprefix("U+").partition("-")
        found.update(range(int(first, 16), int(last or first, 16) + 1))
    return found


def pin(argument):
    axis, _, value = argument.partition("=")
    return axis, float(value)


def main():
    parser = argparse.ArgumentParser(prog="subset-web-font")
    parser.add_argument("source")
    parser.add_argument("output")
    parser.add_argument("--subset", required=True, choices=SUBSETS)
    parser.add_argument("--pin", type=pin, action="append", default=[])
    parser.add_argument("--feature", action="append", default=[])
    args = parser.parse_args()

    font = TTFont(args.source)
    if args.pin:
        # written out and read back in: the subsetter can't take the instancer's tables directly
        instance = io.BytesIO()
        instancer.instantiateVariableFont(font, dict(args.pin)).save(instance)
        font = TTFont(instance)

    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = [*options.layout_features, *args.feature]
    options.hinting = "glyf" in font
    options.desubroutinize = True  # compresses better
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codepoints(SUBSETS[args.subset]))
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(args.output)


main()
