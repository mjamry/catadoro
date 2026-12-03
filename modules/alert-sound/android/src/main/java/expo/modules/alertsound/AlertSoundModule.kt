package expo.modules.alertsound

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Alert sounds from the phone (#140): Android's own sound list, a notification channel that plays the
// picked sound (expo-notifications only takes sounds bundled with the app), and a preview of phone sounds.
class AlertSoundModule : Module() {
  private var pendingPick: Promise? = null
  private var preview: Ringtone? = null

  private val context: Context?
    get() = appContext.reactContext

  private val notificationAttributes: AudioAttributes
    get() = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_NOTIFICATION)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

  private fun titleOf(uri: Uri): String {
    val ctx = context ?: return ""
    return try {
      RingtoneManager.getRingtone(ctx, uri)?.getTitle(ctx) ?: ""
    } catch (e: Exception) {
      ""
    }
  }

  private fun stopPreview() {
    try {
      preview?.stop()
    } catch (e: Exception) {
      // Already stopped or released.
    }
    preview = null
  }

  override fun definition() = ModuleDefinition {
    Name("AlertSound")

    // Opens Android's notification sound list. Resolves { uri, title } or null when nothing was picked.
    AsyncFunction("pickSound") { existingUri: String?, title: String, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      stopPreview()
      pendingPick?.resolve(null)
      pendingPick = promise
      val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
        putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_NOTIFICATION)
        // The app's own list already has "phone's default sound" and "silent".
        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, false)
        putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
        putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, title)
        if (!existingUri.isNullOrEmpty()) {
          putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, Uri.parse(existingUri))
        }
      }
      try {
        activity.startActivityForResult(intent, PICK_REQUEST)
      } catch (e: Exception) {
        // No sound picker on this phone.
        pendingPick = null
        promise.resolve(null)
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, payload ->
      if (payload.requestCode != PICK_REQUEST) return@OnActivityResult
      val promise = pendingPick ?: return@OnActivityResult
      pendingPick = null
      @Suppress("DEPRECATION")
      val uri: Uri? = if (payload.resultCode == Activity.RESULT_OK) {
        payload.data?.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
      } else {
        null
      }
      if (uri == null) {
        promise.resolve(null)
      } else {
        promise.resolve(mapOf("uri" to uri.toString(), "title" to titleOf(uri)))
      }
    }

    // Creates (or renames) a high-importance channel that plays the sound at `uri`. False if Android refused.
    Function("createChannel") { id: String, name: String, uri: String, vibrate: Boolean ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@Function true
      val ctx = context ?: return@Function false
      val manager = ctx.getSystemService(NotificationManager::class.java) ?: return@Function false
      try {
        val channel = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH).apply {
          setSound(Uri.parse(uri), notificationAttributes)
          enableVibration(vibrate)
          if (vibrate) vibrationPattern = longArrayOf(0, 255, 255, 255, 0, 250)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
        manager.createNotificationChannel(channel)
        true
      } catch (e: Exception) {
        false
      }
    }

    // Name of a phone sound, or "" if it can't be read (e.g. the file was removed).
    Function("soundTitle") { uri: String ->
      titleOf(Uri.parse(uri))
    }

    // Plays a phone sound once; null plays the phone's default notification sound.
    Function("play") { uri: String? ->
      stopPreview()
      val ctx = context ?: return@Function false
      try {
        val target = if (uri.isNullOrEmpty()) Settings.System.DEFAULT_NOTIFICATION_URI else Uri.parse(uri)
        val ringtone = RingtoneManager.getRingtone(ctx, target) ?: return@Function false
        ringtone.audioAttributes = notificationAttributes
        ringtone.play()
        preview = ringtone
        true
      } catch (e: Exception) {
        false
      }
    }

    Function("stop") {
      stopPreview()
    }

    OnDestroy {
      stopPreview()
    }
  }

  companion object {
    private const val PICK_REQUEST = 41_140
  }
}
