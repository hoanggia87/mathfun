#!/bin/sh
# Chụp ảnh App Store: iPhone 6.9" (1320×2868) và iPad 13" (2064×2752) → store/screenshots/<thiết bị>/
# rồi xuất ảnh nhỏ cho trang web → docs/img/iphone-N.jpg, ipad-N.jpg
#
# Bản build dùng EXPO_PUBLIC_DEMO=1 để bật chế độ demo (src/lib/demo.ts): mỗi lần mở app với
# "-demoScreen <tên>" sẽ dựng dữ liệu mẫu và mở thẳng màn đó. Bản phát hành không bật chế độ này.
# Cần thư mục ios/ (npx expo prebuild -p ios). Chạy: sh scripts/store-screenshots.sh [--skip-build]
set -e
cd "$(dirname "$0")/.."
BID=com.mathsth.app
DD=${DD:-ios/build/demo}
APP=$DD/Build/Products/Release-iphonesimulator/VuiHcTon.app

if [ "$1" != "--skip-build" ]; then
  EXPO_PUBLIC_DEMO=1 xcodebuild -workspace ios/VuiHcTon.xcworkspace -scheme VuiHcTon -configuration Release \
    -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$DD" \
    CODE_SIGNING_ALLOWED=NO build -quiet
fi

# tên file : màn demo
SHOTS="1-home:home 2-practice:practice 3-choice:choice 4-topics:topics 5-result:result 6-wheel:wheel 7-rewards:rewards 8-history:history"

shoot() { # thiết bị, thư mục
  SIM=$(xcrun simctl list devices available | grep "$1 (" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
  OUT="store/screenshots/$2"; mkdir -p "$OUT"
  xcrun simctl boot "$SIM" 2>/dev/null || true; xcrun simctl bootstatus "$SIM" -b >/dev/null
  xcrun simctl ui "$SIM" appearance light
  xcrun simctl status_bar "$SIM" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4
  xcrun simctl uninstall "$SIM" $BID 2>/dev/null || true; xcrun simctl install "$SIM" "$APP"
  for pair in $SHOTS; do
    name=${pair%%:*}; screen=${pair##*:}
    xcrun simctl terminate "$SIM" $BID 2>/dev/null || true
    xcrun simctl launch "$SIM" $BID -demoScreen "$screen" >/dev/null
    sleep 9
    xcrun simctl io "$SIM" screenshot "$OUT/$name.png" >/dev/null 2>&1
    echo "  $2/$name.png"
  done
  xcrun simctl status_bar "$SIM" clear
}
shoot "iPhone 17 Pro Max" iphone-69
shoot "iPad Pro 13-inch (M5)" ipad-13

# Ảnh cho trang web
mkdir -p docs/img
i=1; for f in store/screenshots/iphone-69/*.png; do sips -s format jpeg -s formatOptions 82 -Z 1000 "$f" --out "docs/img/iphone-$i.jpg" >/dev/null; i=$((i+1)); done
i=1; for f in store/screenshots/ipad-13/*.png; do sips -s format jpeg -s formatOptions 80 -Z 1100 "$f" --out "docs/img/ipad-$i.jpg" >/dev/null; i=$((i+1)); done
ls store/screenshots/* docs/img
