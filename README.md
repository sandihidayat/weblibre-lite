# WebLibre Lite

A small patch and GitHub Actions build setup for **WebLibre v0.50.0-alpha-7**. The result is an ARM64 Android APK with a separate application ID, the `fdroidStable` flavor, and conservative browser/media cache limits.

This repository does **not** contain the upstream WebLibre source code. The workflow checks out the pinned upstream release during the build, applies `patch.py`, and builds the APK.

## What this changes

| Change | Effect |
|---|---|
| Application ID `eu.esha.weblibrelite` | Installs beside the upstream WebLibre app |
| App name `WebLibre Lite` | Uses a separate visible app name |
| `fdroidStable` flavor | Builds without the upstream self-updater |
| ARM64 only | Smaller build targeted at modern 64-bit Android devices |
| Native libraries remain inside the APK by default | May reduce installed extracted-library storage; use the fallback option if startup crashes |
| HTTP disk cache: 40 MiB | Limits browser disk-cache growth |
| Media cache: 32 MiB | Limits media-cache growth |

This is not yet a deeply stripped browser. Extensions, bookmarks, Tor, extra search engines, and other WebLibre UI/features remain present. Per-container identity is not included.

## Repository layout

The files must be uploaded with these paths:

```text
.github/workflows/build.yml
patch.py
README.md
```

GitHub only recognizes the workflow when it is under `.github/workflows/`.

## Build on GitHub Free

A public repository is recommended: standard GitHub-hosted runners are free for public repositories. A private GitHub Free repository has limited included compute usage and may stop running when that allowance is exhausted.

1. Create a new GitHub repository. A public repository is simplest for this build recipe.
2. Upload the files from this repository, preserving the paths above.
3. Create an Android signing key locally. Keep it safe; every future update must use the same key:

   ```bash
   keytool -genkeypair \
     -keystore esha.jks \
     -storetype JKS \
     -alias esha \
     -keyalg RSA \
     -keysize 4096 \
     -validity 10000
   ```

4. Encode the key as one line. On Linux or macOS:

   ```bash
   base64 -w0 esha.jks
   ```

   On macOS, if `-w0` is unavailable, use:

   ```bash
   base64 esha.jks | tr -d '\n'
   ```

5. In the repository, open **Settings → Secrets and variables → Actions** and create these repository secrets:

   - `KEY_JKS`: the complete base64 output
   - `KEY_PASSWORD`: the keystore password
   - `KEY_ALIAS`: `esha`

6. Open **Actions → Build WebLibre Lite → Run workflow**.
7. Leave `extract_libs` unchecked for the first attempt. If the resulting app crashes immediately, rerun with `extract_libs` checked.
8. Leave `diagnostic` unchecked for normal use. Download the `weblibre-lite-arm64` artifact from the completed run.

The APK is signed for installation and updates, but it is not published to Google Play by this workflow.

## Security warnings

Never commit `esha.jks`, its password, or any signing secret to the repository. Anyone who obtains the signing key can potentially publish updates that Android accepts as updates to your installed app.

The diagnostic option creates a debuggable build. A person with ADB access may be able to inspect application data, including login-related data. Use it only for troubleshooting, then install a normal build signed with the same key.

## Reproducibility

The workflow pins the upstream WebLibre ref and verifies the expected upstream commit before applying the patch. It also pins the major build-tool versions used by the workflow. The upstream source remains subject to its AGPL-3.0 license; consult the upstream project for complete source and license notices before redistribution.

## Measuring application data

For a diagnostic build, after installing the package and using it until storage grows, connect with USB debugging enabled and run:

```bash
adb shell "run-as eu.esha.weblibrelite du -k . | sort -rn | head -40"
```

Do not use a diagnostic build as the everyday installation.
