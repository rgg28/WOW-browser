package com.shadopan.touch

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var layout: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        )

        hideSystemUI()
        createInterface()
    }

    private fun createInterface() {

        layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(28, 20, 28, 20)
            setBackgroundColor(0xFF101927.toInt())
        }

        val title = TextView(this).apply {
            text = "SHADOPAN TOUCH 2.0"
            textSize = 26f
            gravity = Gravity.CENTER
            setTextColor(0xFFFFFFFF.toInt())
            setPadding(10, 15, 10, 15)
        }

        val subtitle = TextView(this).apply {
            text = "Controles táctiles para World of Warcraft"
            textSize = 14f
            gravity = Gravity.CENTER
            setTextColor(0xFFB9C8D8.toInt())
        }

        val chromeButton = createButton(
            "1. ABRIR SHADOPAN EN CHROME"
        ) {
            openShadopan()
        }

        val overlayButton = createButton(
            "2. ACTIVAR CONTROLES FLOTANTES"
        ) {
            activateOverlay()
        }

        val keyboardButton = createButton(
            "3. SELECCIONAR TECLADO SHADOPAN"
        ) {
            showKeyboardPicker()
        }

        val accessibilityButton = createButton(
            "4. CONFIGURAR ACCESIBILIDAD"
        ) {
            openAccessibilitySettings()
        }

        val stopButton = createButton(
            "DETENER CONTROLES"
        ) {
            stopService(
                Intent(this, TouchOverlayService::class.java)
            )
            Toast.makeText(
                this,
                "Controles detenidos",
                Toast.LENGTH_SHORT
            ).show()
        }

        layout.addView(title)
        layout.addView(subtitle)

        layout.addView(chromeButton)
        layout.addView(overlayButton)
        layout.addView(keyboardButton)
        layout.addView(accessibilityButton)
        layout.addView(stopButton)

        setContentView(layout)
    }

    private fun createButton(
        label: String,
        action: () -> Unit
    ): Button {

        return Button(this).apply {
            text = label
            textSize = 13f

            setOnClickListener {
                action()
            }

            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                58
            ).apply {
                setMargins(8, 6, 8, 6)
            }
        }
    }

    private fun openShadopan() {

        val url = Uri.parse(
            "https://play.shadopan.com/"
        )

        val chromeIntent = Intent(
            Intent.ACTION_VIEW,
            url
        ).apply {
            setPackage("com.android.chrome")
        }

        try {
            startActivity(chromeIntent)

        } catch (e: Exception) {

            try {
                startActivity(
                    Intent(Intent.ACTION_VIEW, url)
                )

            } catch (error: Exception) {

                Toast.makeText(
                    this,
                    "No se encontró un navegador compatible",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }

    private fun activateOverlay() {

        if (!Settings.canDrawOverlays(this)) {

            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )

            startActivity(intent)

            Toast.makeText(
                this,
                "Autoriza mostrar sobre otras aplicaciones",
                Toast.LENGTH_LONG
            ).show()

            return
        }

        try {
            startService(
                Intent(
                    this,
                    TouchOverlayService::class.java
                )
            )

            Toast.makeText(
                this,
                "Controles activados",
                Toast.LENGTH_SHORT
            ).show()

        } catch (e: Exception) {

            Toast.makeText(
                this,
                "No se pudieron activar los controles",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun showKeyboardPicker() {

        val manager = getSystemService(
            Context.INPUT_METHOD_SERVICE
        ) as InputMethodManager

        manager.showInputMethodPicker()
    }

    private fun openAccessibilitySettings() {

        try {
            startActivity(
                Intent(
                    Settings.ACTION_ACCESSIBILITY_SETTINGS
                )
            )

        } catch (e: Exception) {

            Toast.makeText(
                this,
                "No se pudieron abrir los ajustes de accesibilidad",
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    private fun hideSystemUI() {

        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility =
            (
                View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)

        if (hasFocus) {
            hideSystemUI()
        }
    }
}
