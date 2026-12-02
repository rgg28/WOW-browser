package com.shadopan.touch

import android.inputmethodservice.InputMethodService
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class ShadopanKeyboardService : InputMethodService() {

    private val heldKeys = mutableMapOf<Int, Long>()

    override fun onCreateInputView(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(5, 5, 5, 5)
            setBackgroundColor(Color.rgb(18, 27, 40))
        }

        val title = TextView(this).apply {
            text = "SHADOPAN TOUCH 2.0  |  TECLADO"
            setTextColor(Color.WHITE)
            textSize = 13f
            setPadding(8, 5, 8, 5)
        }

        root.addView(title)

        addRow(root, listOf(
            "W" to KeyEvent.KEYCODE_W,
            "A" to KeyEvent.KEYCODE_A,
            "S" to KeyEvent.KEYCODE_S,
            "D" to KeyEvent.KEYCODE_D
        ), true)

        addRow(root, (1..9).map {
            it.toString() to (KeyEvent.KEYCODE_1 + it - 1)
        } + listOf("0" to KeyEvent.KEYCODE_0), false)

        addRow(root, listOf(
            "SHIFT" to KeyEvent.KEYCODE_SHIFT_LEFT,
            "CTRL" to KeyEvent.KEYCODE_CTRL_LEFT,
            "ALT" to KeyEvent.KEYCODE_ALT_LEFT,
            "SPACE" to KeyEvent.KEYCODE_SPACE
        ), true)

        addRow(root, listOf(
            "TAB" to KeyEvent.KEYCODE_TAB,
            "ESC" to KeyEvent.KEYCODE_ESCAPE,
            "ENTER" to KeyEvent.KEYCODE_ENTER
        ), false)

        return root
    }

    private fun addRow(
        root: LinearLayout,
        keys: List<Pair<String, Int>>,
        hold: Boolean
    ) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }

        keys.forEach { (label, code) ->
            val button = Button(this).apply {
                text = label
                textSize = 12f
                setTextColor(Color.WHITE)
                background = GradientDrawable().apply {
                    setColor(Color.rgb(48, 68, 91))
                    cornerRadius = 12f
                }

                layoutParams = LinearLayout.LayoutParams(
                    0, dp(46), 1f
                ).apply {
                    setMargins(3, 3, 3, 3)
                }

                if (hold) {
                    setOnTouchListener { _, event ->
                        when (event.action) {
                            MotionEvent.ACTION_DOWN -> {
                                sendKeyDown(code)
                                true
                            }

                            MotionEvent.ACTION_UP,
                            MotionEvent.ACTION_CANCEL -> {
                                sendKeyUp(code)
                                true
                            }

                            else -> true
                        }
                    }
                } else {
                    setOnClickListener {
                        sendKeyDown(code)
                        sendKeyUp(code)
                    }
                }
            }

            row.addView(button)
        }

        root.addView(row)
    }

    private fun sendKeyDown(code: Int) {
        if (heldKeys.containsKey(code)) return

        val now = SystemClock.uptimeMillis()
        heldKeys[code] = now

        currentInputConnection?.sendKeyEvent(
            KeyEvent(
                now,
                now,
                KeyEvent.ACTION_DOWN,
                code,
                0
            )
        )
    }

    private fun sendKeyUp(code: Int) {
        val downTime = heldKeys.remove(code) ?: return
        val now = SystemClock.uptimeMillis()

        currentInputConnection?.sendKeyEvent(
            KeyEvent(
                downTime,
                now,
                KeyEvent.ACTION_UP,
                code,
                0
            )
        )
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    override fun onFinishInput() {
        heldKeys.keys.toList().forEach {
            sendKeyUp(it)
        }
        super.onFinishInput()
    }
}
