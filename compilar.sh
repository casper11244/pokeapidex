#!/bin/bash
set -eu
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-$HOME/Android/Sdk}
tools="$sdk/build-tools/36.0.0"
jarfile="$sdk/platforms/android-37.0/android.jar"
src=app/src/main
mkdir -p build/classes
sed 's/<manifest /<manifest package="mx.campo" /' "$src/AndroidManifest.xml" > build/AndroidManifest.xml
"$tools/aapt" package -f -M build/AndroidManifest.xml -I "$jarfile" -S "$src/res" -A "$src/assets" --version-code 1 --version-name 1.0 --min-sdk-version 26 --target-sdk-version 36 -F build/base.apk
javac -source 8 -target 8 -classpath "$jarfile" -d build/classes "$src/java/mx/campo/Main.java"
"$tools/d8" --lib "$jarfile" --min-api 26 --output build build/classes/mx/campo/*.class
(cd build && "$tools/aapt" add base.apk classes.dex)
"$tools/zipalign" -f 4 build/base.apk build/aligned.apk
if [ ! -f build/debug.jks ]; then
keytool -genkeypair -keystore build/debug.jks -storepass android -keypass android -alias dex -keyalg RSA -validity 3650 -dname CN=Dex
fi
"$tools/apksigner" sign --ks build/debug.jks --ks-pass pass:android --v4-signing-enabled false --out Dex.apk build/aligned.apk
"$tools/apksigner" verify --verbose Dex.apk
