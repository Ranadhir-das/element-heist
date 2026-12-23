#!/usr/bin/env bash
set -euo pipefail

SDK_ROOT="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
BT="${BT:-$SDK_ROOT/build-tools/35.0.0}"
ANDROID_JAR="${ANDROID_JAR:-$SDK_ROOT/platforms/android-35/android.jar}"
: "${KS:?Set KS to a private test keystore path}" "${KSPASS:?Set KSPASS}"
OUT="${OUT:-ElementHeist.apk}"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/assets" "$work/classes"
cp ElementHeist.html "$work/assets/game.html"

"$BT/aapt2" compile --dir android/res -o "$work/res.zip"
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A "$work/assets" -o "$work/app.apk" "$work/res.zip"

if [ -n "${ECJ:-}" ]; then
  java -jar "$ECJ" -proc:none -source 1.8 -target 1.8 -classpath "$ANDROID_JAR" -d "$work/classes" android/Field.java android/LanLink.java
else
  javac --release 8 -classpath "$ANDROID_JAR" -d "$work/classes" android/Field.java android/LanLink.java
fi

"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$work" "$work"/classes/in/periodicvice/field/*.class
(cd "$work" && zip -q app.apk classes.dex)
"$BT/zipalign" -f 4 "$work/app.apk" "$work/aligned.apk"

if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass:env KSPASS -keypass:env KSPASS \
    -alias field -keyalg RSA -keysize 3072 -validity 3650 \
    -dname 'CN=Element Heist Test Build'
fi

"$BT/apksigner" sign --ks "$KS" --ks-pass env:KSPASS --out "$OUT" "$work/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT"
"$BT/aapt2" dump badging "$OUT" | head -12
