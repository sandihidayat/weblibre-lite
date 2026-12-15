# Go Mobile Runtime

This directory builds the single Android `gomobile` AAR used by WebLibre.

`gomobile` does not support multiple Go mobile AARs in one Android app because
the generated Go runtime/JNI symbols collide. WebLibre therefore binds sing-box
`libbox` in one `gomobile bind` invocation. (WebLibre Lite v0.4.0: IPtProxy and dnstt removed.)

Pinned inputs are defined in `pins.env`:

- sing-box `v1.14.4`
- `github.com/sagernet/gomobile@v0.1.13`

The runtime module requires Go 1.26.10 or newer (left over from IPtProxy's minimum); CI builds
with Go 1.27.4.

The build allows only Cronet's exact `-l:libcronet.a` cgo linker flag, which
Go 1.27.4's tightened default allowlist otherwise rejects.

Build locally from the repository root:

```sh
melos run build-go-runtime --no-select
```

The default source locations are sibling checkouts of this repository:

- `../sing-box`

Override them when needed:

```sh
native/go_mobile_runtime/scripts/build-android.sh \
  --sing-box-source /path/to/sing-box
```

The output AAR is written to `native/go_mobile_runtime/build/weblibre-go.aar`.

The build stamps `SING_BOX_TAG` into sing-box's `constant.Version` (as sing-box's
own Makefile does), which the About dialog shows. An AAR built before that stamp
reports `unknown`, and the dialog shows "N/A" for sing-box until it is rebuilt.

GitHub release builds clone the pinned sources from `pins.env` and run the same
Melos command before building the Flutter APK/AAB artifacts. The app Gradle
build and CI native runtime build both read `weblibre.ndkVersion` from
`apps/weblibre/android/gradle.properties`; it is currently Android NDK r29
(`29.0.14206865`), as required by the Mozilla 152 toolchain. The same NDK is
used for the source-built `cronet-go` library and the combined gomobile AAR.
