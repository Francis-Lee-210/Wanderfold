# Android local emulator operation

This procedure uses a project-specific AOSP virtual device and the existing local
API. It never installs on a physical device or exposes the API publicly.

The app now defaults to the public Wanderfold API. For this isolated local
procedure, build from `apps/mobile` with
`flutter build apk --debug --dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000`
before installing the debug APK below. An ADB reverse mapping alone does not
change an APK's compiled endpoint. For ordinary public testing, follow the
[deployed mobile guide](DEPLOYED_MOBILE_TESTING.md).

## Installed environment

Verified on this Mac on 2026-09-08: Android SDK at
`/Users/LITC/Library/Android/sdk`, Android Studio JDK 21, command-line tools 22.0,
emulator 36.6.11.0, `system-images;android-36;default;arm64-v8a` revision 2.
The image uses already accepted SDK licensing; no Google APIs/Play image or new
license acceptance was needed.

The `cmdline-tools/latest` directory was a symlink into Homebrew. This installed
`avdmanager` resolves its canonical tools directory and walks up two parents to
find the SDK; `ANDROID_HOME` alone did not change that calculation. Consequently
`list target` was empty and creation could not find the installed image. Copying
the existing tools into the real `cmdline-tools/22.0` SDK directory fixed target
discovery without changing the original symlink or package version. Use that real
directory on this Mac. On another machine, select its actual installed tools.

The emulator's `-version` command reported a Qt NEON error in the restricted
execution sandbox, but the identical installed ARM64 binary returned its version
successfully in the authorized host environment. Run the virtual device in an
environment with macOS virtualization and graphics access; do not alter CPU
feature flags to conceal this error.

## Create and launch

Set `ANDROID_HOME` and `JAVA_HOME` to your installed SDK and JDK. On this Mac:

```bash
export ANDROID_HOME='/Users/LITC/Library/Android/sdk'
export JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'
"$ANDROID_HOME/cmdline-tools/22.0/bin/avdmanager" list target
"$ANDROID_HOME/cmdline-tools/22.0/bin/avdmanager" list avd
```

Only create the name if it is absent; do not use `--force` to overwrite an AVD:

```bash
"$ANDROID_HOME/cmdline-tools/22.0/bin/avdmanager" create avd \
  --name Swaybound_API_36 \
  --package 'system-images;android-36;default;arm64-v8a' --device pixel_7a
```

The project device has a 4 GB data partition, 2 GB RAM and a hardware keyboard.
Its new `config.ini` was adjusted before its first boot: `disk.dataPartition.size=4G`
and `hw.keyboard=yes`. This file is local machine state, not repository source.
Creation emitted a missing image-specific `devices.xml` warning, but the bundled
Pixel 7a definition was used and the resulting AVD booted successfully.

```bash
"$ANDROID_HOME/emulator/emulator" -avd Swaybound_API_36 \
  -no-snapshot -no-audio -camera-back emulated -camera-front none
```

This launch uses a simulated camera and no host audio. It does not prove physical
camera, microphone or sensor behavior. For the IDE embedded window, launch the
device from Android Studio's Running Devices/Device Manager instead of launching
a second copy. Android Studio's generated `gradle-daemon-jvm.properties` is not
part of this project's established JDK configuration; preserve/review any new
IDE-generated changes before treating them as project requirements.

## Verify target, install and connect

Use the serial actually reported by `adb devices -l`; never use an unqualified
install command when physical phones may be connected. The observed serial here
was `emulator-5554`. Check all three before installing:

```bash
"$ANDROID_HOME/platform-tools/adb" devices -l
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 emu avd name
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 shell getprop ro.kernel.qemu
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 shell getprop sys.boot_completed
```

Expected: `Swaybound_API_36`, `1`, `1`. From the repository root after building:

```bash
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 install -r \
  apps/mobile/build/app/outputs/flutter-apk/app-debug.apk
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 reverse tcp:3000 tcp:3000
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 shell am start -W \
  -n nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity
```

The explicit reverse mapping lets the app's existing restricted
`http://127.0.0.1:3000` transport reach this Mac's loopback API. It is neither an
external tunnel nor a change to link-based host validation. Reestablish it after
restarting the device. A mapping alone is not evidence of successful download or
report delivery; verify those in the app and Web result panel separately.

```bash
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 reverse --list
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 reverse --remove tcp:3000
"$ANDROID_HOME/platform-tools/adb" -s emulator-5554 emu kill
```

The last command stops only the selected emulator. It does not erase its data.

Official command references: [AVD management](https://developer.android.com/tools/avdmanager),
[emulator startup and installation](https://developer.android.com/studio/run/emulator-commandline).
These references now also describe the newer Android CLI; this procedure records
the installed tools actually exercised, without silently upgrading them.
