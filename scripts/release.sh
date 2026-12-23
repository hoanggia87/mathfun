#!/bin/sh
# Build Release + upload lên App Store Connect (team R552MAJWNT) bằng API key App Store Connect.
# Mã key/issuer đọc từ ~/.appstoreconnect/asc.env (ASC_KEY_ID=..., ASC_ISSUER_ID=...),
# khoá ở ~/.appstoreconnect/private_keys/AuthKey_<ASC_KEY_ID>.p8.
# Ký bằng chứng chỉ "Apple Distribution" trên máy + profile "iOS Team Store Provisioning Profile: com.mathsth.app".
# Số phiên bản / build lấy từ app.json (expo.version, expo.ios.buildNumber) — nhớ tăng trước khi chạy.
# Chạy: sh scripts/release.sh     rồi: node scripts/asc/submit.mjs
set -e
cd "$(dirname "$0")/.."
. "$HOME/.appstoreconnect/asc.env"
KEY="$HOME/.appstoreconnect/private_keys/AuthKey_$ASC_KEY_ID.p8"
AUTH="-authenticationKeyPath $KEY -authenticationKeyID $ASC_KEY_ID -authenticationKeyIssuerID $ASC_ISSUER_ID"
VERSION=$(node -p "require('./app.json').expo.version")
BUILD=$(node -p "require('./app.json').expo.ios.buildNumber")
mkdir -p ios/build
unset EXPO_PUBLIC_DEMO
# Ký thủ công chỉ cho target app, cấu hình Release (ios/ do expo prebuild sinh ra nên vá lại mỗi lần, chạy lại được).
python3 - <<'PY'
import re
p = 'ios/VuiHcTon.xcodeproj/project.pbxproj'
s = open(p).read()
m = re.search(r'/\* Release \*/ = \{\s*isa = XCBuildConfiguration;\s*baseConfigurationReference = [^;]*Pods-VuiHcTon\.release\.xcconfig \*/;\s*buildSettings = \{', s)
block_end = s.index('name = Release;', m.end())
block = s[m.end():block_end]
block = re.sub(r'\n\s*(CODE_SIGN_STYLE|"CODE_SIGN_IDENTITY\[sdk=iphoneos\*\]"|PROVISIONING_PROFILE_SPECIFIER) = [^;]*;', '', block)
block = ('\n\t\t\t\tCODE_SIGN_STYLE = Manual;'
         '\n\t\t\t\t"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "Apple Distribution";'
         '\n\t\t\t\tPROVISIONING_PROFILE_SPECIFIER = "iOS Team Store Provisioning Profile: com.mathsth.app";') + block
open(p, 'w').write(s[:m.end()] + block + s[block_end:])
PY
xcodebuild -workspace ios/VuiHcTon.xcworkspace -scheme VuiHcTon -configuration Release \
  -destination 'generic/platform=iOS' -archivePath ios/build/VuiHcTon.xcarchive \
  MARKETING_VERSION=$VERSION CURRENT_PROJECT_VERSION=$BUILD \
  archive -quiet
cat > ios/build/ExportOptions.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>R552MAJWNT</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string>Apple Distribution</string>
  <key>provisioningProfiles</key><dict>
    <key>com.mathsth.app</key><string>iOS Team Store Provisioning Profile: com.mathsth.app</string>
  </dict>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath ios/build/VuiHcTon.xcarchive \
  -exportOptionsPlist ios/build/ExportOptions.plist -exportPath ios/build/export $AUTH
echo "Đã upload $VERSION ($BUILD)"
