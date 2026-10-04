package nz.ac.auckland.cs734.swaybound.sensors

import android.app.Activity
import android.Manifest
import android.content.pm.PackageManager
import android.app.Application
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Bundle
import android.os.SystemClock
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.embedding.engine.plugins.activity.ActivityAware
import io.flutter.embedding.engine.plugins.activity.ActivityPluginBinding
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.PluginRegistry

/** Motion listeners, one coarse region, and explicit foreground permissions. */
class SwayboundSensorsPlugin : FlutterPlugin, ActivityAware, MethodChannel.MethodCallHandler,
    EventChannel.StreamHandler, SensorEventListener, Application.ActivityLifecycleCallbacks,
    PluginRegistry.RequestPermissionsResultListener {
    private lateinit var manager: SensorManager
    private lateinit var methods: MethodChannel
    private lateinit var events: EventChannel
    private var sink: EventChannel.EventSink? = null
    private var activity: Activity? = null
    private var foreground = false
    private lateinit var context: Context
    private lateinit var location: OneShotCoarseLocation
    private var activityBinding: ActivityPluginBinding? = null
    private var accessResult: MethodChannel.Result? = null
    private val accessPermissions = mapOf("camera" to Manifest.permission.CAMERA,
        "microphone" to Manifest.permission.RECORD_AUDIO,
        "location" to Manifest.permission.ACCESS_COARSE_LOCATION)
    private var session = 0
    private var active = setOf<String>()
    private val lastSent = mutableMapOf<Int, Long>()
    private var gravity: FloatArray? = null
    private var useFusedGravity = false
    private var useLinearAcceleration = false
    private val types = mapOf(
        "accelerometer" to Sensor.TYPE_ACCELEROMETER, "gyroscope" to Sensor.TYPE_GYROSCOPE,
        "magnetometer" to Sensor.TYPE_MAGNETIC_FIELD, "proximity" to Sensor.TYPE_PROXIMITY,
        "ambientLight" to Sensor.TYPE_LIGHT, "barometer" to Sensor.TYPE_PRESSURE
    )
    private val families = types.keys + setOf("microphone", "camera", "location")

    override fun onAttachedToEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        context = binding.applicationContext
        location = OneShotCoarseLocation(context)
        manager = binding.applicationContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        methods = MethodChannel(binding.binaryMessenger, "swaybound/sensors/methods")
        events = EventChannel(binding.binaryMessenger, "swaybound/sensors/events")
        methods.setMethodCallHandler(this)
        events.setStreamHandler(this)
    }
    override fun onDetachedFromEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        stop()
        accessResult?.error("ACCESS_INTERRUPTED", "Engine detached during access request.", null)
        accessResult = null
        methods.setMethodCallHandler(null)
        events.setStreamHandler(null)
        sink = null
    }
    private fun capability(support: String, reason: String = "", permission: String = "notRequired") = mapOf(
        "support" to support, "permission" to permission, "reason" to reason
    )
    private fun probe() = families.associateWith { family ->
        val type = types[family]
        val accessPermission = accessPermissions[family]
        when {
            family == "location" -> capability(if (location.available()) "available" else "unavailable",
                "One stationary sample becomes a coarse local seed. A manual seed remains available.",
                permissionFor(family, Manifest.permission.ACCESS_COARSE_LOCATION))
            accessPermission != null -> {
                val feature = if (family == "camera") PackageManager.FEATURE_CAMERA_ANY else PackageManager.FEATURE_MICROPHONE
                capability(if (context.packageManager.hasSystemFeature(feature)) "available" else "unavailable",
                    "Explicit access and Start are separate. Media stays in memory.", permissionFor(family, accessPermission))
            }
            type == null -> capability("unimplemented", "Adapter not connected yet.")
            manager.getDefaultSensor(type) == null -> capability("unavailable", "This device has no public sensor of this type.")
            else -> capability("available")
        }
    }
    private fun permissionFor(family: String, permission: String): String =
        if (context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) "granted"
        else if (context.getSharedPreferences("sensor_access", Context.MODE_PRIVATE).getBoolean(family, false)) "denied"
        else "required"
    override fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
        when (call.method) {
            "probe" -> result.success(probe())
            "readClock" -> result.success(SystemClock.elapsedRealtimeNanos() / 1000)
            "requestAccess" -> {
                val family = call.argument<String>("family")
                val permission = accessPermissions[family]
                val owner = activity
                if (permission == null || owner == null || !foreground || accessResult != null) {
                    result.error("ACCESS_UNAVAILABLE", "Access request unavailable or already pending.", null)
                    return
                }
                if (context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) {
                    result.success(null); return
                }
                context.getSharedPreferences("sensor_access", Context.MODE_PRIVATE).edit().putBoolean(family, true).apply()
                accessResult = result
                try {
                    owner.requestPermissions(arrayOf(permission), 7349)
                } catch (_: RuntimeException) {
                    accessResult = null
                    result.error("ACCESS_INTERRUPTED", "Permission request could not be opened.", null)
                }
            }
            "stop" -> { stop(); result.success(null) }
            "start" -> {
                val id = call.argument<Int>("session")
                val requested = call.argument<List<String>>("families")
                if (id == null || id <= 0 || requested == null ||
                    requested.size > families.size || requested.toSet().size != requested.size ||
                    !families.containsAll(requested) || sink == null || activity == null || !foreground) {
                    result.error("INVALID_SENSOR_START", "Invalid request, listener or foreground activity.", null)
                    return
                }
                stop()
                session = id
                active = requested.toSet()
                start()
                result.success(SystemClock.elapsedRealtimeNanos() / 1000)
            }
            else -> result.notImplemented()
        }
    }
    private fun register(type: Int): Boolean {
        val sensor = manager.getDefaultSensor(type) ?: return false
        return manager.registerListener(this, sensor, 20_000, 0)
    }
    private fun start() {
        useFusedGravity = false
        useLinearAcceleration = false
        val generation = session
        if ("location" in active) {
            location.start(onSample = { region, _ ->
                if (session == generation) {
                    // Derived seed transaction time; the fix age was checked separately.
                    emit("regionSeed", listOf(region.seed.toDouble()), SystemClock.elapsedRealtimeNanos(), region.quality)
                }
            }, onFailure = { reason, denied ->
                if (session == generation) fault("location", reason, denied)
            })
        }
        for (family in active) {
            if (family in accessPermissions) continue // Media adapters / one-shot location own capture.
            val type = types[family]
            if (type == null || !register(type)) fault(family, "Sensor unavailable or listener registration failed.")
        }
        if ("accelerometer" in active) {
            useFusedGravity = register(Sensor.TYPE_GRAVITY)
            useLinearAcceleration = register(Sensor.TYPE_LINEAR_ACCELERATION)
        }
        if ("gyroscope" in active && "accelerometer" in active &&
            manager.getDefaultSensor(Sensor.TYPE_GYROSCOPE) != null) {
            // Game rotation vector deliberately avoids magnetic drift corrections.
            // Compass features separately require the actual magnetic-field stream.
            register(Sensor.TYPE_GAME_ROTATION_VECTOR)
        }
    }
    @Suppress("DEPRECATION")
    private fun emit(kind: String, values: List<Double>, timestamp: Long, quality: Int = 1000) {
        if (session == 0) return
        sink?.success(mapOf("session" to session, "kind" to kind, "values" to values,
            "timestampUs" to timestamp / 1000, "quality" to quality,
            "quarterTurns" to ScreenRotation.quarterTurns(
                activity?.windowManager?.defaultDisplay?.rotation ?: 0)))
    }
    private fun fault(family: String, reason: String, denied: Boolean = false) {
        sink?.success(mapOf("fault" to true, "session" to session, "family" to family,
            "reason" to reason, "denied" to denied))
    }
    override fun onSensorChanged(event: SensorEvent) {
        if (session == 0) return
        val type = event.sensor.type
        val previous = lastSent[type]
        // Preserve change-only events; bound continuous event traffic to 50 Hz.
        if (type != Sensor.TYPE_PROXIMITY && type != Sensor.TYPE_LIGHT && type != Sensor.TYPE_PRESSURE &&
            previous != null && event.timestamp - previous < 18_000_000) return
        lastSent[type] = event.timestamp
        val v = event.values
        val vector = { List(3) { v[it].toDouble() } }
        when (type) {
            Sensor.TYPE_ACCELEROMETER -> {
                val old = gravity
                val g = FloatArray(3) { if (old == null) v[it] else old[it] * 0.9f + v[it] * 0.1f }
                gravity = g
                if (!useFusedGravity) emit("gravity", List(3) { -g[it].toDouble() / SensorManager.GRAVITY_EARTH }, event.timestamp, 600)
                if (!useLinearAcceleration) emit("acceleration", List(3) { (v[it] - g[it]).toDouble() }, event.timestamp, 600)
            }
            Sensor.TYPE_GRAVITY -> emit("gravity", List(3) { -v[it].toDouble() / SensorManager.GRAVITY_EARTH }, event.timestamp)
            Sensor.TYPE_LINEAR_ACCELERATION -> emit("acceleration", vector(), event.timestamp)
            Sensor.TYPE_GYROSCOPE -> emit("rotationRate", vector(), event.timestamp)
            Sensor.TYPE_GAME_ROTATION_VECTOR -> {
                val quaternion = FloatArray(4)
                SensorManager.getQuaternionFromVector(quaternion, v) // w,x,y,z -> x,y,z,w
                emit("attitude", listOf(quaternion[1], quaternion[2], quaternion[3], quaternion[0]).map { it.toDouble() }, event.timestamp)
            }
            Sensor.TYPE_MAGNETIC_FIELD -> {
                val quality = when (event.accuracy) {
                    SensorManager.SENSOR_STATUS_ACCURACY_HIGH -> 1000
                    SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM -> 650
                    SensorManager.SENSOR_STATUS_ACCURACY_LOW -> 250
                    else -> 0
                }
                emit("magneticField", vector(), event.timestamp, quality)
            }
            Sensor.TYPE_PRESSURE -> emit("pressure", listOf(v[0].toDouble()), event.timestamp)
            Sensor.TYPE_LIGHT -> emit("illuminance", listOf(v[0].toDouble()), event.timestamp)
            Sensor.TYPE_PROXIMITY -> emit("proximity", listOf(if (v[0] < event.sensor.maximumRange && v[0] < 5.0f) 1.0 else 0.0), event.timestamp)
        }
    }
    override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
        if (session > 0 && sensor.type == Sensor.TYPE_MAGNETIC_FIELD && accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE) {
            fault("magnetometer", "Magnetic calibration or interference requires attention.")
        }
    }
    private fun stop() {
        session = 0
        location.stop()
        manager.unregisterListener(this)
        active = emptySet()
        lastSent.clear()
        gravity = null
    }
    override fun onListen(arguments: Any?, eventSink: EventChannel.EventSink) { sink = eventSink }
    override fun onCancel(arguments: Any?) { stop(); sink = null }
    override fun onAttachedToActivity(binding: ActivityPluginBinding) {
        activityBinding = binding
        binding.addRequestPermissionsResultListener(this)
        activity = binding.activity
        binding.activity.application.registerActivityLifecycleCallbacks(this)
    }
    override fun onDetachedFromActivity() {
        foreground = false
        activityBinding?.removeRequestPermissionsResultListener(this)
        activityBinding = null
        accessResult?.error("ACCESS_INTERRUPTED", "Activity detached during access request.", null)
        accessResult = null
        stop()
        activity?.application?.unregisterActivityLifecycleCallbacks(this)
        activity = null
    }
    override fun onDetachedFromActivityForConfigChanges() = onDetachedFromActivity()
    override fun onReattachedToActivityForConfigChanges(binding: ActivityPluginBinding) = onAttachedToActivity(binding)
    override fun onActivityPaused(target: Activity) {
        if (target == activity) {
            foreground = false
            for (family in active) fault(family, "App inactive. Start again when ready.")
            stop()
        }
    }
    override fun onActivityCreated(target: Activity, state: Bundle?) {}
    override fun onActivityStarted(target: Activity) {}
    override fun onActivityResumed(target: Activity) { if (target == activity) foreground = true }
    override fun onActivityStopped(target: Activity) {}
    override fun onActivitySaveInstanceState(target: Activity, state: Bundle) {}
    override fun onActivityDestroyed(target: Activity) { if (target == activity) stop() }
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray): Boolean {
        if (requestCode != 7349) return false
        accessResult?.success(null)
        accessResult = null
        return true
    }
}
