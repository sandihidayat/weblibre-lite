<!--
Changelog
v0.1.0 (2026-12-14): first version. Build setup, size changes, measurement steps.
v0.2.0 (2026-12-15): simpler defaults for new installs.
v0.3.0 (2026-12-15): smaller proxy runtime.
-->
# WebLibre Lite v0.3.0

Patch set and cloud build for WebLibre v0.50.0-alpha-7 (AGPL-3.0). Not yet built or tested on a phone.

## Changes
| Change | Effect |
|---|---|
| App ID `eu.esha.weblibrelite`, name WebLibre Lite | Installs beside upstream |
| `fdroidStable` flavor | No self-updater |
| arm64-v8a only | Smaller, faster build |
| Native libraries stay inside the APK | Larger APK file, smaller installed size expected |
| HTTP disk cache 40 MiB, media cache 32 MiB | Limits cache growth (one shared limit, not per container) |

Defaults for new installs (v0.2.0):
- Google search, 30-day history, new containers start with cookie isolation on.
- "Just browsing" shows containers and proxy controls, keeps the other optional features hidden, and installs no uBlock.
- Manual proxy entry does not need expert mode.

On first start choose **Just browsing**.

v0.3.0 builds the proxy runtime without NaiveProxy, QUIC (Hysteria, TUIC, DNS over QUIC or HTTP/3), WireGuard, gVisor and Clash API. Profiles of those types can still be created but will not connect. SOCKS5 and HTTP should be unaffected (not yet tested).

Not included yet: removing the code and remaining menu entries for extensions, bookmarks, Tor, extra search engines and profiles; per-container identity.

## Build
1. Create a GitHub repository and upload `patch.py` and `.github/workflows/build.yml`, keeping the paths.
2. Create a signing key once. Keep the file and password: updates need the same key.
   ```
   keytool -genkeypair -keystore esha.jks -storetype JKS -alias esha -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 esha.jks
   ```
3. Repository Settings > Secrets and variables > Actions: add `KEY_JKS` (the base64 output), `KEY_PASSWORD`, `KEY_ALIAS` (`esha`).
4. Actions > Build WebLibre Lite > Run workflow. Download the `weblibre-lite-arm64` artifact.

If the app crashes on start, rebuild with `extract_libs` checked.

## Find what fills Data
Build with `diagnostic` checked, install, use it until it grows, then with USB debugging on:
```
adb shell "run-as eu.esha.weblibrelite du -k . | sort -rn | head -40"
```
A diagnostic build lets anyone with adb access read your logins. Install a normal build over it afterwards (same key, data kept).
