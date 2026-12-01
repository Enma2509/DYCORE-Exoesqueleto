# Guía práctica para entender el código de DYCORE

Esta guía acompaña al proyecto `DycoreApp` compartido por el equipo. Describe **la aplicación existente**, no una reimplementación con Kotlin, React o FastAPI.

## 1. Abre el código

1. Extrae `DycoreApp.zip` (o el ZIP de código limpio que acompaña a esta guía).
2. Instala Visual Studio Code: <https://code.visualstudio.com/download>.
3. VS Code → **Archivo → Abrir carpeta** → `DycoreApp`.
4. Abre primero `LEEME.md`, y luego las rutas indicadas abajo.

> `Dycore.apk` es el resultado compilado que se instala en un móvil. **No es** donde se edita la lógica. El proyecto editable está en las carpetas `android/` y `firmware/`.

## 2. Estudia los archivos en este orden

| Archivo | Función real | Qué buscar dentro del editor (Ctrl+F) |
|---|---|---|
| `android/app/src/main/assets/www/index.html` | Estructura de la interfaz y pestañas | `id="view"`, `data-tab`, `<script` |
| `android/app/src/main/assets/www/styles.css` | Colores, tarjetas, botones, diseño responsive | `.tabs`, `.stop` |
| `android/app/src/main/assets/www/movimientos.js` | Curvas de MOV-01 a MOV-05 y parámetros | `window.MOVS`, `window.LIMITS` |
| `android/app/src/main/assets/www/app.js` | Lógica, pacientes, terapia, historial y comandos | `startRun`, `sendManual`, `onAction`, `localStorage` |
| `android/app/src/main/assets/www/sim.js` | ESP32 simulado cuando la interfaz se abre en navegador | `window.DycoreSim`, `handle(cmd)` |
| `android/app/src/main/java/com/dycore/exo/MainActivity.java` | Android: WebView, permisos, BLE, puente con JS | `web.loadUrl`, `addJavascriptInterface`, `class Bridge`, `BluetoothGatt` |
| `firmware/src/main.cpp` | ESP32: comandos, movimientos, protección y PWM | `SERVO_PIN`, `handle`, `startProgram`, `startManual`, `HEARTBEAT_TIMEOUT_MS` |
| `android/app/build.gradle` | Configuración de compilación, versión mínima Android | `minSdk`, `targetSdk` |
| `firmware/platformio.ini` | Placa y entorno de compilación del ESP32 | `board`, `framework` |

## 3. Muestra la app sin compilar

Abre `android/app/src/main/assets/www/index.html` directamente con Google Chrome. Si lo abres fuera de Android, `app.js` utiliza `sim.js` en lugar del puente nativo. La aplicación muestra un dispositivo simulado `Dycore-DEMO`; no se conecta a un ESP32 real.

Prueba: **Dispositivo → Buscar exoesqueleto → Dycore-DEMO → Conectar**, luego **Manual** o **Terapia**. En Chrome usa `F12` para abrir DevTools, estudiar `Elements`/`Console`, y ver la página con un tamaño de pantalla de teléfono mediante el icono de dispositivo.

Experimento reversible: en `index.html`, cambia el texto visible `Dispositivo` por `Mi dispositivo`; guarda (`Ctrl+S`) y actualiza Chrome. Esto cambia el HTML local, **no el APK**. Restáuralo cuando termines.

## 4. Sigue una acción desde la pantalla hasta el hardware

**Ejemplo: pulsar el botón 50 % en Control manual.**

1. `index.html` carga `app.js`.
2. `app.js` recibe el clic en el controlador `document.addEventListener('click', ...)` y entra a `onAction(...)` con la acción `goto`.
3. Dentro de `goto`, construye `M 500` a partir del porcentaje `50 * 10`.
4. `app.js` llama a `send(...)`: si se ejecuta dentro de Android, usa `window.DycoreNative.send(...)`; si se ejecuta en Chrome, usa `DycoreSim`.
5. En Android, `MainActivity.java` expone `send(text)` mediante la clase `Bridge` y escribe la orden en la característica Bluetooth GATT del ESP32.
6. El firmware `firmware/src/main.cpp` interpreta `M <pos>` y ajusta el objetivo del servomotor, mediante pulsos PWM y la calibración.
7. El ESP32 envía estados por notificaciones BLE; `MainActivity.java` los pasa a JavaScript a través de `window.onNative(...)` y `app.js` actualiza la pantalla.

**Otro ejemplo: iniciar terapia.** Busca `startRun` en `app.js`. Construye la orden `R <mov> <rec> <durMs> <reps> <series> <descMs>` que el firmware ejecuta. El archivo `movimientos.js` contiene las curvas de las cinco terapias; el firmware contiene las curvas correspondientes.

## 5. Entiende el almacenamiento

En `app.js` busca `const store`, `dy.patients`, `dy.history`, `dy.params`. Se utiliza `localStorage` del motor web que ejecuta la interfaz. No hay un backend FastAPI ni una base de datos PostgreSQL en esta versión del ZIP. En `MainActivity.java`, `setDomStorageEnabled(true)` habilita dicho almacenamiento en WebView.

## 6. Cómo ejecutar la versión Android auténtica

1. Instala Android Studio: <https://developer.android.com/studio>.
2. En Android Studio, selecciona **Open**, y abre específicamente `DycoreApp/android`.
3. Deja que sincronice Gradle (puede necesitar instalar Android SDK y descargar dependencias).
4. Para ver la app real, usa un móvil Android conectado por USB con depuración USB activada y pulsa **Run**. También puedes seleccionar un emulador para inspeccionar la pantalla. **El Bluetooth BLE hacia el ESP32 requiere un móvil real compatible** para la prueba completa.
5. Para generar un APK: menú **Build** → opción de compilación de APK (el nombre exacto depende de la versión). El resultado debug suele aparecer en `android/app/build/outputs/apk/debug/app-debug.apk`.

La app no fue escrita con Kotlin ni Compose: su actividad Android está en `MainActivity.java` y la interfaz en `assets/www/`. Por eso no verás un `MainActivity.kt` ni pantallas Compose.

## 7. Cómo abrir el firmware ESP32

1. En VS Code instala la extensión **PlatformIO IDE**.
2. **Archivo → Abrir carpeta → `DycoreApp/firmware`**.
3. Abre `src/main.cpp` y `platformio.ini`.
4. Sin hardware, solo lee el firmware. Para compilar, PlatformIO instalará el entorno; para cargarlo, conecta el ESP32 por USB y usa **Build** y **Upload**.
5. Cualquier prueba de movimiento físico debe seguir las precauciones del `LEEME.md`, sin colocar primero una mano dentro del exoesqueleto: la implementación no convierte por sí sola al prototipo en dispositivo médico validado.

## 8. Qué decir durante una exposición

> La interfaz de DYCORE está programada con HTML, CSS y JavaScript. Android la muestra en una WebView y una clase escrita en Java conecta esa interfaz con el hardware por Bluetooth Low Energy. El firmware del ESP32 está programado en C++ y recibe las órdenes para controlar el servomotor. Las terapias y pacientes se manejan desde la interfaz, y los datos se guardan localmente en el teléfono. Podemos revisar el código en VS Code, compilar el APK en Android Studio y cargar el firmware usando PlatformIO.

## 9. Preguntas que debes saber responder

- **¿Dónde están las pantallas?** En `index.html`, `styles.css` y el renderizado de `app.js`.
- **¿Por qué HTML dentro de una app Android?** Una WebView integrada en `MainActivity.java` muestra los archivos locales.
- **¿Dónde se conecta Bluetooth?** En `MainActivity.java` con las APIs BLE/GATT de Android.
- **¿Qué hace el ESP32?** Ejecuta C++, interpreta comandos y controla PWM del servo.
- **¿Se usó React, Kotlin o FastAPI en esta versión?** No. El proyecto actual usa Java + WebView/JavaScript + C++ (Arduino para ESP32).
- **¿Dónde está la base de datos?** Se usa almacenamiento local `localStorage`; no hay backend remoto en este ZIP.
- **¿Se puede probar sin hardware?** Sí, con `sim.js`; no verifica una conexión BLE física.
- **¿Qué diferencia hay entre código y APK?** El código se edita en el proyecto; el APK es su compilación instalable.

Fuentes: `LEEME.md` y archivos originales incluidos en `DycoreApp.zip`. No se ha verificado experimentalmente la conexión a un ESP32 físico en esta guía.
