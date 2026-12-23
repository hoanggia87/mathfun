// Ảnh chia sẻ (Open Graph) 1200×630 cho trang web, theo phong cách app.
// Chạy sau scripts/store-screenshots.sh: swift scripts/og_image.swift → docs/img/og.jpg
import SwiftUI
import AppKit
import ImageIO

func hex(_ v: UInt32) -> Color {
    Color(.sRGB, red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
}
let sun = hex(0xF9B442), sunLight = hex(0xFCC86A), cream = hex(0xFFF8EC), ink = hex(0x262B28), green = hex(0x2F8F68), titleGreen = hex(0x2B6E4E)
func rounded(_ s: CGFloat, _ w: Font.Weight = .heavy) -> Font { .system(size: s, weight: w, design: .rounded) }

struct Outlined: View {
    let text: String; let size: CGFloat; var color = titleGreen; var stroke: CGFloat = 4
    var body: some View {
        let k = stroke, d = stroke * 0.8
        let o: [CGSize] = [.init(width: -k, height: 0), .init(width: k, height: 0), .init(width: 0, height: -k), .init(width: 0, height: k),
                           .init(width: -d, height: -d), .init(width: d, height: -d), .init(width: -d, height: d), .init(width: d, height: d)]
        ZStack { ForEach(o.indices, id: \.self) { Text(text).foregroundStyle(.white).offset(o[$0]) }; Text(text).foregroundStyle(color) }
            .font(rounded(size, .black))
    }
}

struct Phone: View {
    let image: NSImage; var angle: Double
    var body: some View {
        Image(nsImage: image).resizable().aspectRatio(contentMode: .fill)
            .frame(width: 250, height: 543).clipShape(RoundedRectangle(cornerRadius: 30, style: .continuous))
            .padding(8).background(RoundedRectangle(cornerRadius: 38, style: .continuous).fill(ink))
            .rotationEffect(.degrees(angle))
    }
}

struct Card: View {
    let icon: NSImage; let a: NSImage; let b: NSImage
    var body: some View {
        ZStack {
            sun
            Circle().fill(sunLight).frame(width: 700).position(x: 1150, y: 60)
            Circle().fill(sunLight.opacity(0.8)).frame(width: 500).position(x: 40, y: 640)
            HStack(spacing: 30) {
                VStack(alignment: .leading, spacing: 18) {
                    Image(nsImage: icon).resizable().frame(width: 110, height: 110)
                        .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 26, style: .continuous).stroke(ink, lineWidth: 4))
                    Outlined(text: "Vui Học Toán", size: 76)
                    Outlined(text: "Ôn toán tiểu học lớp 1–5", size: 38, color: ink, stroke: 3)
                    HStack(spacing: 10) {
                        ForEach(["Miễn phí", "Không quảng cáo", "Không cần mạng"], id: \.self) { t in
                            Text(t).font(rounded(22, .heavy)).foregroundStyle(ink)
                                .padding(.horizontal, 14).padding(.vertical, 8)
                                .background(Capsule().fill(cream)).overlay(Capsule().stroke(ink, lineWidth: 3))
                        }
                    }
                }
                Spacer(minLength: 0)
                ZStack {
                    Phone(image: b, angle: 7).offset(x: 120, y: 30)
                    Phone(image: a, angle: -5).offset(x: -60)
                }
                .frame(width: 430)
            }
            .padding(.horizontal, 60)
        }
        .frame(width: 1200, height: 630)
        .clipped()
    }
}

MainActor.assumeIsolated {
    let root = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent().deletingLastPathComponent()
    let load = { (p: String) in NSImage(contentsOf: root.appendingPathComponent(p))! }
    let r = ImageRenderer(content: Card(icon: load("docs/icon.png"),
                                        a: load("store/screenshots/iphone-69/2-practice.png"),
                                        b: load("store/screenshots/iphone-69/1-home.png")))
    r.scale = 1
    let img = r.cgImage!
    let url = root.appendingPathComponent("docs/img/og.jpg")
    let d = CGImageDestinationCreateWithURL(url as CFURL, "public.jpeg" as CFString, 1, nil)!
    CGImageDestinationAddImage(d, img, [kCGImageDestinationLossyCompressionQuality: 0.86] as CFDictionary)
    CGImageDestinationFinalize(d)
    print("wrote", url.path, "\(img.width)×\(img.height)")
}
