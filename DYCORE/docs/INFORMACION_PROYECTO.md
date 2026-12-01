# DYCORE — Información completa del proyecto, presentación y código

**Proyecto:** DYCORE — Robotic Hand Exoskeleton for Rehabilitation  
**Institución:** Yachay Tech University  
**Curso / entrega:** Advanced Programming — PROJECT-IIS2026  
**Año:** 2026  
**Integrantes que figuran en el avance:** Enma Lechón y Daniela Santos  
**Estado del documento:** consolidación del material adjunto y de las aclaraciones realizadas en esta conversación, al 30 de noviembre de 2026.

> **REGLA PRIORITARIA PARA EDITAR LA PRESENTACIÓN:** no modificar el diseño de la plantilla, colores, logo de Yachay Tech, nombres, imágenes decorativas, composición, posiciones ni elementos gráficos. Se permite **únicamente corregir o completar el contenido informativo** acordado. No cambiar el APK, los archivos fuente ni el firmware.

## 0. Alcance y fuentes

Este archivo reúne:

1. Las **instrucciones** de `PlantillaModelodeNegocioCANVAS_IIS2026_BIOD.pptx`.
2. El **avance documentado** en `DYCORE_PlantillaCANVAS_IIS2026_BIOD_v2 (1).pptx.pdf` (ocho páginas).
3. La **implementación real** visible en `DycoreApp.zip` (app Android, interfaz web, firmware y manual `LEEME.md`).
4. La **corrección propuesta** de *Tools Used to Develop the App*.
5. Explicaciones de arquitectura, lectura del código, visualización en Android Studio y guiones de exposición.
6. Lo que **no está demostrado** y se debe verificar antes de entregar.

**Diferencia entre fuentes:** el PowerPoint original es una plantilla de instrucciones; el PDF muestra el avance de contenido del equipo; el ZIP permite verificar qué contiene la aplicación entregada. Si la información del avance contradice la implementación actual, se indica la contradicción, sin borrar el antecedente ni presentar funciones antiguas como vigentes.

**Aclaración aportada por el equipo:** el firmware se **cargó al ESP32 con Arduino IDE**. El ZIP incluye también una configuración de **PlatformIO**, y `LEEME.md` explica cómo usarla. Son hechos diferentes: disponer de configuración PlatformIO no demuestra que se haya utilizado para efectuar la carga real.

---

## 1. Instrucciones de la plantilla original

### Diapositiva 1 — Portada

- Universidad, año y nombre del proyecto.
- El diseño institucional debe permanecer intacto.

### Diapositiva 2 — Business Model Canvas

Los nueve bloques requeridos son:

1. Aliados clave (*Key Partners*).
2. Actividades clave (*Key Activities*).
3. Recursos clave (*Key Resources*).
4. Propuesta de valor (*Value Proposition*).
5. Relación con clientes (*Customer Relationships*).
6. Canales (*Channels*).
7. Segmentos de clientes (*Customer Segments*).
8. Estructura de costos (*Cost Structure*).
9. Flujos de ingreso (*Revenue Streams*).

### Diapositiva 3 — Tools Used to Develop the App

La plantilla solicita reportar el **nombre y versión**, cuando estén disponibles, de:

- Lenguaje y framework.
- IDE o editor de código.
- Base de datos y backend.
- Diseño de interfaz (UI).
- Despliegue o distribución.
- Bibliotecas o servicios complementarios.

### Diapositiva 4 — Use of Artificial Intelligence in Development

La **plantilla original** pide:

- Herramientas de IA utilizadas realmente: ChatGPT, Claude, Gemini, Copilot, Cursor u otras, solo si corresponden.
- Para qué se usaron: generación de código, corrección de errores, diseño, explicación, etc.
- Porcentaje aproximado de código generado con IA: 0–25 %, 25–50 %, 50–75 % o más del 75 %.
- **Un prompt real** y su resultado comprobable.
- Si la aplicación usa IA durante la ejecución: sí/no, y cuál API o modelo, si corresponde.

**Pendiente:** no hay evidencia suficiente en los documentos aportados para adjudicar herramientas específicas, porcentajes o prompts al equipo. No inventarlos. En el código del APK actual no se identifica una integración con una API de IA: eso no determina por sí solo cómo se usó IA durante el desarrollo.

### Diapositiva 5 — Use Cases App

- Diagrama de casos de uso adaptado a DYCORE.
- Identificar actor/es, funciones y la relación con el dispositivo.

### Diapositiva 6 — Final Product

- Capturas auténticas de la aplicación funcionando.

### Diapositiva 7 — Short Video

- Video demostrativo del funcionamiento, **máximo tres minutos**.

### Diapositiva 8 — Project on GitHub / Work Deliverables

- Enlace del proyecto en GitHub.
- Código fuente en un formato reproducible (por ejemplo Java, C/C++ y archivos de la interfaz; la plantilla menciona otros lenguajes como ejemplos, no como requisitos para DYCORE).
- Presentación `.pptx`.
- Video de hasta tres minutos.
- Envío de todo en una carpeta, ZIP o RAR, a través del enlace OneDrive facilitado por la asignatura, con nombre y apellido.
- **El código debe poder reproducirse en otra computadora.**

**Diferencia de estructura:** el avance en PDF tiene ocho páginas, pero no desarrolla una diapositiva específica sobre uso de IA y sí incluye una página final de referencias. No deben confundirse los números de página del PDF con los números o títulos de la plantilla original.

---

## 2. Contenido del avance existente, página por página

### Página 1 — Portada

- **PROJECT-IIS2026**.
- **DYCORE — Robotic Hand Exoskeleton for Rehabilitation**.
- **YACHAY TECH UNIVERSITY, 2026**.
- **Enma Lechón · Daniela Santos**.

Mantener nombres, logo, colores y composición original.

### Página 2 — Business Model Canvas: contenido registrado

| Bloque | Información presente en el PDF de avance |
|---|---|
| **Aliados clave** | Fisioterapeutas y clínicas; proveedores de electrónica e impresión 3D. |
| **Actividades clave** | Diseño de la estructura y distribución de componentes; fabricación y adaptación de piezas 3D; cableado del controlador y servomotor; desarrollo de la app; pruebas del mecanismo, programación, calibración y seguridad. |
| **Recursos clave** | Estructura PLA impresa en 3D (armazón dorsal, mecanismos de dedos, anclaje de muñeca); servomotor y engranaje con alimentación de 5–6 V; ESP32; app de control; exoesqueleto modular. |
| **Propuesta de valor** | Exoesqueleto robótico de mano de bajo costo para asistir apertura y cierre; ejercicios repetitivos fuera del horario clínico; construcción ligera/portátil/impresa en 3D; adaptación de tamaño a partir del modelo; rutinas configuradas en la app; seguimiento de repeticiones y actividad. |
| **Relación con clientes** | Capacitación y soporte técnico. |
| **Canales** | Clínicas, demostraciones y venta directa. |
| **Segmentos** | Personas con dificultad para mover la mano después de enfermedad o lesión; personas que requieren ejercicios repetitivos guiados; pacientes posictus; clínicas y centros de rehabilitación. |
| **Estructura de costos** | Costo estimado del dispositivo, fabricación/componentes, desarrollo, validación y soporte. |
| **Flujos de ingreso** | Venta o alquiler del exoesqueleto; suscripción de software y soporte. |

**Advertencias sobre afirmaciones comerciales y clínicas del avance:**

- El PDF menciona un costo estimado de **~USD 1.000** y una comparación con robots hospitalarios de **más de USD 15.000**. No se adjuntan cotizaciones ni desglose de costos que permitan verificar esas cifras. Tratarlas como **estimaciones/hipótesis**, no hechos demostrados.
- La venta, renta y suscripción son **propuestas de modelo de negocio**, no ingresos registrados.
- El prototipo es una **demostración académica**, no un dispositivo médico validado. No afirmar eficacia clínica ni seguridad demostrada en pacientes.
- El PDF incluye la frase relacionada con pacientes que han sufrido un ictus (*“2 of 3; Mehrholz et al., 2018”*), pero conviene verificar en la fuente el desenlace y la población a los que corresponde la cifra antes de reutilizarla.
- El registro de ángulos en la propuesta de valor debe distinguirse de una **medición sensorial real**: en el firmware mostrado la posición se controla/estima mediante comandos PWM y calibración; no se verificó un sensor angular independiente que mida la mano.

### Página 3 — Tools Used to Develop the App: texto del avance previo

El PDF registraba:

- C/C++ embebido en el ESP32, ADC y PWM.
- Python + FastAPI, REST y JSON.
- React, Tailwind CSS, JavaScript y Chart.js para un dashboard web.
- VS Code y PlatformIO.
- Almacenamiento local de la app actual; SQLite, CSV y base de datos en la nube mencionados para una versión anterior.
- GitHub para control de versiones.
- Bluetooth entre aplicación y ESP32.
- ESP32, un servomotor y engranaje con alimentación 5–6 V; estructura PLA.
- Tecnologías de versiones anteriores: varios servomotores, PLA/PETG/TPU y “ESP32/Arduino”.
- FreeCAD y Bambu Studio para diseño/impresión 3D.

**Problema:** esa lista mezclaba el sistema Android **actual**, las herramientas **anteriores** y algunos campos **sin completar**. La versión que se entrega debe separar claramente los contextos; ver sección 3.

### Página 4 — Use Cases App: casos mostrados en el PDF

**Actor:** User.  
**Dispositivo externo:** DYCORE exoskeleton (ESP32 + servomotor).

- Connect to the exoskeleton (Device).
- Register / select a patient (Patients).
- Select routine MOV-01, global open/close (Therapy).
- Set range %, repetition time, repetitions and series.
- Run routine: hand opens and closes.
- Move the exoskeleton manually (Manual).
- Stop the movement (STOP button).
- Review session history (History).

En un recuadro separado, la página añadía:

- Log in with valid credentials.
- Automatic health & safety validation, preventive alert and safe halt.
- Send validated session data to a backend API and store it in a database.
- View angles, repetitions and progress in a web dashboard.

**Corrección necesaria de contenido:** el proyecto Android actual no integra inicio de sesión, FastAPI, base de datos remota ni dashboard React. El ZIP sí contiene limitaciones de parámetros, parada y comprobaciones de comunicación; eso no equivale a una validación automática de la salud del paciente. Si el diagrama ha de describir la entrega actual, se deben quitar o identificar explícitamente como **funciones anteriores/no implementadas** esas cuatro promesas.

### Página 5 — Final Product

El avance presenta capturas de cinco secciones de la app:

1. **Dispositivo:** estado de conexión y botón para buscar el exoesqueleto.
2. **Terapia:** selección y configuración de movimiento, recorrido, duración, repeticiones y series.
3. **Manual:** acceso al movimiento manual tras establecer conexión.
4. **Pacientes:** registro y selección; la captura documenta estado sin pacientes.
5. **Historial:** contador/listado de sesiones; la captura documenta estado inicial sin sesiones.

Las capturas del avance reflejan un estado visual particular, **no pruebas concluyentes de conexión BLE o rehabilitación clínica**.

### Página 6 — Short Video

- Solicitud de un video demostrativo de **máximo tres minutos**.
- El PDF de avance incluye una imagen del montaje físico, con la mano/exoesqueleto, ESP32, servomotor y teléfono.
- La imagen no sustituye al archivo de video exigido en la entrega.

### Página 7 — Project on GitHub

- Enlace del repositorio: **no indicado** en el avance.
- Código fuente.
- Presentación `.pptx`.
- Video de máximo tres minutos.
- Envío por OneDrive en carpeta comprimida identificada con nombres/apellidos.
- Reproducibilidad de código en otra computadora.

### Página 8 — References

Referencias tal como figuran en el avance (revisar detalles bibliográficos antes de entrega formal):

1. Feigin VL, et al. *World Stroke Organization: Global Stroke Fact Sheet 2025*. **International Journal of Stroke**. 2025;20(2):132–144.
2. Mehrholz J, Pohl M, Platz T, Kugler J, Elsner B. *Electromechanical and robot-assisted arm training for improving activities of daily living, arm function, and arm muscle strength after stroke*. **Cochrane Database of Systematic Reviews**. 2018;(9):CD006876.
3. Lang CE, et al. *Observation of amounts of movement practice provided during stroke rehabilitation*. **Archives of Physical Medicine and Rehabilitation**. 2009;90(10):1692–1698.
4. Esposito D, et al. *Design of a 3D-printed hand exoskeleton based on force-myography control for assistance and rehabilitation*. **Machines**. 2022;10(1):57.
5. Araujo RS, et al. *Development of a low-cost EEG-controlled hand exoskeleton 3D printed on textiles*. **Frontiers in Neuroscience**. 2021;15:661569.
6. `[Source for the cost of passive splints and hospital robots]` — **referencia pendiente**, no sustituir por una cita inventada.

---

## 3. Texto corregido para “Tools Used to Develop the App”

> **Versión en inglés, lista para pegar en la diapositiva existente sin cambiar su diseño.** Ajustar la longitud del texto al cuadro existente. Si faltan las versiones exactas de los programas utilizados, no inventarlas.

### Tools Used to Develop the App

**Language & Framework**
- **Java 17 + Android SDK (WebView):** Android application, native integration and Bluetooth communication.
- **HTML, CSS, JavaScript:** app interface, navigation and therapy controls.
- **Embedded C/C++ (Arduino framework):** ESP32 firmware and PWM servomotor control.

**Development Environments**
- **Android Studio + Gradle:** Android project, compilation and APK generation.
- **Arduino IDE:** firmware upload to the ESP32 **(confirmed by the team)**.
- **VS Code / PlatformIO:** development environment documented in the delivered source; do not claim it was used for the actual upload unless confirmed.

**Storage & Backend**
- **localStorage on the phone:** patients, settings and therapy history.
- **No external database or backend server required in the current app.**

**Communication & Deployment**
- **Bluetooth Low Energy (BLE):** communication between Android app and ESP32.
- **Android APK v1.0:** installation on Android 8.0+ devices.
- **GitHub Actions:** APK build workflow included in the repository files; use only as an available option, not as evidence the team executed it.

**Hardware & 3D Design**
- **ESP32 + MG945 servomotor** (independent 5–6 V supply) + 3D-printed PLA exoskeleton.
- **FreeCAD and Bambu Studio:** reported in prior project documentation; specific versions are not documented.

**Previous Prototype (not part of the current APK)**
- React, Tailwind CSS, FastAPI, Chart.js, SQLite/cloud-based components and Wi-Fi/MQTT belong to earlier design/development contexts, **not to the delivered Android application**.

### 3.1. Versión aún más breve (si la diapositiva tiene poco espacio)

- **Languages:** Java 17, HTML, CSS, JavaScript and C/C++ (Arduino framework).
- **IDEs:** Android Studio (Android APK); Arduino IDE (ESP32 firmware upload).
- **Architecture:** Android WebView + Java BLE bridge + ESP32 firmware.
- **Storage:** localStorage (offline; no backend server).
- **Communication:** Bluetooth Low Energy (BLE).
- **Hardware:** ESP32, MG945 servo, 5–6 V external supply and 3D-printed PLA structure.
- **Deployment:** Android APK v1.0 (Android 8.0+).

### 3.2. Decisiones técnicas para evitar confusiones

| Tecnología | ¿Está en el APK/firmware actual? | ¿Cómo explicarla? |
|---|---|---|
| Java 17 | Sí | Código Android nativo, permisos, conexión BLE, puente WebView. |
| HTML, CSS, JavaScript | Sí | Interfaz, pestañas, formularios, lógica, simulación. |
| Android WebView | Sí | Permite mostrar la interfaz web **dentro** de Android. |
| Android SDK | Sí | API Android y BLE/GATT. |
| Gradle | Sí | Sistema de compilación Android. |
| C/C++ + Arduino framework | Sí | Firmware del ESP32. |
| PWM | Sí | Señal de control del servomotor. |
| Bluetooth BLE | Sí | Conexión app–ESP32. |
| `localStorage` | Sí | Guarda pacientes, parámetros e historial localmente. |
| Arduino IDE | Uso declarado por el equipo | Programa que se utilizó para cargar el firmware al ESP32. |
| PlatformIO | Configuración incluida en el ZIP | Alternativa documentada para compilar/cargar firmware; no asumir que se usó. |
| GitHub Actions | Archivo de workflow incluido | Posibilidad de compilar el APK automáticamente, si se configura en un repositorio. |
| FreeCAD / Bambu Studio | Mencionados en el avance | Diseño/modelado/laminado 3D; confirmar versiones y uso concreto. |
| React / Tailwind CSS / Chart.js | No en el APK actual | Tecnologías citadas para un sistema web anterior. |
| FastAPI / REST server | No en el APK actual | Backend del diseño anterior; no necesario para la comunicación BLE directa. |
| SQLite / cloud database | No en el APK actual | Almacenamiento antiguo o proyectado, no el de la app presente. |
| Kotlin / Jetpack Compose | No | Alternativa hipotética para una reimplementación; **no atribuir al proyecto**. |
| ADC para adquisición de sensores | No comprobado en el firmware actual | No reportarlo como función de la entrega si no hay evidencia. |
| API de IA dentro de la app | No identificada | No confundir IA usada para desarrollar con IA ejecutándose en la app. |

---

## 4. Arquitectura real de DYCORE

### 4.1. Vista general

```text
┌─────────────────────────────────────────────────┐
│ TELÉFONO ANDROID                                │
│                                                 │
│  HTML + CSS + JavaScript                        │
│  (pantallas, terapias, pacientes, historial)    │
│                  │                              │
│              Android WebView                    │
│                  │                              │
│  MainActivity.java / puente JavaScript–Java     │
│  (permisos y cliente Bluetooth BLE/GATT)        │
│                  │                              │
│  localStorage (datos almacenados en el teléfono)│
└──────────────────┼──────────────────────────────┘
                   │
                   │ Bluetooth Low Energy (BLE)
                   ▼
┌─────────────────────────────────────────────────┐
│ ESP32: firmware C/C++ con framework Arduino     │
│ Recibe órdenes, valida límites, ejecuta curvas, │
│ genera PWM y transmite estado a la app          │
└──────────────────┬──────────────────────────────┘
                   │ PWM
                   ▼
               MG945 servo
                   │
                   ▼
      Mecanismo del exoesqueleto de mano
```

**Idea clave de exposición:** no se utilizaron todos los lenguajes para hacer lo mismo. HTML/CSS/JavaScript crean y gestionan la interfaz; Java conecta esa interfaz con las API de Android; BLE lleva los mensajes; el firmware C++ ejecuta la lógica de control del ESP32.

### 4.2. Qué significa “aplicación híbrida” en este proyecto

- El APK es una **aplicación Android** compilada con Gradle y Android SDK.
- En lugar de utilizar pantallas Android construidas íntegramente con XML/Compose, `MainActivity.java` carga archivos web locales en una **WebView**.
- Esos archivos residen dentro del propio APK: **no dependen de un sitio web externo**.
- La WebView expone y utiliza un puente JavaScript–Java para acceder a Bluetooth BLE.
- **No está hecha en React ni en Kotlin**; las pantallas actuales utilizan JavaScript sin un framework React.

Código representativo del proyecto (línea principal de carga):

```java
web.loadUrl("file:///android_asset/www/index.html");
```

### 4.3. Ejemplo real: control manual al 50 %

1. El usuario toca **50 %** en la pantalla Manual.
2. `app.js` obtiene el porcentaje (`v = 50`).
3. Calcula el comando textual `M 500` (escala 0–1000).
4. Si se ejecuta como app Android, pasa el comando al puente Java `DycoreNative.send(...)`.
5. `MainActivity.java` lo envía a una característica Bluetooth GATT del ESP32.
6. `main.cpp` interpreta `M <pos>`, valida la posición y actualiza el objetivo del servomotor.
7. El ESP32 comunica estados mediante notificaciones BLE y la pantalla se actualiza.

Fragmento real de `app.js`:

```javascript
case 'goto': {
  const v = Number(t.dataset.v)
  S.manual = v
  const inp = $('#manual')
  if (inp) inp.value = v
  $('#v_manual').textContent = `${v} %`
  return send(`M ${v * 10}`)
}
```

Puente Java del proyecto:

```java
@JavascriptInterface
public void send(String text) {
    main.post(() -> enqueue(text));
}
```

### 4.4. Ejemplo real: iniciar una terapia

La aplicación construye un comando de esta forma:

```text
R <mov> <rec> <durMs> <reps> <series> <descMs>
```

Donde:

- `mov`: identificación del movimiento (1–5).
- `rec`: recorrido escalado a 0–1000.
- `durMs`: duración de una repetición en milisegundos.
- `reps`: repeticiones por serie.
- `series`: número de series.
- `descMs`: descanso entre series en milisegundos.

El ESP32 ejecuta las trayectorias y devuelve información de estado. Los parámetros se preparan en `app.js`; las curvas del movimiento aparecen en `movimientos.js` y en el firmware.

### 4.5. Almacenamiento

La app usa `localStorage` en el motor web integrado; claves presentes en `app.js`:

```text
dy.patients
dy.active
dy.history
dy.params
dy.sel
```

Se almacenan registros de pacientes, paciente activo, historial, parámetros y selección de terapia. No hay servidor FastAPI, PostgreSQL ni sincronización cloud en el APK entregado. En Android se habilita el almacenamiento DOM de WebView.

**No equiparar `localStorage` con un historial clínico verificado o una base de datos hospitalaria.**

---

## 5. Funciones de la aplicación y movimientos

### 5.1. Cinco secciones de la interfaz

| Pestaña | Función documentada |
|---|---|
| **Dispositivo** | Buscar y conectar el ESP32 por BLE; mostrar conexión; acceso a calibración. |
| **Terapia** | Selección de MOV-01 a MOV-05, ajuste de recorrido, tiempo, repeticiones, series y descanso; iniciar sesión. |
| **Manual** | Deslizador de posición y botones de apertura/cierre o posiciones intermedias. |
| **Pacientes** | Añadir y seleccionar pacientes para asociarlos a sesiones. |
| **Historial** | Consultar sesiones registradas, con resultados como completada, detenida o interrumpida. |

El botón **DETENER** se hace visible durante la conexión. El simulador permite explorar la interfaz **sin hardware**, pero no demuestra control físico.

### 5.2. Movimientos definidos en `movimientos.js`

| Código | Nombre real en el código | Descripción | Valores iniciales del archivo |
|---|---|---|---|
| **MOV-01** | Apertura y cierre global | Abrir, cerrar, mantener y volver a abrir. | 90 %; 6 s; 5 repeticiones; 2 series; 10 s descanso. |
| **MOV-02** | Flexión parcial y retorno | Cierre hasta la mitad, breve mantenimiento y retorno. | 100 % del rango configurado; 4 s; 8 repeticiones; 2 series; 10 s descanso. |
| **MOV-03** | Flexión progresiva por etapas | Cierre en tres etapas con pausas y retorno. | 90 %; 9 s; 4 repeticiones; 2 series; 15 s descanso. |
| **MOV-04** | Extensión progresiva por etapas | Apertura por etapas desde una posición cerrada. | 90 %; 9 s; 4 repeticiones; 2 series; 15 s descanso. |
| **MOV-05** | Alternancia de recorrido corto | Oscilaciones de amplitud reducida alrededor de la posición media. | 100 %; 5 s; 6 repeticiones; 2 series; 8 s descanso. |

**Límites declarados para parámetros** (`movimientos.js`): recorrido 10–100 %, duración por repetición 2–20 s, 1–30 repeticiones, 1–10 series, descanso 0–120 s. El firmware también incluye validaciones de estos rangos.

**Interpretación:** son trayectorias preprogramadas de un mecanismo con un servomotor; no implica control independiente de cada articulación ni evaluación médica de cada dedo.

### 5.3. Protecciones documentadas en `LEEME.md` y firmware

- Al encender, el firmware no debe mover automáticamente el servo.
- Parámetros y límites del recorrido validados por el firmware.
- Calibración de extremos guardada en el ESP32 mediante `Preferences`.
- Control del servo con PWM (LEDC), típicamente 50 Hz.
- Mensaje de latido (*heartbeat*) cada 300 ms; si se pierde por aproximadamente 1,5 s, el firmware ordena detener y liberar el servomotor.
- Corte de conexión BLE: acción de parada prevista en la lógica de control.
- Orden `S` de parada y botón DETENER en la aplicación.
- La aplicación contiene manejo de segundo plano/cierre.

**Advertencia:** estas protecciones son medidas implementadas en un prototipo, **no pruebas de seguridad funcional clínica**, y no sustituyen mecanismos físicos de protección, ensayos de fuerza ni supervisión profesional. Un servo de modelismo no limita por sí solo la fuerza aplicada a una mano.

---

## 6. Herramientas y archivos reales del código

### 6.1. Organización del ZIP

```text
DycoreApp/
├── LEEME.md
├── Dycore.apk
├── android/
│   ├── settings.gradle
│   ├── build.gradle
│   ├── gradlew / gradlew.bat
│   └── app/
│       ├── build.gradle
│       └── src/main/
│           ├── AndroidManifest.xml
│           ├── java/com/dycore/exo/MainActivity.java
│           └── assets/www/
│               ├── index.html
│               ├── styles.css
│               ├── app.js
│               ├── movimientos.js
│               └── sim.js
├── firmware/
│   ├── platformio.ini
│   └── src/main.cpp
└── .github/workflows/
    └── compilar-apk.yml
```

### 6.2. Archivos explicados

| Archivo | Para qué sirve | Qué buscar para aprender |
|---|---|---|
| `LEEME.md` | Instrucciones de instalación, uso, comunicación, calibración y seguridad. | Secciones 1–7 del manual. |
| `index.html` | Estructura base de la interfaz y las cinco pestañas. | `id="view"`, `data-tab`, referencias a scripts. |
| `styles.css` | Colores, diseño, controles, composición adaptable al móvil. | `.tabs`, `.stop`. |
| `app.js` | Renderiza pantallas y gestiona conexión, pacientes, acciones, terapias, historial y almacenamiento. | `onAction`, `startRun`, `localStorage`, `send`. |
| `movimientos.js` | Cinco perfiles de movimiento y límites. | `window.MOVS`, `window.LIMITS`. |
| `sim.js` | Simulación para navegador sin ESP32. | `window.DycoreSim`, `handle`. |
| `MainActivity.java` | Actividad Android, WebView, permisos y BLE/GATT. | `web.loadUrl`, `addJavascriptInterface`, `class Bridge`, `BluetoothGatt`. |
| `AndroidManifest.xml` | Permisos de Bluetooth, compatibilidad, actividad inicial. | `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`. |
| `android/app/build.gradle` | Versión del SDK, Java y APK. | `minSdk`, `targetSdk`, `versionName`. |
| `firmware/src/main.cpp` | Control BLE y del servomotor, estados, límites, PWM y calibración. | `SERVO_PIN`, `handleCommand`, `startProgram`. |
| `firmware/platformio.ini` | Configuración PlatformIO, placa ESP32 y framework Arduino. | `board`, `framework`. |
| `.github/workflows/compilar-apk.yml` | Workflow disponible para generar el APK en GitHub Actions. | `assembleDebug`, `upload-artifact`. |

### 6.3. Versiones comprobables en el proyecto

- **Java:** compatibilidad de código Java 17 (`sourceCompatibility`/`targetCompatibility`).
- **Android:** `minSdk 26` = Android 8.0+, `compileSdk 36`, `targetSdk 36`.
- **App:** `versionName "1.0"`, `versionCode 1`.
- **Firmware:** cadena `FW_VERSION = "dycore-1.0"`.
- **ESP32:** entorno PlatformIO `esp32dev`, `framework = arduino`.
- **Arduino IDE:** uso confirmado por el equipo, **versión exacta no proporcionada**.
- **Android Studio, VS Code, FreeCAD, Bambu Studio:** versiones exactas no verificadas con los archivos revisados.

### 6.4. Distinción entre IDE, lenguaje y plataforma

- **Android Studio** = herramienta de desarrollo/compilación de Android.
- **Arduino IDE** = entorno que el equipo utilizó para cargar firmware.
- **Java / JavaScript / C++** = lenguajes de programación.
- **Android SDK / framework Arduino** = APIs y framework utilizados por el programa.
- **WebView** = componente Android que presenta contenido HTML.
- **BLE** = mecanismo de comunicación entre teléfono y ESP32.
- **localStorage** = almacenamiento de datos en el teléfono.
- **ESP32 y MG945** = hardware de control y actuación, no herramientas de desarrollo.

---

## 7. Cómo visualizar y estudiar DYCORE sin modificar el código

### 7.1. Android Studio — experiencia real del APK

1. Extraer `DycoreApp.zip`.
2. Abrir Android Studio → **Open** → seleccionar `DycoreApp/android`.
3. Dejar que Gradle sincronice el proyecto.
4. En **Device Manager**, iniciar un emulador Android compatible o conectar un teléfono real.
5. En la barra superior seleccionar configuración `app` y el dispositivo elegido.
6. Pulsar **Run ▶**: Android Studio construye e instala el APK.
7. Desplegar en el panel Android `app → kotlin+java` para abrir `MainActivity.java` y `app → assets → www` para revisar interfaz y JavaScript.

**Estado mostrado en las capturas de esta conversación:** proyecto DYCORE reconocido, configuración `app` disponible y emulador **ExoRehab API 36** arrancando con el logo de Google. Eso acredita que el entorno estaba abierto y el teléfono virtual iniciándose; **no confirma todavía una ejecución satisfactoria de DYCORE en ese emulador**.

**Detalle importante:** la app está construida con **WebView**, por lo que no aparece como un proyecto de pantallas visuales Kotlin Compose o XML; para verla se debe **ejecutar**. El emulador ayuda a revisar UI, pero la prueba BLE real debe realizarse con teléfono físico y ESP32, con precauciones apropiadas.

### 7.2. VS Code — leer el proyecto completo

1. Abrir la carpeta `DycoreApp` en VS Code.
2. Empezar por `LEEME.md`.
3. Seguir este orden: `index.html` → `styles.css` → `movimientos.js` → `app.js` → `MainActivity.java` → `main.cpp`.
4. Usar `Ctrl+F` para encontrar `goto`, `send`, `startRun`, `BluetoothGatt`, `handleCommand`.

**Regla acordada por el equipo:** estudiar y navegar; **no editar código, diseño ni firmware**.

### 7.3. Chrome — simulador sin hardware

- Abrir `android/app/src/main/assets/www/index.html` en Chrome.
- La lógica web usa `sim.js` fuera del entorno Android para simular un ESP32.
- Se pueden explorar pestañas, parámetros y el dispositivo de demostración `Dycore-DEMO`.
- Pulsar `F12` abre las herramientas de desarrollador.
- La simulación **no controla un servo real** ni valida la conexión BLE física.

### 7.4. Arduino IDE — aclaración del equipo

El equipo **utilizó Arduino IDE para cargar el firmware al ESP32**. El programa entregado está localizado como `firmware/src/main.cpp` y el paquete contiene `platformio.ini`. El manual del ZIP describe una ruta de compilación/carga con VS Code y PlatformIO; no debe confundirse con la experiencia real que ustedes describieron.

Para exponer: **“Utilizamos Android Studio para trabajar con la aplicación Android y Arduino IDE para cargar el programa al ESP32; el firmware está escrito en C/C++ utilizando el framework Arduino.”**

Si se desea demostrar exactamente qué sketch se cargó en Arduino IDE, todavía es útil localizar el `.ino` original o el proyecto/sketch utilizado para esa carga; el `.cpp` del ZIP no demuestra ese paso por sí solo.

---

## 8. Casos de uso: propuesta correcta para el sistema actual

**Actor principal:** Usuario / operador del prototipo.  
**Sistema:** DYCORE Android App.  
**Dispositivo secundario:** ESP32 + servomotor.

| Caso de uso | Implementación actual / nota |
|---|---|
| Buscar exoesqueleto | Sí, exploración BLE en Dispositivo. |
| Conectar y desconectar | Sí, gestión BLE. |
| Calibrar recorrido | Sí, configuración enviada al ESP32. |
| Control manual | Sí, posición solicitada desde la interfaz. |
| Seleccionar movimiento | Sí, MOV-01 a MOV-05. |
| Configurar terapia | Sí, recorrido, duración, repeticiones, series y descanso. |
| Ejecutar rutina | Sí, firmware interpreta y ejecuta programa predefinido. |
| Detener movimiento | Sí, comando STOP y lógica de seguridad implementada. |
| Registrar / elegir paciente | Sí, almacenamiento local. |
| Consultar historial | Sí, historial local de sesiones. |
| Iniciar sesión con credenciales | **No identificado en el APK actual.** |
| Guardar datos en API externa o base de datos cloud | **No presente en la versión actual.** |
| Dashboard web React / Chart.js | **No incluido en el APK actual.** |
| Evaluación automática del estado médico del paciente | **No demostrada por el código aportado.** |

**Nota de terminología:** “STOP” es una **parada ordenada por software**; no presentarlo como un botón de paro de emergencia físico certificado.

---

## 9. Guiones sencillos para la exposición

### 9.1. Guion — herramientas (aprox. 50–70 segundos)

> Para desarrollar DYCORE utilizamos una aplicación Android que combina Java con HTML, CSS y JavaScript. HTML y CSS se encargan de la estructura y la apariencia de las pantallas, mientras que JavaScript gestiona los controles, las terapias, los pacientes y el historial.
>
> La aplicación utiliza Android WebView para mostrar la interfaz. Java actúa como puente con Bluetooth, que permite enviar órdenes directamente al ESP32 sin depender de Internet.
>
> Utilizamos Android Studio para trabajar con el proyecto Android y generar el APK. Para cargar el programa del ESP32 utilizamos Arduino IDE. El firmware está escrito en C++ con el framework Arduino y controla el servomotor mediante PWM.
>
> La información de pacientes y sesiones se almacena localmente en el teléfono. Por eso no necesitamos FastAPI ni una base de datos en la nube para esta versión.

### 9.2. Guion — funcionamiento (aprox. 40–60 segundos)

> Primero la aplicación busca al exoesqueleto por Bluetooth. Después el usuario puede abrir la pestaña Manual o seleccionar una de las cinco terapias. Al iniciar un movimiento, JavaScript prepara una orden con el recorrido y el tiempo; Android la transmite por Bluetooth al ESP32. El ESP32 interpreta la orden y controla el servomotor del exoesqueleto.
>
> También tenemos calibración, registro local de pacientes, historial de sesiones y una función DETENER. Estas funciones forman parte de un prototipo académico y no significan que el dispositivo esté validado clínicamente.

### 9.3. Guion — por qué no React/FastAPI (aprox. 20 segundos)

> En una versión previa se habían considerado React y FastAPI para una plataforma web. Para el APK actual se utilizó una arquitectura más directa: una interfaz web local dentro de Android y Bluetooth BLE para comunicarse con el ESP32. Esto reduce la necesidad de un servidor y permite operar localmente.

### 9.4. Guion para el video (máximo tres minutos)

| Tramo sugerido | Qué mostrar | Qué decir |
|---|---|---|
| 0:00–0:20 | Portada y prototipo | Nombre DYCORE; finalidad académica. |
| 0:20–0:50 | Dispositivo / conexión | Búsqueda y conexión BLE con el ESP32, si funciona en la demostración real. |
| 0:50–1:20 | Terapia | Selección de MOV-01 a MOV-05 y parámetros. |
| 1:20–1:55 | Exoesqueleto en funcionamiento | Movimiento físico solo si se han completado las precauciones y pruebas pertinentes, sin presentar uso clínico. |
| 1:55–2:20 | Manual y DETENER | Función manual y parada demostrada de manera segura. |
| 2:20–2:40 | Pacientes e historial | Pantallas y almacenamiento local. |
| 2:40–3:00 | Resumen técnico | Android + Java/WebView + BLE + ESP32 C++. |

Los tiempos anteriores son **propuesta de guion**, no hechos del video que ya exista.

---

## 10. Preguntas de profesores y respuestas

**¿La aplicación está escrita en Java o JavaScript?**  
En ambos: Java gestiona Android y BLE; HTML/CSS/JavaScript crean la interfaz dentro de WebView.

**¿Usaron React?**  
React aparece mencionado como antecedente de un desarrollo anterior, pero no forma parte del APK Android actual.

**¿Usaron Kotlin?**  
No en la versión entregada. Kotlin/Compose se discutió como alternativa posible, no como tecnología implementada.

**¿Para qué habría servido FastAPI?**  
Para administrar usuarios, sesiones y resultados de forma centralizada en un servidor; no es necesario para controlar localmente el ESP32 mediante BLE.

**¿Por qué usar Java y HTML en Android?**  
Porque WebView permite incluir una interfaz web local en el APK, y Java ofrece el acceso al Bluetooth y las APIs nativas de Android.

**¿Por qué BLE en lugar de Wi-Fi?**  
La arquitectura actual establece una comunicación local entre teléfono y ESP32 sin necesitar un servidor. No presentar una comparación experimental de consumo o latencia que no se haya medido.

**¿Dónde están guardados los pacientes?**  
En `localStorage` dentro de la aplicación del teléfono; no en un servidor remoto.

**¿Arduino IDE y PlatformIO son lo mismo?**  
No. Ambos pueden utilizar el framework Arduino para ESP32, pero son entornos diferentes. El equipo confirmó carga con Arduino IDE; el ZIP dispone además de configuración PlatformIO.

**¿Qué se genera en Android Studio?**  
El APK de Android; el firmware del ESP32 es otro programa distinto.

**¿Qué se puede probar en el emulador?**  
La interfaz y navegación Android; la conexión BLE real con el exoesqueleto se prueba preferentemente en teléfono físico compatible.

**¿Está clínicamente validado?**  
No se ha proporcionado evidencia de validación clínica. Es un prototipo académico.

**¿La app usa inteligencia artificial?**  
No se identifica una API de IA integrada en la aplicación del ZIP. Si el equipo utilizó asistentes de IA para programar, debe documentarlo aparte con herramientas y ejemplos verdaderos.

---

## 11. Entrega y pendientes reales

### 11.1. Material disponible en la conversación

- `DycoreApp.zip`: proyecto fuente y APK.
- `PlantillaModelodeNegocioCANVAS_IIS2026_BIOD.pptx`: plantilla e instrucciones originales.
- `DYCORE_PlantillaCANVAS_IIS2026_BIOD_v2 (1).pptx.pdf`: avance con Canvas, tecnologías, casos de uso, capturas, imagen del prototipo, entregables y bibliografía.
- `DYCORE_Misma_Plantilla_Solo_Contenido.pptx`: versión trabajada en la conversación conservando visualmente la presentación del PDF, con contenido ajustado en Tools.
- Este `.md`: consolidación textual para consulta y corrección **solo de contenido**.

### 11.2. Información pendiente de confirmar (no inventar)

- **Uso de IA:** herramientas reales, porcentaje, prompt y resultado.
- **Repositorio GitHub:** URL y accesibilidad; el archivo de GitHub Actions en el ZIP no establece una URL pública.
- **Video:** archivo final, duración y demostración real.
- **IDE:** versión exacta de Android Studio y Arduino IDE usadas.
- **Diseño 3D:** versiones de FreeCAD/Bambu Studio y evidencias de su uso, si deben reportarse con precisión.
- **Costos:** desglose de componentes y fuentes de los valores comparativos.
- **Resultados:** pruebas físicas reproducibles, límites de seguridad y validación; no confundir captura de pantalla o simulación con ensayo clínico.
- **Diapositiva de IA:** la plantilla la exige, pero el avance en PDF no contiene su desarrollo; resolver **solo contenido**, sin alterar diseño o elementos institucionales.
- **Paginación/plantilla:** el avance conserva textos heredados como `2022` en algunas páginas; verificar si se trata de un pie de plantilla que debe permanecer o de contenido que el equipo desea corregir a `2026`, siempre respetando la estética.
- **Archivo editable del avance:** el PDF del avance permite preservar la apariencia, pero no contiene objetos PowerPoint editables. Si existe su `.pptx` original, sirve para corregir únicamente el texto sin rasterizar las demás diapositivas.

### 11.3. Lista de verificación antes de la entrega

- [ ] Plantilla, colores, logo, nombres, posiciones y decoración intactos.
- [ ] Correcciones exclusivamente en contenido previamente acordado.
- [ ] Canvas formulado como modelo de negocio propuesto, no como resultados comerciales confirmados.
- [ ] Tools corresponde al APK y firmware reales, con Arduino IDE indicado correctamente.
- [ ] Diagrama de casos de uso no promete API, login, dashboard ni evaluación clínica ausentes.
- [ ] Uso de IA documentado solo a partir de información del equipo.
- [ ] Capturas auténticas y legibles.
- [ ] Video de máximo 3 minutos.
- [ ] Repositorio GitHub enlazado.
- [ ] Código fuente y explicación para ejecutarlo en otra computadora.
- [ ] `.pptx`, código, video y archivos requeridos empaquetados según el docente.
- [ ] Bibliografía y costos revisados.

---

## 12. Resumen de una frase para defender el proyecto

**DYCORE es un prototipo académico de exoesqueleto de mano controlado desde una app Android híbrida (Java + WebView con HTML/CSS/JavaScript) que se comunica por Bluetooth BLE con un ESP32 programado en C/C++ mediante el framework Arduino, con control de servomotor, rutinas predefinidas y almacenamiento local en el teléfono.**

**Regla final:** *No rediseñar la presentación ni alterar la aplicación; corregir únicamente el contenido informativo según la implementación real y los datos confirmados por el equipo.*
