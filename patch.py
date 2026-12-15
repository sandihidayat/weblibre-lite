# Changelog
# v0.1.0 (2026-12-14): first version. App ID and name, native libs stay in the APK,
#                      browser cache cap, optional diagnostic (debuggable) build.
# v0.2.0 (2026-12-15): defaults: Google search, 30-day history, isolated containers,
#                      no uBlock install. "Just browsing" keeps containers and
#                      proxies. Manual proxy entry no longer needs expert mode.
# v0.3.0 (2026-12-15): smaller proxy runtime: no NaiveProxy, QUIC, WireGuard,
#                      gVisor or Clash API.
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


LIB = "apps/weblibre/lib/"
SETTINGS = LIB + "features/user/data/models/general_settings.dart"
REGISTRY = LIB + "domain/feature_policy/feature_policy_registry.dart"
CONTAINER = LIB + "features/geckoview/features/tabs/presentation/screens/container_edit.dart"


def block(text, start, end, old, new):
    """Replace old with new, once, inside the section from start to end."""
    a = text.find(start)
    b = text.find(end, a + len(start))
    if a < 0 or b < 0:
        sys.exit(f"patch failed: section {start!r} not found")
    return text[:a] + replace(text[a:b], old, new) + text[b:]


GO_BUILD = "native/go_mobile_runtime/scripts/build-android.sh"


def app_defaults(root):
    """Return {path: new text} for the Dart changes."""
    settings = (root / SETTINGS).read_text()
    registry = (root / REGISTRY).read_text()
    container = (root / CONTAINER).read_text()

    settings = replace(settings, "trigger: 'wikipedia',", "trigger: 'g',")
    settings = replace(
        settings, "historyAutoCleanInterval ?? const Duration(days: 90)",
        "historyAutoCleanInterval ?? const Duration(days: 30)")

    # "Just browsing" preset: show containers and connections.
    for start, end in (("  switchContainers(", "  /// Visibility switch: Isolated-tab"),
                       ("  switchConnections(", "  /// Visibility switch: Multiple")):
        registry = block(registry, start, end,
                         "average: PolicyToken.disabled", "average: PolicyToken.enabled")
    registry = block(registry, "  containerCore(", "  /// Cookie-isolated container",
                     "average: PolicyToken.uiHidden", "average: PolicyToken.uiShown")
    registry = block(registry, "  connectionsManualProxyConfig(", "  /// Manual Tor",
                     "      VisibilitySwitch.expertDetails,\n", "")
    registry = block(registry, "  extensionsUblockStarter(", "  /// uBlock Origin optimized",
                     "PolicyToken.recommendInstall", "PolicyToken.unchangedAppDefault")

    # New containers start with cookie isolation on.
    container = replace(
        container,
        """    final contextualIdentity = useState(
      initialContainer.metadata.contextualIdentity,
    );""",
        """    final contextualIdentity = useState(
      initialContainer.metadata.contextualIdentity ??
          (_mode == _DialogMode.create ? uuid.v4() : null),
    );""")

    go_build = replace(
        (root / GO_BUILD).read_text(),
        'DEFAULT_TAGS="with_conntrack,with_gvisor,with_quic,with_wireguard,with_utls,'
        'with_naive_outbound,with_clash_api,badlinkname,tfogo_checklinkname0,netcgo"',
        'DEFAULT_TAGS="with_conntrack,with_utls,badlinkname,tfogo_checklinkname0,netcgo"')

    return {SETTINGS: settings, REGISTRY: registry, CONTAINER: container,
            GO_BUILD: go_build}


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
    dart = app_defaults(args.checkout)

    gradle_path.write_text(gradle)
    prefs_path.write_text(prefs)
    for path, text in dart.items():
        (args.checkout / path).write_text(text)
    print("patched:", GRADLE, PREFS, *dart, sep="\n  ")


if __name__ == "__main__":
    main()
