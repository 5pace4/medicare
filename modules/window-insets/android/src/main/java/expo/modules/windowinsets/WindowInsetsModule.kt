package expo.modules.windowinsets

import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Reports system bar + display cutout insets in dp so the UI can avoid drawing under them
 * (Android 15+ enforces edge-to-edge). Replaces react-native-safe-area-context to keep the app
 * small and free of C++ codegen. JS polls on mount and on window size change.
 */
class WindowInsetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WindowInsets")

    Function("getInsets") {
      val decorView = appContext.currentActivity?.window?.decorView
      val root = decorView?.let { ViewCompat.getRootWindowInsets(it) }
      val bars = root?.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      )
      val density = (appContext.reactContext?.resources?.displayMetrics?.density ?: 1f).toDouble()
      mapOf(
        "top" to (bars?.top ?: 0) / density,
        "bottom" to (bars?.bottom ?: 0) / density,
        "left" to (bars?.left ?: 0) / density,
        "right" to (bars?.right ?: 0) / density,
        // False until the window is attached; JS keeps asking until it is, so a cold start never
        // leaves the UI under the system bars.
        "ready" to (root != null),
      )
    }
  }
}
