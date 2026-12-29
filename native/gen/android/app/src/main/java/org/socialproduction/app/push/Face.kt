package org.socialproduction.app.push

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Shader
import android.util.Base64

/** The small picture the web app keeps of someone who may call (`services/callFaces.ts`), round. */
object Face {
    fun round(address: String): Bitmap? = runCatching {
        val bytes = Base64.decode(address.substringAfter("base64,", ""), Base64.DEFAULT)
        val square = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return null
        val out = Bitmap.createBitmap(square.width, square.height, Bitmap.Config.ARGB_8888)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        paint.shader = BitmapShader(square, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        val radius = minOf(square.width, square.height) / 2f
        Canvas(out).drawCircle(square.width / 2f, square.height / 2f, radius, paint)
        out
    }.getOrNull()
}
