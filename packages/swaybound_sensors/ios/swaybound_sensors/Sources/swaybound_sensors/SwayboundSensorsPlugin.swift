import CoreMotion
import AVFoundation
import Flutter
import UIKit

/// Motion acquisition, one coarse region, and explicit foreground permissions.
public final class SwayboundSensorsPlugin: NSObject, FlutterPlugin, FlutterStreamHandler {
    private let motion = CMMotionManager()
    private let altimeter = CMAltimeter()
    private let location = OneShotCoarseLocation()
    private var sink: FlutterEventSink?
    private var session = 0
    private var active = Set<String>()
    private var proximityObserver: NSObjectProtocol?
    private var filteredGravity: SIMD3<Double>?
    private var requestingAccess = false
    private let families = ["accelerometer", "gyroscope", "magnetometer", "microphone",
                            "camera", "proximity", "ambientLight", "barometer", "location"]

    public static func register(with registrar: FlutterPluginRegistrar) {
        let plugin = SwayboundSensorsPlugin()
        registrar.addMethodCallDelegate(plugin, channel: FlutterMethodChannel(
            name: "swaybound/sensors/methods", binaryMessenger: registrar.messenger()))
        FlutterEventChannel(name: "swaybound/sensors/events", binaryMessenger: registrar.messenger())
            .setStreamHandler(plugin)
        registrar.addApplicationDelegate(plugin)
    }

    private func now() -> Int64 { Int64(ProcessInfo.processInfo.systemUptime * 1_000_000) }

    private func rotation() -> Int {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }
        switch scene?.interfaceOrientation {
        case .landscapeLeft: return 1
        case .portraitUpsideDown: return 2
        case .landscapeRight: return 3
        default: return 0
        }
    }

    private func capability(_ support: String, _ permission: String = "notRequired",
                            _ reason: String = "") -> [String: String] {
        ["support": support, "permission": permission, "reason": reason]
    }

    private func probe() -> [String: [String: String]] {
        var table = Dictionary(uniqueKeysWithValues: families.map {
            ($0, capability("unimplemented", "notRequired", "Adapter not connected yet."))
        })
        table["accelerometer"] = capability(motion.isAccelerometerAvailable ? "available" : "unavailable")
        table["gyroscope"] = capability(motion.isGyroAvailable ? "available" : "unavailable")
        table["magnetometer"] = capability(motion.isMagnetometerAvailable ? "available" : "unavailable")
        table["ambientLight"] = capability("unavailable", "restricted",
            "iOS games have no general public ambient-lux stream. Camera brightness is separate.")
        table["proximity"] = capability("unknown", "notRequired",
            "Checked only when enabled. iOS may darken the screen while near.")
        let permission: String
        switch CMAltimeter.authorizationStatus() {
        case .authorized: permission = "granted"
        case .notDetermined: permission = "required"
        case .denied: permission = "denied"
        case .restricted: permission = "restricted"
        @unknown default: permission = "restricted"
        }
        table["barometer"] = capability(CMAltimeter.isRelativeAltitudeAvailable() ? "available" : "unavailable", permission)
        for (family, type) in [("camera", AVMediaType.video), ("microphone", AVMediaType.audio)] {
            let permission: String
            switch AVCaptureDevice.authorizationStatus(for: type) {
            case .authorized: permission = "granted"
            case .notDetermined: permission = "required"
            case .denied: permission = "denied"
            case .restricted: permission = "restricted"
            @unknown default: permission = "restricted"
            }
            table[family] = capability(AVCaptureDevice.default(for: type) == nil ? "unavailable" : "available",
                permission, "Explicit access and Start are separate. Media stays in memory.")
        }
        table["location"] = location.capability
        return table
    }

    public func handle(_ call: FlutterMethodCall, result: @escaping FlutterResult) {
        switch call.method {
        case "probe": result(probe())
        case "readClock": result(now())
        case "requestAccess":
            guard let args = call.arguments as? [String: Any], let family = args["family"] as? String,
                  ["camera", "microphone", "location"].contains(family), !requestingAccess,
                  UIApplication.shared.applicationState == .active else {
                result(FlutterError(code: "ACCESS_UNAVAILABLE", message: "Access request unavailable or already pending.", details: nil))
                return
            }
            if family == "location" {
                requestingAccess = true
                location.requestAccess { [weak self] in
                    self?.requestingAccess = false
                    result(nil)
                }
                return
            }
            let type: AVMediaType = family == "camera" ? .video : .audio
            guard AVCaptureDevice.default(for: type) != nil else { result(nil); return }
            guard AVCaptureDevice.authorizationStatus(for: type) == .notDetermined else { result(nil); return }
            requestingAccess = true
            AVCaptureDevice.requestAccess(for: type) { [weak self] _ in
                DispatchQueue.main.async {
                    self?.requestingAccess = false
                    result(nil)
                }
            }
        case "stop": stop(); result(nil)
        case "start":
            guard let args = call.arguments as? [String: Any],
                  let id = args["session"] as? Int, id > 0,
                  let requested = args["families"] as? [String], requested.count <= families.count,
                  Set(requested).count == requested.count,
                  requested.allSatisfy({ families.contains($0) }), sink != nil,
                  UIApplication.shared.applicationState == .active else {
                result(FlutterError(code: "INVALID_SENSOR_START", message: "Invalid sensor request or no listener.", details: nil))
                return
            }
            stop()
            session = id
            active = Set(requested)
            start()
            result(now())
        default: result(FlutterMethodNotImplemented)
        }
    }

    private func emit(_ kind: String, _ values: [Double], at time: Double? = nil, quality: Int = 1000) {
        guard session > 0 else { return }
        sink?(["session": session, "kind": kind, "values": values, "quality": quality,
               "timestampUs": time.map { Int64($0 * 1_000_000) } ?? now(), "quarterTurns": rotation()])
    }

    private func fault(_ family: String, _ reason: String, denied: Bool = false) {
        sink?(["fault": true, "session": session, "family": family,
               "reason": reason, "denied": denied])
    }

    private func start() {
        let table = probe()
        for family in active {
            let capability = table[family]!
            if ["unavailable", "unimplemented"].contains(capability["support"]!) ||
                ["denied", "restricted"].contains(capability["permission"]!) {
                fault(family, capability["reason"]!.isEmpty ? "Sensor unavailable or permission denied." : capability["reason"]!,
                      denied: ["denied", "restricted"].contains(capability["permission"]!))
            }
        }
        let wantedMotion = !active.isDisjoint(with: ["accelerometer", "gyroscope", "magnetometer"])
        let generation = session
        if active.contains("location") {
            location.start(onSample: { [weak self] region, _ in
                guard let self, self.session == generation else { return }
                // Timestamp the derived seed transaction, not a new GPS fix.
                // OneShotCoarseLocation separately bounds fix age to 30 seconds.
                self.emit("regionSeed", [Double(region.seed)], quality: region.quality)
            }, onFailure: { [weak self] reason, denied in
                guard let self, self.session == generation else { return }
                self.fault("location", reason, denied: denied)
            })
        }
        if wantedMotion && motion.isDeviceMotionAvailable {
            motion.deviceMotionUpdateInterval = 1.0 / 50.0
            motion.showsDeviceMovementDisplay = false
            let frames = CMMotionManager.availableAttitudeReferenceFrames()
            let reference: CMAttitudeReferenceFrame = active.contains("magnetometer") && frames.contains(.xArbitraryCorrectedZVertical)
                ? .xArbitraryCorrectedZVertical : .xArbitraryZVertical
            motion.startDeviceMotionUpdates(using: reference, to: .main) { [weak self] data, error in
                guard let self, self.session == generation else { return }
                guard let data, error == nil else {
                    for family in self.active.intersection(["accelerometer", "gyroscope", "magnetometer"]) {
                        self.fault(family, "Core Motion stream interrupted.")
                    }
                    return
                }
                if self.active.contains("accelerometer") || self.active.contains("magnetometer") {
                    let g = data.gravity
                    self.emit("gravity", [g.x, g.y, g.z], at: data.timestamp)
                }
                if self.active.contains("accelerometer") {
                    let a = data.userAcceleration
                    self.emit("acceleration", [a.x * 9.80665, a.y * 9.80665, a.z * 9.80665], at: data.timestamp)
                }
                if self.active.contains("gyroscope") {
                    let r = data.rotationRate
                    self.emit("rotationRate", [r.x, r.y, r.z], at: data.timestamp)
                    let q = data.attitude.quaternion
                    self.emit("attitude", [q.x, q.y, q.z, q.w], at: data.timestamp)
                }
                if self.active.contains("magnetometer") {
                    let f = data.magneticField
                    let quality: Int
                    switch f.accuracy {
                    case .high: quality = 1000
                    case .medium: quality = 650
                    case .low: quality = 250
                    default: quality = 0
                    }
                    self.emit("magneticField", [f.field.x, f.field.y, f.field.z], at: data.timestamp, quality: quality)
                }
            }
        } else if wantedMotion {
            startRawMotion(generation)
        }
        if active.contains("barometer") && CMAltimeter.isRelativeAltitudeAvailable() &&
            !["denied", "restricted"].contains(table["barometer"]!["permission"]!) {
            altimeter.startRelativeAltitudeUpdates(to: .main) { [weak self] data, error in
                guard let self, self.session == generation else { return }
                guard let data, error == nil else {
                    self.fault("barometer", "Air pressure unavailable or permission denied.",
                               denied: CMAltimeter.authorizationStatus() == .denied)
                    return
                }
                // Core Motion reports kPa; the shared native boundary uses hPa.
                self.emit("pressure", [data.pressure.doubleValue * 10], at: data.timestamp)
            }
        }
        if active.contains("proximity") {
            UIDevice.current.isProximityMonitoringEnabled = true
            guard UIDevice.current.isProximityMonitoringEnabled else {
                fault("proximity", "Proximity monitoring could not be enabled."); return
            }
            emit("proximity", [UIDevice.current.proximityState ? 1 : 0])
            proximityObserver = NotificationCenter.default.addObserver(
                forName: UIDevice.proximityStateDidChangeNotification, object: UIDevice.current, queue: .main
            ) { [weak self] _ in
                guard let self, self.session == generation else { return }
                self.emit("proximity", [UIDevice.current.proximityState ? 1 : 0])
            }
        }
    }

    private func startRawMotion(_ generation: Int) {
        if active.contains("accelerometer") || active.contains("magnetometer") {
            motion.accelerometerUpdateInterval = 1.0 / 50.0
            motion.startAccelerometerUpdates(to: .main) { [weak self] data, _ in
                guard let self, self.session == generation, let data else { return }
                let a = SIMD3(data.acceleration.x, data.acceleration.y, data.acceleration.z)
                let g = self.filteredGravity.map { $0 * 0.9 + a * 0.1 } ?? a
                self.filteredGravity = g
                self.emit("gravity", [g.x, g.y, g.z], at: data.timestamp, quality: 600)
                let u = (a - g) * 9.80665
                self.emit("acceleration", [u.x, u.y, u.z], at: data.timestamp, quality: 600)
            }
        }
        if active.contains("gyroscope") {
            motion.gyroUpdateInterval = 1.0 / 50.0
            motion.startGyroUpdates(to: .main) { [weak self] data, _ in
                guard let self, self.session == generation, let data else { return }
                let r = data.rotationRate
                self.emit("rotationRate", [r.x, r.y, r.z], at: data.timestamp)
            }
        }
        if active.contains("magnetometer") {
            motion.magnetometerUpdateInterval = 1.0 / 25.0
            motion.startMagnetometerUpdates(to: .main) { [weak self] data, _ in
                guard let self, self.session == generation, let data else { return }
                let f = data.magneticField
                self.emit("magneticField", [f.x, f.y, f.z], at: data.timestamp, quality: 250)
            }
        }
    }

    private func stop() {
        session = 0
        location.stop()
        motion.stopDeviceMotionUpdates()
        motion.stopAccelerometerUpdates()
        motion.stopGyroUpdates()
        motion.stopMagnetometerUpdates()
        altimeter.stopRelativeAltitudeUpdates()
        if let observer = proximityObserver { NotificationCenter.default.removeObserver(observer) }
        proximityObserver = nil
        if active.contains("proximity") { UIDevice.current.isProximityMonitoringEnabled = false }
        filteredGravity = nil
        active.removeAll()
    }

    public func applicationWillResignActive(_ application: UIApplication) {
        for family in active { fault(family, "App inactive. Start again when ready.") }
        stop()
    }
    public func onListen(withArguments arguments: Any?, eventSink events: @escaping FlutterEventSink) -> FlutterError? {
        sink = events; return nil
    }
    public func onCancel(withArguments arguments: Any?) -> FlutterError? {
        stop(); sink = nil; return nil
    }
}
