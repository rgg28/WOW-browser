package com.shadopan.touch

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.view.Gravity

class MainActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(30, 30, 30, 30)
        }

        val title = TextView(this).apply {
            text = "SHADOPAN TOUCH 2.0"
            textSize = 25f
            gravity = Gravity.CENTER
        }

        val chrome = Button(this).apply {
            text = "ABRIR SHADOPAN EN CHROME"
            setOnClickListener {
                val intent = Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://play.shadopan.com/")
                )
                intent.setPackage("com.android.chrome")

                try {
                    startActivity(intent)
                } catch (e: Exception) {
                    intent.setPackage(null)
                    startActivity(intent)
                }
            }
        }

        val overlay = Button(this).apply {
            text = "ACTIVAR CONTROLES"
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    val intent = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName")
                    )
                    startActivity(intent)
                } else {
                    startService(
                        Intent(
                            this@MainActivity,
                            TouchOverlayService::class.java
                        )
                    )
                }
            }
        }

        layout.addView(title)
        layout.addView(chrome)
        layout.addView(overlay)

        setContentView(layout)
    }
}
