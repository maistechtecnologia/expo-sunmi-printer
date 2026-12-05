#!/bin/sh
# Builds the APK without Gradle. Needs the Android SDK (build-tools 35, platform 30) and JDK 17+.
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}
BT=$SDK/build-tools/35.0.0
JAR=$SDK/platforms/android-30/android.jar
rm -rf build && mkdir -p build/classes build/dex
javac -nowarn -Xlint:-options --release 8 -classpath "$JAR" -d build/classes $(find src -name '*.java')
"$BT/d8" --lib "$JAR" --min-api 24 --output build/dex $(find build/classes -name '*.class')
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 28
(cd build/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
  -alias bridge -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=SUNMI Printer Bridge" >/dev/null 2>&1
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out build/sunmi-printer-bridge.apk build/aligned.apk
echo "APK: $(pwd)/build/sunmi-printer-bridge.apk"
