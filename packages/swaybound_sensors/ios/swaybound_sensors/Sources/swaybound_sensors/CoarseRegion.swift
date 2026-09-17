import Foundation

/// Version 1 decorative region mapping. Precise coordinates never leave here.
struct CoarseRegion {
    let seed: Int
    let quality: Int

    static func sample(latitude: Double, longitude: Double, accuracy: Double, ageSeconds: Double) -> CoarseRegion? {
        guard latitude.isFinite, longitude.isFinite, accuracy.isFinite, ageSeconds.isFinite,
              (-90...90).contains(latitude), (-180...180).contains(longitude),
              (0...10_000).contains(accuracy), (0...30).contains(ageSeconds) else { return nil }
        let row = min(179, Int(floor(latitude + 90)))
        let column = Int(floor(longitude + 180)) % 360
        return CoarseRegion(seed: (37 * row + 53 * column) % 1001,
                            quality: accuracy <= 5000 ? 1000 : 600)
    }
}
