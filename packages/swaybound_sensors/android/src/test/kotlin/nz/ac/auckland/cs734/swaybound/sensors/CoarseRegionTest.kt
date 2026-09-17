package nz.ac.auckland.cs734.swaybound.sensors

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Test

class CoarseRegionTest {
    @Test fun sharedNativeBoundaryFixtures() {
        val rows = File(requireNotNull(System.getProperty("coarseRegionFixtures"))).readLines().drop(1).filter { it.isNotBlank() }
        assertEquals(21, rows.size)
        for (row in rows) {
            val f = row.split(',')
            val actual = CoarseRegion.sample(f[1].toDouble(), f[2].toDouble(), f[3].toDouble(), f[4].toDouble())
            assertEquals(f[0], f[5].toInt(), actual?.seed ?: -1)
            assertEquals(f[0], f[6].toInt(), actual?.quality ?: -1)
        }
    }
}
