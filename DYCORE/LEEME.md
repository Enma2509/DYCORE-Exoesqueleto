# Dycore — App + ESP32 para mover el exoesqueleto por Bluetooth

```
DycoreApp/
├── firmware/            ← programa del ESP32 (se carga con VS Code + PlatformIO)
│   ├── platformio.ini
│   └── src/main.cpp
├── android/             ← app Android (se compila con Android Studio)
│   └── app/src/main/
│       ├── java/com/dycore/exo/MainActivity.java   ← Bluetooth
│       └── assets/www/                             ← pantallas (HTML/CSS/JS)
└── .github/workflows/   ← opcional: compilar el APK en GitHub sin instalar nada
```

**Qué hace la app:** buscar y conectar el ESP32 por Bluetooth · 5 movimientos de terapia (MOV-01 a MOV-05)
con recorrido, duración, repeticiones, series y descanso · control manual con deslizador · calibración del
recorrido · pacientes · historial de sesiones · botón **DETENER** siempre visible.

---

## 1. Conexiones

```
 Fuente 5–6 V (solo para el servo, ≥ 2 A)
   (+) ─────────────────────── rojo   MG945
   (−) ───────┬─────────────── marrón MG945
              │
 ESP32  GND ──┘   ← las tierras SIEMPRE unidas
 ESP32  GPIO18 ─────────────── naranja (señal) MG945
 ESP32  USB  ← alimentado por el PC o un cargador
```

- **No** alimentes el servo desde el pin 5V/VIN del ESP32: el servo pide picos de corriente y reinicia la placa.
- Para usar otro pin, cambia `SERVO_PIN` al inicio de `firmware/src/main.cpp`.

---

## 2. Cargar el programa en el ESP32

1. VS Code → Extensiones (`Ctrl+Shift+X`) → instala **PlatformIO IDE** → reinicia VS Code.
2. `Archivo > Abrir carpeta…` → elige **`DycoreApp/firmware`**.
   La primera vez PlatformIO descarga lo necesario para el ESP32; tarda unos minutos.
3. Conecta el ESP32 por USB (con un cable de datos).
4. En la barra azul de abajo: **✓** (compilar) y luego **→** (cargar).
   - Si se queda en `Connecting....`, mantén pulsado el botón **BOOT** del ESP32 hasta que empiece a cargar.
   - Si no aparece ningún puerto COM, instala el driver **CP210x** (Silicon Labs) o **CH340**, según tu placa.
5. Pulsa el **enchufe** (Serial Monitor). Debe aparecer:
   ```
   Bluetooth listo: Dycore-XXXX
   Dycore dycore-1.0 | servo en GPIO18 | calibracion abierto=1000 us cerrado=2000 us velocidad=1000
   ```

**Prueba sin la app:** en el Serial Monitor escribe estas órdenes y pulsa Enter:

| Orden | Qué hace |
|---|---|
| `M 500` | mueve el servo a la mitad (0 = abierto, 1000 = cerrado) |
| `S` | DETENER: para y suelta el servo |
| `R 1 900 6000 5 2 10000` | MOV-01, recorrido 90 %, 6 s por repetición, 5 repeticiones, 2 series, 10 s de descanso |
| `U 1500` | pulso directo de 1500 µs (para calibrar) |
| `C 1000 2000 1000` | guarda la calibración: abierto, cerrado (µs) y velocidad |
| `I` | muestra la información |

---

## 3. Obtener el APK

### Opción A — Android Studio (en tu PC)
1. Descarga e instala **Android Studio** desde la página oficial de Android (developer.android.com/studio).
2. `Open` → elige la carpeta **`DycoreApp/android`** (no la carpeta DycoreApp entera).
3. Espera a que termine la sincronización (barra de abajo). La primera vez descarga varias cosas.
   Si ofrece actualizar el «Android Gradle Plugin», acepta.
4. Menú **Build > Build App Bundle(s) / APK(s) > Build APK(s)**.
5. Al terminar, pulsa **locate**. El archivo es:
   `DycoreApp/android/app/build/outputs/apk/debug/app-debug.apk`

### Opción B — GitHub (sin instalar nada)
1. Crea un repositorio en GitHub y sube el contenido de `DycoreApp` (incluida la carpeta `.github`).
2. Pestaña **Actions** → «Compilar APK» se ejecuta solo (o pulsa *Run workflow*).
3. Cuando termine (unos 5 min), entra en la ejecución y descarga **dycore-apk** en *Artifacts*. Dentro está el APK.

### Instalar en el teléfono
Copia `app-debug.apk` al teléfono (cable, Drive, WhatsApp…), ábrelo y acepta «Instalar apps de origen
desconocido» cuando Android lo pida. Requiere **Android 8.0 o superior** con Bluetooth.

---

## 4. Usar la app

1. **Dispositivo → Buscar exoesqueleto** → acepta el permiso «Dispositivos cercanos» (en Android 11 o anterior:
   Ubicación, y tenerla activada) → toca **Dycore-XXXX**.
2. **Calibración** (la primera vez, **sin la mano**):
   ajusta *Abierto* con −10/+10 y **Probar** hasta que el mecanismo quede abierto sin forzar; igual con *Cerrado*;
   **Guardar calibración**. Se guarda en el ESP32 y no hay que repetirla.
3. **Manual:** mueve el deslizador o usa Abrir / 25 % / 50 % / 75 % / Cerrar.
4. **Pacientes:** crea pacientes y selecciona uno (opcional).
5. **Terapia:** elige el movimiento, ajusta los parámetros y pulsa **Iniciar movimiento**.
   El ESP32 ejecuta la trayectoria; la app muestra serie, repetición, tiempo restante y posición.
6. **Historial:** cada sesión queda registrada como *Completada*, *Detenida* o *Interrumpida*.

---

## 5. Seguridad incluida

| Protección | Dónde |
|---|---|
| Al encender, el ESP32 **no** manda pulsos (el servo no se mueve solo) | firmware |
| Velocidad limitada: el servo nunca salta de golpe | firmware |
| El recorrido nunca sale de la calibración (abierto ↔ cerrado); pulsos siempre entre 500 y 2500 µs | firmware |
| Latido cada 300 ms: si la app deja de responder 1,5 s → se detiene y suelta el servo | firmware + app |
| Se corta el Bluetooth → se detiene | firmware |
| La app pasa a segundo plano o se cierra → manda DETENER y desconecta | app |
| Botón **DETENER** siempre visible mientras hay conexión | app |
| Pantalla encendida mientras hay conexión | app |

> El servo de modelismo no limita la fuerza. Haz las primeras pruebas sin mano, con el recorrido reducido,
> y ten siempre a mano la forma de cortar la fuente del servo.

---

## 6. Qué se tomó de los zips y qué se quitó

**Se mantuvo:** los 5 movimientos con las mismas curvas y límites (`packages/core/src/movements.ts`), la
máquina de estados del ESP32 (preparar → ejecutar → descanso → fin, y DETENER), el latido de seguridad, la
calibración guardada en el ESP32, la correspondencia de parámetros (recorrido ×1000, tiempos en ms), los
colores y el logo de Dycore, pacientes e historial.

**Se quitó (no hacía falta para controlar el servo):** la API en Python, la web de escritorio, la app
PySide6, el firmware antiguo por WiFi/MQTT, la adquisición EMG, las claves HMAC de 64 caracteres, los
bloqueos de carga del firmware (`no_upload.py`) y de compilación (`ACTUATION_BUILD = false`), y React/Capacitor
(la interfaz ahora es HTML sin paso de compilación, y Android Studio basta para generar el APK).

---

## 7. Problemas comunes

| Problema | Solución |
|---|---|
| La app no encuentra «Dycore-XXXX» | ¿Cargaste el firmware? Mira el Serial Monitor. Acércate. En Android ≤ 11 activa la Ubicación. Desconecta otras apps de Bluetooth (p. ej. nRF Connect) |
| «No se pudo conectar (código 133)» | Error típico de Android: reinicia el ESP32 (botón EN) y vuelve a intentarlo |
| El ESP32 se reinicia al mover el servo | El servo está alimentado desde el ESP32 o la fuente es débil: usa fuente aparte y une las tierras |
| El servo vibra o hace ruido en los extremos | Está empujando contra un tope: recalibra con un margen |
| Se mueve al revés | Intercambia los valores de *Abierto* y *Cerrado* en la calibración |
| Android Studio da error de Gradle/Java | `File > Settings > Build, Execution, Deployment > Build Tools > Gradle` → *Gradle JDK*: elige la JDK incluida en Android Studio (versión 17 o 21) |

**Probar la interfaz sin teléfono:** abre `android/app/src/main/assets/www/index.html` en Chrome; funciona con un
ESP32 simulado.
