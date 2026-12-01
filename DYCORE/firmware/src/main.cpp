// =====================================================================================================
//  Dycore — firmware del ESP32 para el exoesqueleto de mano (un servo MG945)
//
//  Qué hace:
//    · Se anuncia por Bluetooth (BLE) como "Dycore-XXXX" y recibe órdenes de la app Dycore.
//    · Ejecuta los 5 movimientos de terapia (mismas curvas que la app) con recorrido, duración,
//      repeticiones, series y descanso.
//    · Control manual (posición 0–100 %), calibración del recorrido y prueba de pulsos.
//
//  Seguridad (se mantiene de los proyectos originales):
//    · Al encender NO manda pulsos al servo (queda suelto) hasta recibir una orden.
//    · Límite de velocidad: el servo nunca salta de golpe a una posición.
//    · Recorrido limitado a la calibración (abierto ↔ cerrado), guardada en la memoria del ESP32.
//    · Latido: si la app deja de responder 1,5 s o se corta el Bluetooth, el servo se detiene y se suelta.
//    · DETENER ("S") tiene efecto inmediato en cualquier estado.
//
//  Protocolo (texto, una orden por escritura):  app → ESP32  (característica RX)
//    P                         latido (la app lo manda cada 300 ms)
//    S                         DETENER: para todo y suelta el servo
//    M <pos>                   control manual: ir a pos (0 = abierto … 1000 = cerrado)
//    R <mov> <rec> <durMs> <reps> <series> <descMs>   iniciar movimiento 1–5 (rec en ‰: 100–1000)
//    U <us>                    prueba de calibración: pulso directo en microsegundos (500–2500)
//    C <abiertoUs> <cerradoUs> <velocidad>            guardar calibración (velocidad en ‰/s)
//    I                         pedir información
//
//  ESP32 → app (característica TX, notificaciones):
//    S,<estado>,<pos>,<objetivo>,<mov>,<serie>,<series>,<rep>,<reps>,<transcurridoMs>,<totalMs>
//    I,<firmware>,<abiertoUs>,<cerradoUs>,<velocidad>,<pin>
//    E,<evento>[,<detalle>]     INICIO · FIN · STOP · LATIDO · DESCONEXION · RECHAZADO · CAL_OK
//
//  Estados: 0 libre (sin pulsos) · 1 manual · 2 preparando · 3 ejecutando · 4 descanso
//           5 finalizando · 6 prueba de calibración
//
//  Las mismas órdenes funcionan escribiéndolas en el Monitor Serie (115200, con salto de línea).
// =====================================================================================================

#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>

// ---------------------------------- CONFIGURACIÓN -----------------------------------------------------
static const int SERVO_PIN = 18;  // cable de señal del servo (naranja). Cámbialo aquí si usas otro pin.
static const char* FW_VERSION = "dycore-1.0";

#define SERVICE_UUID "8dce1000-ee25-4236-a534-b5ae17aee28b"
#define RX_UUID      "8dce1001-ee25-4236-a534-b5ae17aee28b"  // app → ESP32 (escritura)
#define TX_UUID      "8dce1002-ee25-4236-a534-b5ae17aee28b"  // ESP32 → app (notificación)

static const int US_ABS_MIN = 500;     // límites absolutos de pulso que nunca se superan
static const int US_ABS_MAX = 2500;
static const uint32_t HEARTBEAT_TIMEOUT_MS = 1500;
static const uint32_t CONTROL_PERIOD_MS = 20;   // 50 Hz, igual que el servo
static const uint32_t STATUS_PERIOD_MS = 100;   // 10 actualizaciones por segundo a la app
static const float RAW_SPEED_US_PER_S = 600.0f; // velocidad en la prueba de calibración
static const int CMD_LEN = 96;

// ---------------------------------- MOVIMIENTOS (mismas curvas que la app) ----------------------------
// Fotogramas clave [fase ‰, posición ‰]: 0 = mano abierta, 1000 = cierre máximo del recorrido.
struct KF { int16_t t; int16_t u; };
static const KF MOV1[] = {{0, 0}, {150, 0}, {450, 1000}, {700, 1000}, {1000, 0}};
static const KF MOV2[] = {{0, 0}, {400, 500}, {600, 500}, {1000, 0}};
static const KF MOV3[] = {{0, 0}, {180, 330}, {300, 330}, {460, 660}, {580, 660}, {740, 1000}, {840, 1000}, {1000, 0}};
static const KF MOV4[] = {{0, 1000}, {180, 660}, {300, 660}, {460, 330}, {580, 330}, {740, 0}, {840, 0}, {1000, 1000}};
static const KF MOV5[] = {{0, 400}, {170, 600}, {330, 400}, {500, 600}, {670, 400}, {830, 600}, {1000, 400}};
struct MovDef { const KF* k; uint8_t n; };
static const MovDef MOVS[5] = {
  {MOV1, sizeof(MOV1) / sizeof(KF)}, {MOV2, sizeof(MOV2) / sizeof(KF)}, {MOV3, sizeof(MOV3) / sizeof(KF)},
  {MOV4, sizeof(MOV4) / sizeof(KF)}, {MOV5, sizeof(MOV5) / sizeof(KF)},
};

// Interpolación suave (smoothstep) entre fotogramas. phase 0–1 → posición 0–1000.
static float shapeAt(const MovDef& m, float phase) {
  float f = constrain(phase, 0.0f, 1.0f) * 1000.0f;
  for (uint8_t i = 1; i < m.n; i++) {
    if (f <= m.k[i].t) {
      float x0 = m.k[i - 1].t, y0 = m.k[i - 1].u, x1 = m.k[i].t, y1 = m.k[i].u;
      float r = (x1 == x0) ? 1.0f : (f - x0) / (x1 - x0);
      r = r * r * (3.0f - 2.0f * r);
      return y0 + (y1 - y0) * r;
    }
  }
  return m.k[m.n - 1].u;
}

// ---------------------------------- ESTADO ------------------------------------------------------------
enum State : uint8_t { LIBRE = 0, MANUAL = 1, PREPARANDO = 2, EJECUTANDO = 3, DESCANSO = 4, FINALIZANDO = 5, PRUEBA = 6 };

struct Calibration { int openUs; int closedUs; int speed; };  // speed en ‰ del recorrido por segundo
struct Program { int mov; int range; long durMs; int reps; int sets; long restMs; };

static Calibration cal = {1000, 2000, 1000};
static Program prog = {0, 0, 0, 0, 0, 0};
static State state = LIBRE;
static float cmdPos = 0;       // posición comandada actual (‰)
static float targetPos = 0;    // posición objetivo (‰)
static float rawUs = 1500;     // prueba de calibración
static float rawTargetUs = 1500;
static bool pwmOn = false;
static uint32_t runStartMs = 0;
static int curSet = 0, curRep = 0;
static long elapsedMs = 0;

static Preferences prefs;
static BLECharacteristic* txChar = nullptr;
static QueueHandle_t cmdQueue;
static volatile bool bleConnected = false;
static volatile bool needAdvertise = false;
static uint32_t disconnectedAt = 0;
static bool controlledByBle = false;  // el latido solo se exige a la app, no al Monitor Serie
static uint32_t lastRxMs = 0;

// ---------------------------------- SALIDA AL SERVO (LEDC, 50 Hz) -------------------------------------
static void pwmAttach() {
  if (pwmOn) return;
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcAttach(SERVO_PIN, 50, 16);
#else
  ledcSetup(0, 50, 16);
  ledcAttachPin(SERVO_PIN, 0);
#endif
  pwmOn = true;
}

static void pwmDetach() {
  if (!pwmOn) return;
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcDetach(SERVO_PIN);
#else
  ledcDetachPin(SERVO_PIN);
#endif
  pinMode(SERVO_PIN, OUTPUT);
  digitalWrite(SERVO_PIN, LOW);
  pwmOn = false;
}

static void writeUs(float us) {
  int v = constrain((int)lroundf(us), US_ABS_MIN, US_ABS_MAX);
  uint32_t duty = (uint32_t)((uint64_t)v * 65535ULL / 20000ULL);
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(SERVO_PIN, duty);
#else
  ledcWrite(0, duty);
#endif
}

static float posToUs(float pos) {
  return cal.openUs + (cal.closedUs - cal.openUs) * constrain(pos, 0.0f, 1000.0f) / 1000.0f;
}

// ---------------------------------- MENSAJES A LA APP -------------------------------------------------
static void sendLine(const char* line) {
  if (bleConnected && txChar) {
    txChar->setValue((uint8_t*)line, strlen(line));
    txChar->notify();
  }
}

static void event(const char* code, const char* detail = nullptr) {
  char buf[64];
  if (detail) snprintf(buf, sizeof buf, "E,%s,%s", code, detail);
  else snprintf(buf, sizeof buf, "E,%s", code);
  sendLine(buf);
  Serial.println(buf);
}

static void sendInfo() {
  char buf[80];
  snprintf(buf, sizeof buf, "I,%s,%d,%d,%d,%d", FW_VERSION, cal.openUs, cal.closedUs, cal.speed, SERVO_PIN);
  sendLine(buf);
  Serial.println(buf);
}

static long totalMs() {
  if (prog.mov == 0) return 0;
  return (long)prog.sets * prog.reps * prog.durMs + (long)(prog.sets - 1) * prog.restMs;
}

static void sendStatus() {
  char buf[96];
  snprintf(buf, sizeof buf, "S,%d,%d,%d,%d,%d,%d,%d,%d,%ld,%ld", (int)state, (int)lroundf(cmdPos), (int)lroundf(targetPos),
           prog.mov, curSet, prog.sets, curRep, prog.reps, elapsedMs, totalMs());
  sendLine(buf);
}

// ---------------------------------- ACCIONES ----------------------------------------------------------
static bool isRunning() { return state == PREPARANDO || state == EJECUTANDO || state == DESCANSO || state == FINALIZANDO; }

// Para todo y deja el servo sin pulsos (suelto).
static void release(const char* reason) {
  bool wasActive = state != LIBRE;
  state = LIBRE;
  pwmDetach();
  targetPos = cmdPos;
  elapsedMs = 0;
  if (wasActive || strcmp(reason, "STOP") == 0) event(reason);
}

static void reject(const char* why) { event("RECHAZADO", why); }

static void startManual(int pos) {
  if (isRunning()) return reject("movimiento_en_curso");
  if (state == PRUEBA) {  // continúa desde el pulso de la prueba, sin saltos
    cmdPos = constrain((rawUs - cal.openUs) * 1000.0f / (cal.closedUs - cal.openUs), 0.0f, 1000.0f);
  }
  targetPos = constrain(pos, 0, 1000);
  if (state == LIBRE) pwmAttach();
  state = MANUAL;
}

static void startProgram(int mov, int range, long durMs, int reps, int sets, long restMs) {
  if (isRunning()) return reject("movimiento_en_curso");
  if (state == PRUEBA) return reject("termina_la_calibracion");
  if (mov < 1 || mov > 5) return reject("movimiento_desconocido");
  if (range < 100 || range > 1000 || durMs < 2000 || durMs > 20000 || reps < 1 || reps > 30 || sets < 1 || sets > 10 ||
      restMs < 0 || restMs > 120000)
    return reject("parametros_invalidos");
  prog = {mov, range, durMs, reps, sets, restMs};
  curSet = 1;
  curRep = 1;
  elapsedMs = 0;
  if (state == LIBRE) pwmAttach();
  state = PREPARANDO;
  event("INICIO");
}

static void startRawTest(int us) {
  if (isRunning()) return reject("movimiento_en_curso");
  if (us < US_ABS_MIN || us > US_ABS_MAX) return reject("pulso_fuera_de_rango");
  if (state != PRUEBA) rawUs = posToUs(cmdPos);  // parte de donde está
  rawTargetUs = us;
  if (state == LIBRE) pwmAttach();
  state = PRUEBA;
}

static void saveCalibration(int openUs, int closedUs, int speed) {
  if (isRunning()) return reject("movimiento_en_curso");
  if (openUs < US_ABS_MIN || openUs > US_ABS_MAX || closedUs < US_ABS_MIN || closedUs > US_ABS_MAX ||
      abs(closedUs - openUs) < 100 || speed < 100 || speed > 1500)
    return reject("calibracion_invalida");
  cal = {openUs, closedUs, speed};
  prefs.putInt("open", openUs);
  prefs.putInt("closed", closedUs);
  prefs.putInt("speed", speed);
  state = LIBRE;  // tras calibrar, el servo queda suelto
  pwmDetach();
  cmdPos = targetPos = 0;
  event("CAL_OK");
  sendInfo();
}

static void handleCommand(char* line, bool fromBle) {
  lastRxMs = millis();
  if (fromBle) controlledByBle = true;
  while (*line == ' ') line++;
  char c = line[0];
  if (c >= 'a' && c <= 'z') c -= 32;
  int a = 0, b = 0, d = 0, e = 0, f = 0, g = 0;
  switch (c) {
    case 'P': break;  // latido
    case 'S': release("STOP"); break;
    case 'I': sendInfo(); break;
    case 'M':
      if (sscanf(line + 1, "%d", &a) == 1) startManual(a); else reject("formato");
      break;
    case 'R':
      if (sscanf(line + 1, "%d %d %d %d %d %d", &a, &b, &d, &e, &f, &g) == 6) startProgram(a, b, d, e, f, g);
      else reject("formato");
      break;
    case 'U':
      if (sscanf(line + 1, "%d", &a) == 1) startRawTest(a); else reject("formato");
      break;
    case 'C':
      if (sscanf(line + 1, "%d %d %d", &a, &b, &d) == 3) saveCalibration(a, b, d); else reject("formato");
      break;
    case 0: break;
    default: reject("orden_desconocida");
  }
}

// ---------------------------------- CONTROL (50 Hz) ---------------------------------------------------
static void rampTo(float target, float dt) {
  float step = cal.speed * dt;
  float diff = target - cmdPos;
  if (diff > step) diff = step;
  if (diff < -step) diff = -step;
  cmdPos = constrain(cmdPos + diff, 0.0f, 1000.0f);
}

static void controlStep(uint32_t now, float dt) {
  if (state == LIBRE) return;

  if (state == PRUEBA) {
    float step = RAW_SPEED_US_PER_S * dt;
    float diff = constrain(rawTargetUs - rawUs, -step, step);
    rawUs += diff;
    writeUs(rawUs);
    return;
  }

  const MovDef& m = MOVS[(prog.mov >= 1 && prog.mov <= 5) ? prog.mov - 1 : 0];

  if (state == PREPARANDO) {
    targetPos = shapeAt(m, 0) * prog.range / 1000.0f;
    if (fabsf(cmdPos - targetPos) <= 5.0f) {
      state = EJECUTANDO;
      runStartMs = now;
    }
  }

  if (state == EJECUTANDO || state == DESCANSO) {
    elapsedMs = (long)(now - runStartMs);
    long t = elapsedMs;
    long block = (long)prog.reps * prog.durMs;
    bool done = true;
    for (int s = 1; s <= prog.sets; s++) {
      if (t < block) {
        int r = t / prog.durMs;
        float phase = (float)(t - (long)r * prog.durMs) / prog.durMs;
        state = EJECUTANDO;
        curSet = s;
        curRep = r + 1;
        targetPos = shapeAt(m, phase) * prog.range / 1000.0f;
        done = false;
        break;
      }
      t -= block;
      if (s < prog.sets) {
        if (t < prog.restMs) {
          state = DESCANSO;
          curSet = s;
          curRep = prog.reps;
          // Descanso con la mano abierta; en los últimos 1,5 s se acerca al inicio de la siguiente serie.
          targetPos = (prog.restMs - t < 1500) ? shapeAt(m, 0) * prog.range / 1000.0f : 0;
          done = false;
          break;
        }
        t -= prog.restMs;
      }
    }
    if (done) {
      state = FINALIZANDO;
      curSet = prog.sets;
      curRep = prog.reps;
      targetPos = 0;
    }
  }

  if (state == FINALIZANDO) {
    targetPos = 0;
    if (cmdPos <= 2.0f) {
      rampTo(0, dt);
      writeUs(posToUs(cmdPos));
      release("FIN");
      return;
    }
  }

  rampTo(targetPos, dt);
  writeUs(posToUs(cmdPos));
}

// ---------------------------------- BLUETOOTH ---------------------------------------------------------
class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer*) {
    bleConnected = true;
    lastRxMs = millis();
  }
  void onDisconnect(BLEServer*) {
    bleConnected = false;
    needAdvertise = true;
    disconnectedAt = millis();
  }
};

class RxCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) {
    auto v = c->getValue();
    char buf[CMD_LEN];
    size_t n = v.length();
    if (n >= (size_t)CMD_LEN) n = CMD_LEN - 1;
    memcpy(buf, v.c_str(), n);
    buf[n] = 0;
    xQueueSend(cmdQueue, buf, 0);
  }
};

static void setupBle() {
  uint64_t mac = ESP.getEfuseMac();
  char name[16];
  snprintf(name, sizeof name, "Dycore-%02X%02X", (uint8_t)(mac >> 32), (uint8_t)(mac >> 40));

  BLEDevice::init(name);
  BLEDevice::setMTU(185);
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new ServerCallbacks());
  BLEService* service = server->createService(SERVICE_UUID);

  BLECharacteristic* rx = service->createCharacteristic(
      RX_UUID, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  rx->setCallbacks(new RxCallbacks());

  txChar = service->createCharacteristic(TX_UUID, BLECharacteristic::PROPERTY_NOTIFY | BLECharacteristic::PROPERTY_READ);
  txChar->addDescriptor(new BLE2902());
  service->start();

  // Anuncio: servicio Dycore en el paquete principal y el nombre en la respuesta al escaneo.
  BLEAdvertising* adv = BLEDevice::getAdvertising();
  BLEAdvertisementData advData;
  advData.setFlags(0x06);
  advData.setCompleteServices(BLEUUID(SERVICE_UUID));
  BLEAdvertisementData scanData;
  scanData.setName(name);
  adv->setAdvertisementData(advData);
  adv->setScanResponseData(scanData);
  BLEDevice::startAdvertising();

  Serial.printf("Bluetooth listo: %s\n", name);
}

// ---------------------------------- PROGRAMA PRINCIPAL ------------------------------------------------
static uint32_t lastControl = 0, lastStatus = 0;
static char serialBuf[CMD_LEN];
static size_t serialLen = 0;

void setup() {
  pinMode(SERVO_PIN, OUTPUT);
  digitalWrite(SERVO_PIN, LOW);  // sin pulsos: el servo no se mueve al encender
  Serial.begin(115200);
  delay(200);

  prefs.begin("dycore", false);
  cal.openUs = prefs.getInt("open", cal.openUs);
  cal.closedUs = prefs.getInt("closed", cal.closedUs);
  cal.speed = prefs.getInt("speed", cal.speed);

  cmdQueue = xQueueCreate(12, CMD_LEN);
  setupBle();

  Serial.printf("Dycore %s | servo en GPIO%d | calibracion abierto=%d us cerrado=%d us velocidad=%d\n", FW_VERSION,
                SERVO_PIN, cal.openUs, cal.closedUs, cal.speed);
  Serial.println("Ordenes: S (detener)  M 500  R 1 900 6000 5 2 10000  U 1500  C 1000 2000 1000  I");
  lastControl = lastStatus = millis();
}

void loop() {
  // Órdenes por Bluetooth
  char buf[CMD_LEN];
  while (xQueueReceive(cmdQueue, buf, 0) == pdTRUE) handleCommand(buf, true);

  // Órdenes por el Monitor Serie
  while (Serial.available()) {
    char ch = (char)Serial.read();
    if (ch == '\n' || ch == '\r') {
      if (serialLen) {
        serialBuf[serialLen] = 0;
        controlledByBle = false;
        handleCommand(serialBuf, false);
        serialLen = 0;
      }
    } else if (serialLen < (size_t)CMD_LEN - 1) {
      serialBuf[serialLen++] = ch;
    }
  }

  uint32_t now = millis();

  // Seguridad: sin latido o sin Bluetooth → detener y soltar
  if (controlledByBle && state != LIBRE) {
    if (!bleConnected) {
      release("DESCONEXION");
    } else if (now - lastRxMs > HEARTBEAT_TIMEOUT_MS) {
      release("LATIDO");
    }
  }

  if (now - lastControl >= CONTROL_PERIOD_MS) {
    float dt = (now - lastControl) / 1000.0f;
    if (dt > 0.1f) dt = 0.1f;
    lastControl = now;
    controlStep(now, dt);
  }

  if (bleConnected && now - lastStatus >= STATUS_PERIOD_MS) {
    lastStatus = now;
    sendStatus();
  }

  if (needAdvertise && now - disconnectedAt > 300) {
    needAdvertise = false;
    BLEDevice::startAdvertising();
  }

  delay(1);
}
