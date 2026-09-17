import CoreLocation
import Foundation

/// Separate permission manager and one manager per sample prevent callbacks
/// from a cancelled request being mistaken for the next collection session.
final class OneShotCoarseLocation: NSObject, CLLocationManagerDelegate {
    private let authorization = CLLocationManager()
    private var collector: CLLocationManager?
    private var permissionReply: (() -> Void)?
    private var sampleReply: ((CoarseRegion, Double) -> Void)?
    private var failureReply: ((String, Bool) -> Void)?
    private var timeout: DispatchWorkItem?

    override init() {
        super.init()
        authorization.delegate = self
    }
    private var status: CLAuthorizationStatus {
        if #available(iOS 14.0, *) { return authorization.authorizationStatus }
        return CLLocationManager.authorizationStatus()
    }
    var capability: [String: String] {
        let permission: String
        switch status {
        case .authorizedAlways, .authorizedWhenInUse: permission = "granted"
        case .notDetermined: permission = "required"
        case .denied: permission = "denied"
        case .restricted: permission = "restricted"
        @unknown default: permission = "restricted"
        }
        let enabled = CLLocationManager.locationServicesEnabled()
        return ["support": enabled ? "available" : "unavailable", "permission": permission,
                "reason": enabled ? "One stationary sample becomes a coarse local constellation seed."
                    : "System location services are off. A manual seed remains available."]
    }
    func requestAccess(_ reply: @escaping () -> Void) {
        guard status == .notDetermined else { reply(); return }
        guard permissionReply == nil else { reply(); return }
        permissionReply = reply
        authorization.requestWhenInUseAuthorization()
    }
    func start(onSample: @escaping (CoarseRegion, Double) -> Void,
               onFailure: @escaping (String, Bool) -> Void) {
        stop()
        guard status == .authorizedWhenInUse || status == .authorizedAlways else {
            onFailure("Location access is required. Grant access explicitly or choose a manual seed.", true)
            return
        }
        guard CLLocationManager.locationServicesEnabled() else {
            onFailure("System location services are off. Choose a manual seed.", false)
            return
        }
        let manager = CLLocationManager()
        collector = manager
        sampleReply = onSample
        failureReply = onFailure
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyThreeKilometers
        let deadline = DispatchWorkItem { [weak self, weak manager] in
            guard let self, let manager, manager === self.collector else { return }
            self.fail("No usable coarse location arrived within 15 seconds. Choose a manual seed.")
        }
        timeout = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: deadline)
        manager.requestLocation()
    }
    func stop() {
        timeout?.cancel()
        timeout = nil
        collector?.delegate = nil
        collector?.stopUpdatingLocation()
        collector = nil
        sampleReply = nil
        failureReply = nil
    }
    private func fail(_ reason: String, denied: Bool = false) {
        let reply = failureReply
        stop()
        reply?(reason, denied)
    }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard manager === collector else { return }
        for location in locations.reversed() {
            let age = Date().timeIntervalSince(location.timestamp)
            guard let region = CoarseRegion.sample(latitude: location.coordinate.latitude,
                longitude: location.coordinate.longitude, accuracy: location.horizontalAccuracy, ageSeconds: age) else { continue }
            let reply = sampleReply
            stop()
            reply?(region, age)
            return
        }
        fail("Location was stale or insufficiently accurate for a coarse region. Choose a manual seed or retry.")
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard manager === collector else { return }
        let denied = (error as? CLError)?.code == .denied
        fail(denied ? "Location access was denied. Choose a manual seed."
             : "A coarse location could not be obtained. Choose a manual seed or retry.", denied: denied)
    }
    private func authorizationChanged() {
        if status != .notDetermined, let reply = permissionReply {
            permissionReply = nil
            reply()
        }
        if collector != nil && status != .authorizedAlways && status != .authorizedWhenInUse {
            fail("Location access changed. Choose a manual seed or explicitly retry.", denied: true)
        }
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { authorizationChanged() }
    func locationManager(_ manager: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
        authorizationChanged()
    }
}
