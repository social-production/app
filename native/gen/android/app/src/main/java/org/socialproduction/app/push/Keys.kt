package org.socialproduction.app.push

import android.util.Base64

/** Holochain keys and bytes as the relays and the web app write them. */
object Keys {
    private const val FLAGS = Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING

    fun b64(text: String): ByteArray {
        val clean = text.replace('+', '-').replace('/', '_').trimEnd('=')
        return Base64.decode(clean, FLAGS)
    }

    fun toB64(bytes: ByteArray): String = Base64.encodeToString(bytes, FLAGS)

    /** A key as the web app writes it ("uhCAk…"): its 39 bytes. */
    fun agent(text: String): ByteArray = b64(text.removePrefix("u"))

    /** The 32 bytes of the key itself, without its prefix and network location. */
    fun core(key: ByteArray): ByteArray = key.copyOfRange(3, 35)

    /** Whether a key the web app wrote down is this one. */
    fun same(text: String, key: ByteArray): Boolean =
        runCatching { core(agent(text)).contentEquals(core(key)) }.getOrDefault(false)

    fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it) }

    fun unhex(text: String) =
        ByteArray(text.length / 2) { text.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
}
