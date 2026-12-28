package org.socialproduction.app

import android.content.Context
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import androidx.annotation.RequiresApi

/**
 * A call's Speaker button, as `window.SpSound` (`ui/src/lib/holo/callSound.ts`): a page inside an
 * Android app can't pick where sound comes out. Off is what a phone call does: headphones, else a
 * Bluetooth headset, else the earpiece. A call starts that way.
 *
 * The WebView picks an output too, the loudspeaker when it knows of nothing else, as its sound
 * starts and whenever something is plugged in. So this listens during a call and puts it back.
 */
class CallSound(ctx: Context) {
  private val app = ctx.applicationContext
  private val audio = app.getSystemService(AudioManager::class.java)
  private val main = Handler(Looper.getMainLooper())

  /** In a call: what the button says. Null: no call, so the phone decides. */
  private var loud: Boolean? = null

  /** How often the output was put back since a person or a cable last changed something: a headset
   *  that refuses must not make this go round for ever. */
  private var again = 0

  private val plugged = object : AudioDeviceCallback() {
    override fun onAudioDevicesAdded(added: Array<out AudioDeviceInfo>) = changed()

    override fun onAudioDevicesRemoved(removed: Array<out AudioDeviceInfo>) = changed()
  }
  private val moved: Any? = if (Build.VERSION.SDK_INT >= 31) movedListener() else null

  /** False when the phone has no loudspeaker for calls, or refuses. */
  @JavascriptInterface
  @Synchronized
  fun speaker(on: Boolean): Boolean {
    val audio = audio ?: return false
    val before = loud
    loud = on
    again = 0
    if (!apply(audio, on)) {
      loud = before
      return false
    }
    if (before == null) listen(audio)
    return true
  }

  /** The call is over: the phone decides again. */
  @JavascriptInterface
  @Synchronized
  fun done() {
    val audio = audio ?: return
    if (loud == null) return
    loud = null
    audio.unregisterAudioDeviceCallback(plugged)
    if (Build.VERSION.SDK_INT >= 31) {
      audio.removeOnCommunicationDeviceChangedListener(moved as AudioManager.OnCommunicationDeviceChangedListener)
      audio.clearCommunicationDevice()
    } else {
      older(audio, speaker = false, bluetooth = false)
    }
  }

  private fun listen(audio: AudioManager) {
    audio.registerAudioDeviceCallback(plugged, main)
    if (Build.VERSION.SDK_INT >= 31) {
      audio.addOnCommunicationDeviceChangedListener(
        app.mainExecutor, moved as AudioManager.OnCommunicationDeviceChangedListener,
      )
    }
  }

  /** Something was plugged in or out, or a headset came or went. */
  @Synchronized
  private fun changed() {
    again = 0
    val on = loud ?: return
    audio?.let { apply(it, on) }
  }

  @RequiresApi(31)
  private fun movedListener() = AudioManager.OnCommunicationDeviceChangedListener { now -> putBack(now) }

  @RequiresApi(31)
  @Synchronized
  private fun putBack(now: AudioDeviceInfo?) {
    val on = loud ?: return
    val audio = audio ?: return
    if (now?.id == wanted(audio, on)?.id || ++again > MOST) return
    apply(audio, on)
  }

  private fun apply(audio: AudioManager, on: Boolean): Boolean {
    if (Build.VERSION.SDK_INT < 31) {
      val out = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
      val wired = out.any { it.type in WIRED }
      older(audio, on, !on && !wired && out.any { it.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO })
      return true
    }
    val device = wanted(audio, on)
    if (device != null) return runCatching { audio.setCommunicationDevice(device) }.getOrDefault(false)
    if (!on) audio.clearCommunicationDevice()
    return !on
  }

  @RequiresApi(31)
  private fun wanted(audio: AudioManager, on: Boolean): AudioDeviceInfo? {
    val all = audio.availableCommunicationDevices
    val types = if (on) LOUD else WIRED + BLUETOOTH + AudioDeviceInfo.TYPE_BUILTIN_EARPIECE
    return types.firstNotNullOfOrNull { type -> all.firstOrNull { it.type == type } }
  }

  /** Android 11 and before: a headset's own line has to be opened, and closed again. */
  @Suppress("DEPRECATION")
  private fun older(audio: AudioManager, speaker: Boolean, bluetooth: Boolean) {
    if (bluetooth != audio.isBluetoothScoOn) {
      runCatching { if (bluetooth) audio.startBluetoothSco() else audio.stopBluetoothSco() }
      audio.isBluetoothScoOn = bluetooth
    }
    audio.isSpeakerphoneOn = speaker
  }

  private companion object {
    const val MOST = 5
    val LOUD = listOf(AudioDeviceInfo.TYPE_BUILTIN_SPEAKER)
    val WIRED = listOf(
      AudioDeviceInfo.TYPE_WIRED_HEADSET,
      AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
      AudioDeviceInfo.TYPE_USB_HEADSET,
    )

    /** Numbers newer than the oldest Android this runs on are only compared, never looked up. */
    val BLUETOOTH = listOf(
      AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
      AudioDeviceInfo.TYPE_BLE_HEADSET,
      AudioDeviceInfo.TYPE_HEARING_AID,
    )
  }
}
