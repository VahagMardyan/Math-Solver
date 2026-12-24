#!/bin/bash
set -eu
cd "$(dirname "$0")"
B=${BUILD_TOOLS:-../sdk/android-15}
J=${ANDROID_JAR:-../sdk/android-35/android.jar}
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
java -jar ../ecj.jar -1.8 -bootclasspath "$J" -d "$D" android/Main.java
shopt -s globstar
"$B/d8" --lib "$J" --min-api 26 --output "$D" "$D"/**/*.class
"$B/aapt" package -f -M android/AndroidManifest.xml -S android/res -A assets -I "$J" -F "$D/app.apk"
(cd "$D"; zip -q app.apk classes.dex)
"$B/zipalign" -f 4 "$D/app.apk" "$D/ready.apk"
: "${KEYSTORE:?Set KEYSTORE to a signing keystore}"
"$B/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out Math.apk "$D/ready.apk"
"$B/apksigner" verify --verbose Math.apk
