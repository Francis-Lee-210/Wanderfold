package nz.ac.auckland.cs734.swaybound.sensors

import android.view.Surface

/** Converts Android display rotation to the shared device-to-screen contract. */
internal object ScreenRotation {
    fun quarterTurns(displayRotation: Int): Int = when (displayRotation) {
        // ROTATION_90 means the handset's top points left, so screen-right is
        // native -Y. The shared transform represents that pose as three turns.
        Surface.ROTATION_90 -> 3
        Surface.ROTATION_270 -> 1
        Surface.ROTATION_180 -> 2
        else -> 0
    }
}
