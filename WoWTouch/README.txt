WoW Touch - cliente liviano (WebView) para play.shadopan.com con controles de escritorio.

COMPILAR
1. Abre la carpeta WoWTouch con Android Studio (Koala o más nuevo, JDK 17).
2. Espera a que termine el Gradle Sync (necesita internet).
3. Build > Build APK(s)  ->  app/build/outputs/apk/debug/app-debug.apk
   (o conecta el teléfono con depuración USB y pulsa Run).

AJUSTES
- URL, User-Agent: app/src/main/java/com/example/wowtouch/MainActivity.kt
- Controles, sensibilidad, posición de botones: app/src/main/assets/overlay.js
