package expo.modules.stepcounter

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reads the phone's step counter: a running total of steps since the phone last started. A
 * workout starts watching when it begins and stops when it ends, and takes a reading at the start
 * and the end and subtracts. Watching matters: on some phones the counter only counts, or only
 * reports a fresh value, while something is registered with it, so a single reading at the end
 * would come back unchanged. Nothing is stored or sent here. Without the "Physical activity"
 * permission (Android 10+) the sensor reports nothing, so `read` answers null.
 */
class StepCounterModule : Module() {
  private var watcher: SensorEventListener? = null
  @Volatile private var latest: Double? = null

  override fun definition() = ModuleDefinition {
    Name("StepCounter")

    Function("isAvailable") {
      sensorManager()?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null
    }

    // Keeps the sensor registered, with no batching delay, so values are fresh and counting
    // continues for the whole workout.
    Function("startWatching") {
      val manager = sensorManager()
      val sensor = manager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
      if (manager == null || sensor == null || watcher != null) return@Function null
      val listener = object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
          event.values.firstOrNull()?.let { latest = it.toDouble() }
        }

        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
      }
      if (manager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_NORMAL, 0)) {
        watcher = listener
      }
      null
    }

    Function("stopWatching") {
      watcher?.let { sensorManager()?.unregisterListener(it) }
      watcher = null
      latest = null
      null
    }

    // The current total. While watching this is the newest value seen (waiting a few seconds for
    // the first one); otherwise one reading is taken: listen until the sensor reports, then stop.
    AsyncFunction("read") { promise: Promise ->
      val manager = sensorManager()
      val sensor = manager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
      if (manager == null || sensor == null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      val handler = Handler(Looper.getMainLooper())
      if (watcher != null) {
        val deadline = System.currentTimeMillis() + 4000
        lateinit var check: Runnable
        check = Runnable {
          val value = latest
          if (value != null || System.currentTimeMillis() >= deadline) promise.resolve(value)
          else handler.postDelayed(check, 100)
        }
        check.run()
        return@AsyncFunction
      }
      var done = false
      lateinit var listener: SensorEventListener
      val finish = { value: Double? ->
        if (!done) {
          done = true
          manager.unregisterListener(listener)
          promise.resolve(value)
        }
      }
      listener = object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
          finish(event.values.firstOrNull()?.toDouble())
        }

        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
      }
      val registered = manager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_NORMAL, 0)
      if (!registered) {
        finish(null)
      } else {
        handler.postDelayed({ finish(null) }, 4000)
      }
    }
  }

  private fun sensorManager(): SensorManager? =
    appContext.reactContext?.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
}
