package expo.modules.mapdownload

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/**
 * Downloads a country map with Android's own download service. The service keeps going when the
 * person leaves the app or the app is closed, picks up again after a lost connection, and shows
 * its own progress notification, so a 77 MB file does not need the app to stay open. The file is
 * written to the app's private folder on external storage (no storage permission needed), then
 * moved into the app's data folder when it is complete. Nothing but the file itself is fetched.
 */
class MapDownloadModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MapDownload")

    // Starts a download and returns its id, which `query` and `cancel` use.
    Function("start") { url: String, fileName: String, title: String ->
      val target = incoming(fileName)
      target.parentFile?.mkdirs()
      if (target.exists()) target.delete()
      val request = DownloadManager.Request(Uri.parse(url))
        .setTitle(title)
        .setDestinationUri(Uri.fromFile(target))
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
      manager().enqueue(request).toDouble()
    }

    // state: running | waiting (no connection, will retry by itself) | failed | done | missing
    Function("query") { id: Double ->
      val cursor = manager().query(DownloadManager.Query().setFilterById(id.toLong()))
      cursor.use {
        if (!it.moveToFirst()) {
          return@Function mapOf("state" to "missing", "received" to 0.0, "total" to 0.0)
        }
        val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
        val received = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
        val total = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
        val state = when (status) {
          DownloadManager.STATUS_SUCCESSFUL -> "done"
          DownloadManager.STATUS_FAILED -> "failed"
          DownloadManager.STATUS_PAUSED, DownloadManager.STATUS_PENDING -> "waiting"
          else -> "running"
        }
        mapOf("state" to state, "received" to received.toDouble(), "total" to total.toDouble())
      }
    }

    Function("cancel") { id: Double, fileName: String ->
      manager().remove(id.toLong())
      incoming(fileName).delete()
    }

    // Moves the finished file into `destination` (a plain path in the app's data folder).
    Function("finish") { fileName: String, destination: String ->
      val from = incoming(fileName)
      val to = File(destination)
      if (!from.exists()) return@Function false
      to.parentFile?.mkdirs()
      if (to.exists()) to.delete()
      if (!from.renameTo(to)) {
        from.copyTo(to, overwrite = true)
        from.delete()
      }
      to.exists()
    }
  }

  private fun manager(): DownloadManager =
    appContext.reactContext?.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

  private fun incoming(fileName: String): File {
    val context = requireNotNull(appContext.reactContext)
    return File(context.getExternalFilesDir("maps"), fileName)
  }
}
