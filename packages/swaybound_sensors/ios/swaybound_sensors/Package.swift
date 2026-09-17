// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "swaybound_sensors",
    platforms: [.iOS("13.0")],
    products: [.library(name: "swaybound-sensors", targets: ["swaybound_sensors"])],
    dependencies: [.package(name: "FlutterFramework", path: "../FlutterFramework")],
    targets: [.target(name: "swaybound_sensors", dependencies: [
        .product(name: "FlutterFramework", package: "FlutterFramework")
    ])]
)
