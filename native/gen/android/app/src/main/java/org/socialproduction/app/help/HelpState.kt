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
     * On the charger and on a connection that isn't counted. Android checks this before a job and
     * ends it after; asking too stops within seconds.
     */
    fun mayHelp(ctx: Context): Boolean = plugged(ctx) && unmetered(ctx)

    private fun plugged(ctx: Context): Boolean {
        val battery = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        return (battery?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
    }

    private fun unmetered(ctx: Context): Boolean {
        val networks = ctx.getSystemService(ConnectivityManager::class.java) ?: return false
        val now = networks.getNetworkCapabilities(networks.activeNetwork ?: return false)
        return now?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) == true
    }
}
