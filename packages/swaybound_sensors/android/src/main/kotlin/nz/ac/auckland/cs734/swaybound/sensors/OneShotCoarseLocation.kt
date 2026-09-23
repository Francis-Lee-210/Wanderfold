package nz.ac.auckland.cs734.swaybound.sensors

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.SystemClock

/** One foreground fix with cancellation and a deadline; no tracking service. */
internal class OneShotCoarseLocation(private val context: Context) {
    private val manager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    private val handler = Handler(Looper.getMainLooper())
    private var generation = 0
    private var cancellation: CancellationSignal? = null
    private var listener: LocationListener? = null
    private var deadline: Runnable? = null

    private fun providers(): List<String> {
        val enabled = manager.getProviders(true)
        // getCurrentLocation accepts coarse access; system/provider availability
        // varies. No fine permission is requested to enable a missing provider.
        return listOf("fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER).filter { it in enabled }
    }
    fun available(): Boolean = try { providers().isNotEmpty() } catch (_: RuntimeException) { false }

    fun start(onSample: (CoarseRegion, Long) -> Unit, onFailure: (String, Boolean) -> Unit) {
        stop()
        if (context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            onFailure("Location access is required. Grant access explicitly or choose a manual seed.", true)
            return
        }
        val current = generation
        fun fail(reason: String, denied: Boolean = false) {
            if (generation != current) return
            stop()
            onFailure(reason, denied)
        }
        fun received(location: Location?) {
            if (generation != current) return
            if (context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
                fail("Location access was revoked. Choose a manual seed.", true)
                return
            }
            if (location == null || !location.hasAccuracy()) {
                fail("No usable coarse location was returned. Choose a manual seed or retry.")
                return
            }
            val age = (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000_000.0
            val region = CoarseRegion.sample(location.latitude, location.longitude, location.accuracy.toDouble(), age)
            if (region == null) {
                fail("Location was stale or insufficiently accurate for a coarse region. Choose a manual seed or retry.")
                return
            }
            val timestamp = location.elapsedRealtimeNanos
            stop()
            onSample(region, timestamp)
        }
        val timeout = Runnable { fail("No usable coarse location arrived within 15 seconds. Choose a manual seed.") }
        deadline = timeout
        handler.postDelayed(timeout, 15_000)
        val candidates = try { providers() } catch (_: RuntimeException) { emptyList() }
        for (provider in candidates) {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    val cancel = CancellationSignal()
                    cancellation = cancel
                    manager.getCurrentLocation(provider, cancel, context.mainExecutor) { received(it) }
                } else {
                    val observer = object : LocationListener {
                        override fun onLocationChanged(location: Location) = received(location)
                        override fun onProviderDisabled(name: String) { if (name == provider) fail("Location provider was disabled. Choose a manual seed.") }
                        override fun onProviderEnabled(name: String) {}
                        @Deprecated("Required callback on older Android versions")
                        override fun onStatusChanged(name: String?, status: Int, extras: Bundle?) {}
                    }
                    listener = observer
                    manager.requestLocationUpdates(provider, 1000L, 0f, observer, Looper.getMainLooper())
                }
                return
            } catch (_: RuntimeException) {
                cancellation?.cancel()
                cancellation = null
                listener?.let { try { manager.removeUpdates(it) } catch (_: RuntimeException) {} }
                listener = null
            }
        }
        fail("No enabled location provider accepted coarse access. Choose a manual seed.")
    }
    fun stop() {
        generation++
        deadline?.let { handler.removeCallbacks(it) }
        deadline = null
        cancellation?.cancel()
        cancellation = null
        listener?.let { try { manager.removeUpdates(it) } catch (_: RuntimeException) {} }
        listener = null
    }
}
