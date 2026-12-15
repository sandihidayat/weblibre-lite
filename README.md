<!--
Changelog
v0.1.0 (2026-12-14): first version. Build setup, size changes, measurement steps.
v0.2.0 (2026-12-15): simpler defaults for new installs.
v0.3.0 (2026-12-15): smaller proxy runtime.
v0.3.1 (2026-12-15): changes are now committed in `source/`; patch.py removed; workflow builds this repository.
-->
# WebLibre Lite v0.3.1

Modified copy of WebLibre v0.50.0-alpha-7 (AGPL-3.0, upstream commit 4305faa7c36b684b5e0cc0ee49412a542ca233b0) in `source/`.
The workflow builds `source/` as it is in this repository. It downloads no upstream code.

## Changes by version
| Version | Change |
|---|---|
| v0.1.0 | App ID `eu.esha.weblibrelite`, name WebLibre Lite; native libraries stay inside the APK; HTTP disk cache 40 MiB and media cache 32 MiB (shared, not per container) |
| v0.2.0 | Google search default; 30-day history; new containers start with cookie isolation on; "Just browsing" shows containers and proxy controls and installs no uBlock; manual proxy entry without expert mode |
| v0.3.0 | Proxy runtime built without NaiveProxy, QUIC, WireGuard, gVisor and Clash API |
| v0.3.1 | Edits live in `source/`; workflow builds them directly |

Every modified source file starts with a `WebLibre Lite changelog` comment, except `settings.json` (JSON has no comments).
To see all changes against upstream, compare `source/` with the upstream tag.

## Modified files (all under `source/`)
| File | Version |
|---|---|
| `apps/weblibre/android/app/build.gradle` | v0.1.0 |
| `apps/weblibre/assets/preferences/settings.json` | v0.1.0 |
| `apps/weblibre/lib/features/user/data/models/general_settings.dart` | v0.2.0 |
| `apps/weblibre/lib/domain/feature_policy/feature_policy_registry.dart` | v0.2.0 |
| `apps/weblibre/lib/features/geckoview/features/tabs/presentation/screens/container_edit.dart` | v0.2.0 |
| `native/go_mobile_runtime/scripts/build-android.sh` | v0.3.0 |

## Build
Repository secrets `KEY_JKS`, `KEY_PASSWORD` and `KEY_ALIAS` must exist (same signing key every time, or updates will not install over the old app).
Actions > Build WebLibre Lite > Run workflow, then download the `weblibre-lite-arm64` artifact.

## Not done yet
Removing extensions, bookmarks, Tor, extra search engines and profiles; per-container identity.
The earlier `extract_libs` and `diagnostic` build options are gone with the patch step. A native-library crash on start would need a code change in `build.gradle` instead.

On first start choose **Just browsing**.
