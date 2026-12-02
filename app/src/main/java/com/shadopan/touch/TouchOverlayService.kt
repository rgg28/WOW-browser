package com.shadopan.touch

import android.app.Service
import android.content.Intent
import android.graphics.PixelFormat
import android.os.IBinder
import android.view.Gravity
import android.view.WindowManager
import android.view.MotionEvent
import android.widget.Button
import android.widget.LinearLayout
import android.graphics.Color
import android.graphics.drawable.GradientDrawable

class TouchOverlayService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var controls: LinearLayout

    override fun onCreate() {
        super.onCreate()

        windowManager = getSystemService(WINDOW_SERVICE)
            as WindowManager

        controls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(8, 8, 8, 8)
            background = GradientDrawable().apply {
                setColor(0x990D1725.toInt())
                cornerRadius = 24f
            }
        }

        val buttons = listOf(
            "Ocultar", "L", "R",
            "1", "2", "3", "4",
            "5", "6", "7", "8"
        )

        buttons.forEach { name ->
            val button = Button(this).apply {
                text = name
                textSize = 11f
                setTextColor(Color.WHITE)

                setOnClickListener {
                    when (name) {
                        "Ocultar" -> stopSelf()

                        "L" -> tapCenter(0)
                        "R" -> tapCenter(2)

                        // Los botones numéricos quedan
                        // preparados para la futura entrada
                        // de teclado real.
                    }
                }
            }

            controls.addView(button)
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        }

        windowManager.addView(controls, params)
    }

    private fun tapCenter(button: Int) {
        val service = GameAccessibilityService.instance ?: return

        val x = resources.displayMetrics.widthPixels / 2f
        val y = resources.displayMetrics.heightPixels / 2f

        service.tap(x, y)
    }

    override fun onDestroy() {
        if (::controls.isInitialized) {
            windowManager.removeView(controls)
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
