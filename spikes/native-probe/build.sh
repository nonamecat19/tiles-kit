#!/bin/bash
cd "$(dirname "$0")/android"
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=$HOME/Android/Sdk
./gradlew :app:createBundleReleaseJsAndAssets --rerun --max-workers=6 --console=plain 2>&1 | grep -E 'BUILD|rror:'
./gradlew assembleRelease --max-workers=6 --console=plain 2>&1 | grep -E 'BUILD|rror:'
adb -s emulator-5570 install -r app/build/outputs/apk/release/app-release.apk | tail -1
