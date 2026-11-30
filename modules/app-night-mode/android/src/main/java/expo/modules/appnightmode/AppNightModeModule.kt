package expo.modules.appnightmode

import android.app.UiModeManager
import android.content.Context
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Saves the app's light/dark choice with Android (#139). Android 12+ keeps it across starts and uses it for
// the splash, which is drawn before any JS runs. Older Android has no such setting: the splash follows the phone.
class AppNightModeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AppNightMode")

    // "light", "dark" or "auto" (follow the phone). Returns false when Android can't store it.
    Function("setAppNightMode") { mode: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function false
      val context = appContext.reactContext ?: return@Function false
      val manager = context.getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
        ?: return@Function false
      val value = when (mode) {
        "light" -> UiModeManager.MODE_NIGHT_NO
        "dark" -> UiModeManager.MODE_NIGHT_YES
        else -> UiModeManager.MODE_NIGHT_AUTO
      }
      manager.setApplicationNightMode(value)
      true
    }
  }
}
