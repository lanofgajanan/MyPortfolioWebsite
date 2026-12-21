"""Compare a reviewed subset of Metro Chrome captures with a new SHOT_DIR."""
import argparse
from pathlib import Path
from PIL import Image, ImageChops


def compare(reference, actual, tolerance):
    with Image.open(reference) as before, Image.open(actual) as after:
        if before.size != after.size:
            raise ValueError(f"expected {before.size}, got {after.size}")
        delta = ImageChops.difference(before.convert("RGB"), after.convert("RGB"))
        red, green, blue = delta.split()
        pixels = ImageChops.lighter(red, ImageChops.lighter(green, blue)).histogram()
        return sum(pixels[tolerance + 1:]) / sum(pixels)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("actual", type=Path)
    parser.add_argument("--channel", type=int, default=32, help="Allowed change per RGB channel")
    parser.add_argument("--fraction", type=float, default=0.03, help="Allowed changed pixel fraction")
    args = parser.parse_args()
    if not 0 <= args.channel <= 255 or not 0 <= args.fraction <= 1:
        parser.error("Use a channel threshold of 0–255 and a fraction of 0–1")
    refs = sorted(args.reference.glob("portfolio-*.png"))
    if not refs or args.actual.resolve() == args.reference.resolve():
        parser.error("Use distinct directories and at least one portfolio-*.png reference")
    failures = 0
    for ref in refs:
        try:
            changed = compare(ref, args.actual / ref.name, args.channel)
            print(f"{ref.name}  {changed:.2%}")
            failures += changed > args.fraction
        except (OSError, ValueError) as error:
            print(f"{ref.name}  {error}")
            failures += 1
    if failures:
        raise SystemExit(f"{failures} views need review")


if __name__ == "__main__":
    main()
