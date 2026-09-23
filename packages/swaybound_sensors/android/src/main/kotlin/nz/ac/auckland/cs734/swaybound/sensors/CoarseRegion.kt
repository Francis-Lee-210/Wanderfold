package nz.ac.auckland.cs734.swaybound.sensors

import kotlin.math.floor
import kotlin.math.min

/** Version 1 decorative region mapping. Coordinates remain inside the adapter. */
internal data class CoarseRegion(val seed: Int, val quality: Int) {
    companion object {
        fun sample(latitude: Double, longitude: Double, accuracy: Double, ageSeconds: Double): CoarseRegion? {
            if (!latitude.isFinite() || !longitude.isFinite() || !accuracy.isFinite() || !ageSeconds.isFinite() ||
                latitude !in -90.0..90.0 || longitude !in -180.0..180.0 ||
                accuracy !in 0.0..10_000.0 || ageSeconds !in 0.0..30.0) return null
            val row = min(179, floor(latitude + 90).toInt())
            val column = floor(longitude + 180).toInt() % 360
            return CoarseRegion((37 * row + 53 * column) % 1001, if (accuracy <= 5000) 1000 else 600)
        }
    }
}
