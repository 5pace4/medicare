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
 * Reads the phone's step counter: a running total of steps since the phone last started, kept by
 * low-power hardware, so it keeps counting with the screen off and costs almost no battery. A
 * workout takes one reading when it starts and one when it ends and subtracts. Nothing is stored
 * or sent here. Without the "Physical activity" permission (Android 10+) the sensor reports
 * nothing, so `read` answers null.
 */
class StepCounterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("StepCounter")

    Function("isAvailable") {
      sensorManager()?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null
    }

    // One reading: listen until the sensor reports its current value, then stop listening. A
    // step counter reports its latest total as soon as it is switched on; if nothing arrives in
    // time (permission missing, sensor stuck) the answer is null.
    AsyncFunction("read") { promise: Promise ->
      val manager = sensorManager()
      val sensor = manager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
      if (manager == null || sensor == null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      val handler = Handler(Looper.getMainLooper())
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
      val registered = manager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_NORMAL)
      if (!registered) {
        finish(null)
      } else {
        handler.postDelayed({ finish(null) }, 2000)
      }
    }
  }

  private fun sensorManager(): SensorManager? =
    appContext.reactContext?.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
}
