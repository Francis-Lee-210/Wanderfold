import Foundation

/// Portable native-boundary check; contains no CLLocationManager or device access.
@main struct CoarseRegionCheck {
    static func main() throws {
        let rows = try String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8)
            .split(separator: "\n").dropFirst()
        for row in rows {
            let fields = row.split(separator: ",").map(String.init)
            let actual = CoarseRegion.sample(latitude: Double(fields[1])!, longitude: Double(fields[2])!,
                accuracy: Double(fields[3])!, ageSeconds: Double(fields[4])!)
            precondition((actual?.seed ?? -1) == Int(fields[5])! &&
                         (actual?.quality ?? -1) == Int(fields[6])!, "Failed fixture: \(fields[0])")
        }
        print("Swift coarse region: \(rows.count) shared fixtures passed")
    }
}
