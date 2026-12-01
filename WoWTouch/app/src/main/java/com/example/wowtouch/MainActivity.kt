package com.example.wowtouch

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle

class MainActivity : Activity() {

    private val url = "https://play.shadopan.com"
    private val browsers = listOf("org.mozilla.firefox", "org.mozilla.firefox_beta", "org.mozilla.fenix")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val launched = browsers.any { pkg ->
            try {
                startActivity(
                    Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        .setPackage(pkg)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
                true
            } catch (e: ActivityNotFoundException) {
                false
            }
        }

        // Si no hay Firefox instalado, abre su página en Play Store
        if (!launched) {
            startActivity(
                Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=org.mozilla.firefox")
                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }
        finish()
    }
}
