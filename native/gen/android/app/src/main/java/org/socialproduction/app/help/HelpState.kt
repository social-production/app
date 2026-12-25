package org.socialproduction.app.help

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.StatFs
import java.io.File

/** What the person chose, and what the phone says about itself now (ADR 0183). */
object HelpState {
    private const val PREFS = "sp-help"
    private const val WIFI = NetworkCapabilities.TRANSPORT_WIFI
    private const val NOT_METERED = NetworkCapabilities.NET_CAPABILITY_NOT_METERED
    private const val GB = 1024L * 1024 * 1024
    const val SUGGESTED_GB = 5

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun on(ctx: Context): Boolean = prefs(ctx).getBoolean("on", false)

    fun limitGb(ctx: Context): Int = prefs(ctx).getInt("limitGb", SUGGESTED_GB)

    fun choose(ctx: Context, on: Boolean, limitGb: Int) {
        prefs(ctx).edit().putBoolean("on", on).putInt("limitGb", limitGb).apply()
    }

    fun limit(ctx: Context): Long = limitGb(ctx) * GB

    /** Where the app keeps its data; Tauri's `app_data_dir` (its PathPlugin's `getDataDir`). */
    fun dataDir(ctx: Context): File = ctx.dataDir

    fun free(ctx: Context): Long = StatFs(dataDir(ctx).path).availableBytes

    /**
     * On the charger and on Wi-Fi that isn't counted. Android checks this before a job and ends it
     * after; asking too stops within seconds.
     */
    fun mayHelp(ctx: Context): Boolean = plugged(ctx) && onFreeWifi(ctx)

    /** Android would start a job, but not on Wi-Fi: some mobile plans say they don't count either. */
    fun onlyElsewhere(ctx: Context): Boolean =
        plugged(ctx) && has(ctx) { it.hasCapability(NOT_METERED) && !it.hasTransport(WIFI) }

    private fun plugged(ctx: Context): Boolean {
        val battery = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        return (battery?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
    }

    private fun onFreeWifi(ctx: Context): Boolean =
        has(ctx) { it.hasCapability(NOT_METERED) && it.hasTransport(WIFI) }

    /** What is true of the connection in use; a VPN over Wi-Fi is Wi-Fi too. */
    private fun has(ctx: Context, what: (NetworkCapabilities) -> Boolean): Boolean {
        val networks = ctx.getSystemService(ConnectivityManager::class.java) ?: return false
        val now = networks.getNetworkCapabilities(networks.activeNetwork ?: return false)
        return now != null && what(now)
    }
}
