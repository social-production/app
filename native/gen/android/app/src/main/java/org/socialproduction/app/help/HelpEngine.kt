package org.socialproduction.app.help

import android.content.Context
import android.system.Os

/**
 * The app's own code, called without its window (`native/door`, ADR 0183). The window loads the same
 * library; loading it twice does nothing.
 */
object HelpEngine {
    init {
        System.loadLibrary("native_lib")
    }

    private external fun tick(ctx: Context, dataDir: String, limit: Long, free: Long): String

    private external fun rest(dataDir: String)

    /**
     * Help, or go on helping. The answer starts with `helping`, or is `full`, `low`, `starting`,
     * `nothing` or `failed`. The first call may take many seconds: it starts the node.
     */
    fun help(ctx: Context): String {
        makeRoom(ctx)
        return tick(ctx, HelpState.dataDir(ctx).path, HelpState.limit(ctx), HelpState.free(ctx))
    }

    /** The database needs a place for temporary files, and older Androids name none. */
    fun makeRoom(ctx: Context) {
        runCatching { Os.setenv("TMPDIR", ctx.cacheDir.path, true) }
    }

    /** Back to the owner's own things. Without a window the node says goodbye and closes. */
    fun stop(ctx: Context) = rest(HelpState.dataDir(ctx).path)
}
