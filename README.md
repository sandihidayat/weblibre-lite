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
| v0.5.2 | Tor hidden everywhere (never reported as in use, no Tor connection option, no Tor toggle in search). Removed private tabs (menus, context menu, launcher shortcut, keyboard shortcut), container freeze and sleep, quick actions and history highlights modules, and menu rows for feeds, small web, reader mode, translate, QR, send to device, split view, gestures, profile switch. |
| v0.5.1 | Settings list cut to General, Browsing, Container identity, Web content, Search, Privacy and security, Proxy, Advanced (removed Feature control, Home and new tab, Gestures, Keyboard shortcuts, Toolbar layout, Notifications, Account, Sync, Tor subscreen). New Settings entry "Container identity" lists containers and opens the identity screen. |
| v0.5.0 | Per-container identity (first cut, untested): built-in extension `identity@esha.eu` (timezone, language, geolocation, WebRTC mode, canvas and audio noise seed, optional user agent) registered as one content script per container, plus Accept-Language and User-Agent header rewrite. Kotlin `IdentityFeature` stores identities and talks to Dart over the `eu.esha/identity` MethodChannel. Dart screen opened from the container edit screen ("Identity"). Copy identity exists in the channel but has no button yet. No leak test button yet. |
| v0.4.0 stage 4b | Quote, recent articles, article results and popular sites removed from the home, new-tab and search layouts (search_modules_view.dart, preset_bindings.dart). Share and copy link kept on purpose: they share a feature id with export. Onboarding is not replaced; pick "Just browsing". |
| v0.4.0 stage 4a | 64 features are hidden centrally in `GeneralSettings.isFeatureShown` through `liteHiddenFeatures`: bookmarks, bangs, WebLibre Search, extensions, uBlock, AI, RSS, Small Web, supporter, sync, send to device, web apps, reader mode, translation, QR, web push, unshortener, intent gatekeeper, remembered link rules, split view, tree tabs, sleep, freeze, strict and wildcard containers, tab groups and stacking modes, toolbar and menu customization, side panel, gestures, shortcut customization, isolated-tab options, screenshot protection, Tor, verbose logs, self-update. Code is not deleted. |
| v0.4.0 stage 3 | One profile only, for every preset: the switcher is never offered, the profile list has no add-profile button and no startup prompt tile. The profile menu entry still opens this profile's lock, password and backup. Profile code is not deleted. |
| v0.4.0 stage 2 | Bookmarks, extensions, extra search engines hidden (entry points removed, code stays): menu rows and extensions section, toolbar buttons, settings sections, search results module, engine chips, frequent bangs, bang and custom engine settings. |
| v0.4.0 stage 1 | Tor and IPtProxy removed: no `libtor`, no tor-android, no GeoIP files (about 25 MB uncompressed), no IPtProxy or dnstt in the Go runtime. The `flutter_tor` package stays as an empty stub so the Dart code still compiles; Tor and pluggable transports always fail to start. |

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
| `native/go_mobile_runtime/scripts/build-android.sh` | v0.4.0 |
| `native/go_mobile_runtime/pins.env` | v0.4.0 (IPtProxy and dnstt pins removed) |
| `native/go_mobile_runtime/README.md` | v0.4.0 |
| `packages/flutter_tor/android/src/main/kotlin/eu/weblibre/flutter_tor/FlutterTorPlugin.kt` | v0.4.0 (stub) |
| `packages/flutter_tor/android/build.gradle`, `AndroidManifest.xml`, `consumer-rules.pro` | v0.4.0 |
| `packages/flutter_tor/android/src/main/{assets,res}`, 8 Tor Kotlin files, 1 test | v0.4.0 (deleted) |
| `.github/workflows/build.yml` | v0.4.0 |
| `.../menu/domain/entities/menu_layout.dart`, `menu/presentation/widgets/browser_menu_sheet.dart`, `menu_layout_slivers.dart` | v0.4.0 stage 2 |
| `.../contextual_toolbar/domain/entities/toolbar_button_spec.dart`, `presentation/toolbar_button_registry.dart` | v0.4.0 stage 2 |
| `.../browser/presentation/widgets/tab_menu.dart`, `container_menu.dart` | v0.4.0 stage 2 |
| `.../search/domain/providers/search_modules_view.dart`, `onboarding/domain/services/preset_bindings.dart` | v0.4.0 stage 2 |
| `packages/flutter_mozilla_components/android/src/main/assets/extensions/identity/{manifest.json,background.js,inject.js}` | v0.5.0 (new) |
| `packages/flutter_mozilla_components/android/.../feature/IdentityFeature.kt` | v0.5.0 (new) |
| `.../flutter_mozilla_components/EngineProvider.kt`, `FlutterMozillaComponentsPlugin.kt` | v0.5.0 |
| `apps/weblibre/lib/features/container_identity/container_identity.dart` | v0.5.0 (new) |
| `.../tabs/presentation/screens/container_edit.dart` | v0.5.0 |
| `.../user/data/models/general_settings.dart` | v0.4.0 stage 4a |
| `.../user/domain/providers.dart`, `user/domain/presentation/screens/profile_list.dart` | v0.4.0 stage 3 |
| `.../settings/presentation/screens/settings.dart`, `browsing_settings.dart`, `search_settings.dart` | v0.4.0 stage 2 |

## Build
Repository secrets `KEY_JKS`, `KEY_PASSWORD` and `KEY_ALIAS` must exist (same signing key every time, or updates will not install over the old app).
Actions > Build WebLibre Lite > Run workflow, then download the `weblibre-lite-arm64` artifact.

## Not done yet
Per-container identity, home-screen shortcut per container site, cache-only clearing, per-container data size, fixed setup instead of onboarding; per-container identity. The Tor screens are not deleted from the Dart code yet, only the native side is gone.
The earlier `extract_libs` and `diagnostic` build options are gone with the patch step. A native-library crash on start would need a code change in `build.gradle` instead.

On first start choose **Just browsing**.
