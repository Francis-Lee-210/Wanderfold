package nz.ac.auckland.cs734.swaybound.sensors

import org.junit.Assert.assertEquals
import org.junit.Test

class ScreenRotationTest {
    @Test fun platformRotationsMatchSharedPhysicalPoseFixtures() {
        // Flutter consumes this same fixture to check the resulting left/right
        // and forward/back signals in both campaign feature processors.
        val rows = requireNotNull(javaClass.getResourceAsStream("/screen-orientation-v1.csv"))
            .bufferedReader().use { it.readLines() }.drop(1).filter { it.isNotBlank() }
        assertEquals(4, rows.size)
        for (row in rows) {
            val fields = row.split(',')
            assertEquals(fields[0], fields[2].toInt(), ScreenRotation.quarterTurns(fields[1].toInt()))
        }
    }
}
