# Changelog
# v0.1.0 (2026-12-14): first version. App ID and name, native libs stay in the APK,
#                      browser cache cap, optional diagnostic (debuggable) build.
"""Apply WebLibre Lite changes to a WebLibre v0.50.0-alpha-7 checkout.

Usage: python3 patch.py <checkout> [--extract-libs] [--diagnostic]
Every anchor must match the expected number of times, otherwise nothing is written.
"""
import argparse
import json
import pathlib
import re
import sys

GRADLE = "apps/weblibre/android/app/build.gradle"
PREFS = "apps/weblibre/assets/preferences/settings.json"

CACHE_GROUP = {
    "description": "WebLibre Lite cache limits",
    "preferences": {
        "browser.cache.disk.smart_size.enabled": {
            "value": False, "title": "Use a fixed disk cache size"},
        "browser.cache.disk.capacity": {
            "value": 40960, "title": "Disk cache limit in KiB (40 MiB)"},
        "browser.cache.disk.max_entry_size": {
            "value": 5120, "title": "Largest cached file in KiB (5 MiB)"},
        "media.cache_size": {
            "value": 32768, "title": "Media cache limit in KiB (32 MiB)"},
    },
}


def replace(text, old, new, count=1):
    found = text.count(old)
    if found != count:
        sys.exit(f"patch failed: expected {count} of {old!r}, found {found}")
    return text.replace(old, new)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=pathlib.Path)
    parser.add_argument("--extract-libs", action="store_true",
                        help="keep upstream native library extraction")
    parser.add_argument("--diagnostic", action="store_true",
                        help="debuggable APK, so adb run-as can measure app data")
    args = parser.parse_args()

    gradle_path = args.checkout / GRADLE
    prefs_path = args.checkout / PREFS
    gradle = gradle_path.read_text()
    prefs = prefs_path.read_text()

    gradle = replace(gradle, 'applicationId = "eu.weblibre.gecko"',
                     'applicationId = "eu.esha.weblibrelite"')
    gradle = replace(gradle,
                     'manifestPlaceholders = [appName: "WebLibre", enableImpeller: "false"]',
                     'manifestPlaceholders = [appName: "WebLibre Lite", enableImpeller: "false"]')

    if not args.extract_libs:
        gradle, n = re.subn(r"(useLegacyPackaging(?: = | ))true", r"\1false", gradle)
        if n != 2:
            sys.exit(f"patch failed: expected 2 useLegacyPackaging lines, found {n}")

    if args.diagnostic:
        gradle = replace(gradle, "signingConfig = signingConfigs.release\n",
                         "signingConfig = signingConfigs.release\n            debuggable true\n")

    group = json.dumps({"WebLibre Lite Storage": CACHE_GROUP}, indent=4)[1:-1].strip("\n")
    prefs = replace(prefs, '"system": {\n', '"system": {\n' + group + ",\n")
    json.loads(prefs)

    gradle_path.write_text(gradle)
    prefs_path.write_text(prefs)
    print("patched:", GRADLE, PREFS)


if __name__ == "__main__":
    main()
