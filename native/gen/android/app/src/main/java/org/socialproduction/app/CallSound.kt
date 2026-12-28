package org.socialproduction.app

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.webkit.JavascriptInterface

/**
 * A call's Speaker button, as `window.SpSound` (`ui/src/lib/holo/callSound.ts`): a page inside an
 * Android app can't pick where sound comes out. Off is the phone's own choice for a call: headphones
 * when they are plugged in, otherwise the earpiece. A call starts that way, as phone calls do.
 */
class CallSound(ctx: Context) {
  private val audio = ctx.applicationContext.getSystemService(AudioManager::class.java)

  /** False when the phone has no loudspeaker for calls, or refuses. */
  @JavascriptInterface
  fun speaker(on: Boolean): Boolean {
    val audio = audio ?: return false
    if (Build.VERSION.SDK_INT < 31) {
      @Suppress("DEPRECATION")
      audio.isSpeakerphoneOn = on
      return true
    }
    if (!on) {
      val ear = device(AudioDeviceInfo.TYPE_WIRED_HEADSET)
        ?: device(AudioDeviceInfo.TYPE_WIRED_HEADPHONES)
        ?: device(AudioDeviceInfo.TYPE_USB_HEADSET)
        ?: device(AudioDeviceInfo.TYPE_BUILTIN_EARPIECE)
      if (ear != null) return audio.setCommunicationDevice(ear)
      audio.clearCommunicationDevice()
      return true
    }
    return device(AudioDeviceInfo.TYPE_BUILTIN_SPEAKER)?.let(audio::setCommunicationDevice) ?: false
  }

  /** The call is over: the phone decides again. */
  @JavascriptInterface
  fun done() {
    if (Build.VERSION.SDK_INT >= 31) audio?.clearCommunicationDevice()
    else {
      @Suppress("DEPRECATION")
      audio?.isSpeakerphoneOn = false
    }
  }

  @androidx.annotation.RequiresApi(31)
  private fun device(type: Int): AudioDeviceInfo? =
    audio?.availableCommunicationDevices?.firstOrNull { it.type == type }
}
