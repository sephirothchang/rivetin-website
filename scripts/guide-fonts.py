"""Optional local guide font check. Run after npm run build with Python 3.11,
fonttools 4.61.1 and brotli 1.2.0. Pass --write to refresh only the small face.

The full WOFF2 was converted without subsetting from Google Fonts' Noto Sans SC
(variable font, source SHA-256 a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da).
The existing Noto Sans SC OFL file covers both local faces.
"""
import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "src/fonts"
ASSETS = ROOT / "dist/assets"


def characters(font):
    return set(map(chr, font.getBestCmap()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    # 1988 Modern Chinese common character list, first tier, in code point order.
    # https://ies.chd.edu.cn/2020/1214/c8224a173945/page.htm
    common = set((ROOT / "scripts/guide-common-han.txt").read_text(encoding="utf-8").strip())
    if len(common) != 2500 or not all("\u4e00" <= c <= "\u9fff" for c in common):
        raise ValueError("Expected 2,500 distinct common Han characters")
    text = "".join((ASSETS / name).read_text(encoding="utf-8")
                   for name in ("developer-guide.json", "developers.js"))
    latin = characters(TTFont(FONTS / "dm-sans-400.woff2")) & characters(TTFont(FONTS / "dm-mono-400.woff2"))
    base = characters(TTFont(FONTS / "noto-sans-sc-subset.woff2"))
    needed = (common | set(text)) - latin - base - set("\n\r\t")
    full = TTFont(FONTS / "noto-sans-sc-variable.woff2", recalcTimestamp=False)
    if missing := needed - characters(full):
        raise ValueError(f"Missing characters in full guide font: {sorted(missing)}")
    path = FONTS / "noto-sans-sc-guide.woff2"
    if args.write:
        options = subset.Options()
        options.recalc_timestamp = False
        builder = subset.Subsetter(options=options)
        builder.populate(text="".join(sorted(needed)))
        builder.subset(full)
        full.save(path)
    extra = TTFont(path)
    if missing := needed - characters(extra):
        raise ValueError(f"Characters requiring the full face: {sorted(missing)}. Refresh with --write.")
    han = sum("\u4e00" <= c <= "\u9fff" for c in base | characters(extra))
    print(f"{han} Han characters including all {len(common)} common characters. Guide font {path.stat().st_size} bytes.")


if __name__ == "__main__":
    main()
