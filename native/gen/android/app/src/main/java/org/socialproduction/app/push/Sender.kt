package org.socialproduction.app.push

import org.json.JSONObject

/**
 * Whose device sent a notice (ADR 0181). A sealed notice proves which device wrote it; the pass
 * inside says which person that device acts for (ADR 0175), signed by the person's own key or by a
 * device they had let in before. The phone checks the signatures itself, since it can't ask the
 * network while the app is closed. The same rules as `pass_proof::check`.
 */
object Sender {
    private const val STEPS_MAX = 8
    private const val KEY = 39
    private const val SIGNATURE = 64

    /** The person behind `from`: its own key without a pass, null if the pass doesn't hold. */
    fun person(from: ByteArray, pass: JSONObject?): ByteArray? {
        if (from.size != KEY) return null
        if (pass == null) return from
        return runCatching { checked(from, pass) }.getOrNull()
    }

    private fun checked(from: ByteArray, pass: JSONObject): ByteArray? {
        val person = Keys.unhex(pass.getString("person"))
        val steps = pass.getJSONArray("steps")
        if (person.size != KEY || steps.length() !in 1..STEPS_MAX) return null
        var signer = person
        for (i in 0 until steps.length()) {
            val step = steps.getJSONObject(i)
            val device = Keys.unhex(step.getString("device"))
            val signature = Keys.unhex(step.getString("signature"))
            if (device.size != KEY || signature.size != SIGNATURE) return null
            val message = "sp-pass/1".toByteArray(Charsets.UTF_8) + person + device
            if (!DeviceKey.verified(signature, message, Keys.core(signer))) return null
            signer = device
        }
        return if (signer.contentEquals(from)) person else null
    }
}
