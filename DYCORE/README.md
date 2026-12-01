# DYCORE — Exoesqueleto robótico de mano para rehabilitación

**Proyecto académico — Yachay Tech University (2026).**

DYCORE integra una aplicación Android y un ESP32 para controlar un exoesqueleto de mano mediante **Bluetooth Low Energy (BLE)**. La app incluye selección de rutinas, control manual, calibración, gestión local de pacientes e historial de sesiones.

> **Prototipo académico, no dispositivo médico validado.** No utilizar como tratamiento clínico sin los controles y validaciones que corresponden.

## Contenido del repositorio

| Ruta | Qué contiene |
|---|---|
| [`android/`](android/) | Código fuente de la aplicación Android: Java, WebView, HTML, CSS y JavaScript |
| [`firmware/`](firmware/) | Firmware del ESP32 escrito en C/C++ usando el framework Arduino; configuración PlatformIO incluida |
| [`Dycore.apk`](Dycore.apk) | APK existente incluido en el proyecto recibido |
| [`presentacion/DYCORE_Presentacion.pptx`](presentacion/DYCORE_Presentacion.pptx) | Presentación del proyecto |
| [`docs/`](docs/) | Avance, guía de estudio, capturas y referencias |
| [`LEEME.md`](LEEME.md) | Manual original: cableado, instalación, comandos, seguridad y pruebas |

## Funcionamiento resumido

Interfaz HTML/CSS/JavaScript → Java (WebView y enlace con Android) → Bluetooth BLE → ESP32 (C++) → servomotor MG945.

Los pacientes y sesiones se almacenan localmente en el teléfono mediante `localStorage`. **La versión actual no utiliza React, FastAPI, un servidor REST ni una base de datos en la nube.**

## Compilar Android (código reproducible)

1. Instala **Android Studio**, Android SDK y la JDK compatible indicada por Gradle (el proyecto utiliza Java 17; configura la JDK de Gradle según la versión del plugin).
2. Abre la carpeta **`android/`** como proyecto, no la raíz del repositorio.
3. Sincroniza Gradle y selecciona la configuración `app`.
4. Ejecuta en un emulador para revisar la interfaz o en un teléfono real para probar Bluetooth BLE.
5. Para generar APK, ejecuta **Build → Build APK(s)** o `cd android && ./gradlew assembleDebug` (Windows: `gradlew.bat assembleDebug`).
6. Resultado habitual: `android/app/build/outputs/apk/debug/app-debug.apk`.

El proyecto conserva el flujo `.github/workflows/compilar-apk.yml`, que puede compilar el APK automáticamente en GitHub Actions. La compilación **no ha sido verificada aquí en una segunda computadora**.

## Firmware ESP32

- Código: [`firmware/src/main.cpp`](firmware/src/main.cpp).
- Configuración de compilación incluida: [`firmware/platformio.ini`](firmware/platformio.ini).
- **El equipo indica que la carga física se realizó con Arduino IDE.** Para reproducir exactamente ese procedimiento, documentar la versión de Arduino IDE, placa/paquete ESP32 y bibliotecas usadas.
- El ZIP original dispone de un proyecto de PlatformIO listo para abrir con VS Code + PlatformIO; no debe confundirse la configuración incluida con la herramienta realmente usada por el equipo.

Consulta `LEEME.md` para el detalle de conexiones, comandos y medidas de seguridad. **Realiza pruebas iniciales sin la mano colocada y con la fuente del servomotor controlada.**

## Capturas y presentación

- [Capturas de la app](docs/imagenes/Capturas_Interfaz_DYCORE.png)
- [Presentación PowerPoint](presentacion/DYCORE_Presentacion.pptx)
- [Información consolidada](docs/INFORMACION_PROYECTO.md)

## Video y entrega

**Pendiente:** incorporar el enlace al video final de demostración (máximo 3 minutos). El archivo de video no estaba entre los adjuntos verificados; no se ha creado uno artificialmente.

Para compartir el proyecto, publica este repositorio, copia su URL real y crea un código QR que apunte a esa URL. La presentación de entrega debe incluir el **enlace real**, no una URL inventada.

## Advertencia de privacidad

Antes de hacer público el repositorio, revisa las capturas y documentos: pueden mostrar nombres de integrantes. No subas datos identificables de pacientes, claves, contraseñas ni configuraciones privadas.
