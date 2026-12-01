package com.dycore.exo;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.BluetoothStatusCodes;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.os.SystemClock;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Dycore: la interfaz es una página web local (assets/www) y esta actividad le da acceso al Bluetooth.
 *
 * Puente JavaScript → Android:  window.DycoreNative.scan() · stopScan() · connect(id) · disconnect() · send(texto)
 * Android → JavaScript:         window.onNative(json) con {type: scan|scanEnd|state|data|error, ...}
 *
 * Seguridad: mientras hay conexión se envía un latido "P" cada 300 ms. Si la app se cierra o pasa a segundo
 * plano se envía DETENER ("S") y se desconecta; el ESP32 además se detiene solo si deja de recibir latidos.
 */
@SuppressLint({"MissingPermission", "SetJavaScriptEnabled"})
public class MainActivity extends Activity {

    private static final UUID SERVICE_UUID = UUID.fromString("8dce1000-ee25-4236-a534-b5ae17aee28b");
    private static final UUID RX_UUID = UUID.fromString("8dce1001-ee25-4236-a534-b5ae17aee28b");
    private static final UUID TX_UUID = UUID.fromString("8dce1002-ee25-4236-a534-b5ae17aee28b");
    private static final UUID CCCD_UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");

    private static final int REQ_PERMISSIONS = 1;
    private static final int REQ_ENABLE_BT = 2;
    private static final long SCAN_TIME_MS = 10000;
    private static final long CONNECT_TIMEOUT_MS = 15000;
    private static final long HEARTBEAT_MS = 300;

    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;

    private BluetoothAdapter adapter;
    private BluetoothLeScanner scanner;
    private boolean scanning = false;
    private final Map<String, BluetoothDevice> found = new HashMap<>();
    private String pendingConnectId = null;
    private boolean pendingScan = false;

    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic rxChar;
    private String connectedName = "";
    private boolean ready = false;

    private final ArrayDeque<String> queue = new ArrayDeque<>();
    private boolean writing = false;
    private long writeStartedAt = 0;

    // ------------------------------------------------------------------------------------------------
    // Ciclo de vida
    // ------------------------------------------------------------------------------------------------

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // Respetar la barra de estado y la de navegación (Android 15+ dibuja la app de borde a borde)
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // pacientes e historial se guardan en el teléfono (localStorage)
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient()); // habilita alert() y confirm()
        web.addJavascriptInterface(new Bridge(), "DycoreNative");
        web.loadUrl("file:///android_asset/www/index.html");

        BluetoothManager bm = (BluetoothManager) getSystemService(BLUETOOTH_SERVICE);
        adapter = bm != null ? bm.getAdapter() : null;

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        web.evaluateJavascript("(window.dycoreBack && window.dycoreBack()) ? 'si' : 'no'", value -> {
            if (!"\"si\"".equals(value)) finish();
        });
    }

    @Override
    protected void onStop() {
        super.onStop();
        // La app dejó de verse: por seguridad se detiene el servo y se desconecta.
        stopScan();
        if (gatt != null) {
            stopAndDisconnect("La app pasó a segundo plano: el servo se detuvo.");
        }
    }

    @Override
    protected void onDestroy() {
        closeGatt();
        WebView w = web;
        web = null;
        if (w != null) w.destroy();
        super.onDestroy();
    }

    // ------------------------------------------------------------------------------------------------
    // Puente con la página web
    // ------------------------------------------------------------------------------------------------

    private class Bridge {
        @JavascriptInterface public boolean isNative() { return true; }
        @JavascriptInterface public void scan() { main.post(MainActivity.this::startScan); }
        @JavascriptInterface public void stopScan() { main.post(MainActivity.this::stopScan); }
        @JavascriptInterface public void connect(String id) { main.post(() -> MainActivity.this.connect(id)); }
        @JavascriptInterface public void disconnect() { main.post(() -> stopAndDisconnect("Desconectado")); }
        @JavascriptInterface public void send(String text) { main.post(() -> enqueue(text)); }
    }

    private void emit(JSONObject o) {
        final String js = "window.onNative && window.onNative(" + JSONObject.quote(o.toString()) + ")";
        main.post(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    private static JSONObject obj(String... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i + 1 < kv.length; i += 2) o.put(kv[i], kv[i + 1]);
        } catch (JSONException ignored) { }
        return o;
    }

    private void emitState(String state, String message) {
        emit(obj("type", "state", "state", state, "message", message, "name", connectedName));
    }

    private void emitError(String message) {
        emit(obj("type", "error", "message", message));
    }

    // ------------------------------------------------------------------------------------------------
    // Permisos y Bluetooth encendido
    // ------------------------------------------------------------------------------------------------

    private String[] neededPermissions() {
        if (Build.VERSION.SDK_INT >= 31) {
            return new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT};
        }
        return new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }

    private boolean hasPermissions() {
        for (String p : neededPermissions()) {
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        }
        return true;
    }

    /** Devuelve true si se puede usar el Bluetooth ya; si no, lo pide y devuelve false. */
    private boolean ensureBluetoothReady() {
        if (adapter == null) {
            emitError("Este teléfono no tiene Bluetooth.");
            return false;
        }
        if (!hasPermissions()) {
            requestPermissions(neededPermissions(), REQ_PERMISSIONS);
            return false;
        }
        if (!adapter.isEnabled()) {
            try {
                startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), REQ_ENABLE_BT);
            } catch (Exception e) {
                emitError("Activa el Bluetooth del teléfono.");
            }
            return false;
        }
        if (Build.VERSION.SDK_INT < 31 && !locationEnabled()) {
            emitError("En Android 11 o anterior hay que activar la Ubicación del teléfono para buscar dispositivos Bluetooth.");
            return false;
        }
        return true;
    }

    private boolean locationEnabled() {
        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) return true;
        if (Build.VERSION.SDK_INT >= 28) return lm.isLocationEnabled();
        return lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_PERMISSIONS) return;
        if (hasPermissions()) {
            resumePending();
        } else {
            clearPending();
            emitError(Build.VERSION.SDK_INT >= 31
                    ? "Sin el permiso «Dispositivos cercanos» la app no puede usar el Bluetooth. Actívalo en Ajustes > Apps > Dycore > Permisos."
                    : "Sin el permiso de Ubicación la app no puede buscar el ESP32. Actívalo en Ajustes > Apps > Dycore > Permisos.");
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_ENABLE_BT) return;
        if (resultCode == RESULT_OK) {
            resumePending();
        } else {
            clearPending();
            emitError("El Bluetooth está desactivado.");
        }
    }

    private void resumePending() {
        if (pendingConnectId != null) {
            String id = pendingConnectId;
            pendingConnectId = null;
            connect(id);
        } else if (pendingScan) {
            pendingScan = false;
            startScan();
        }
    }

    private void clearPending() {
        pendingScan = false;
        pendingConnectId = null;
        emit(obj("type", "scanEnd"));
        if (gatt == null) emitState("desconectado", "");
    }

    // ------------------------------------------------------------------------------------------------
    // Búsqueda
    // ------------------------------------------------------------------------------------------------

    private final Runnable scanTimeout = this::stopScan;

    private void startScan() {
        if (!ensureBluetoothReady()) {
            pendingScan = true;
            return;
        }
        stopScan();
        scanner = adapter.getBluetoothLeScanner();
        if (scanner == null) {
            emitError("No se pudo iniciar la búsqueda Bluetooth.");
            return;
        }
        found.clear();
        ScanSettings settings = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
        try {
            scanner.startScan(null, settings, scanCallback);
        } catch (Exception e) {
            emitError("No se pudo iniciar la búsqueda: " + e.getMessage());
            return;
        }
        scanning = true;
        emit(obj("type", "scanStart"));
        main.postDelayed(scanTimeout, SCAN_TIME_MS);
    }

    private void stopScan() {
        main.removeCallbacks(scanTimeout);
        if (!scanning) return;
        scanning = false;
        try {
            if (scanner != null) scanner.stopScan(scanCallback);
        } catch (Exception ignored) { }
        emit(obj("type", "scanEnd"));
    }

    private final ScanCallback scanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, ScanResult result) {
            BluetoothDevice d = result.getDevice();
            ScanRecord rec = result.getScanRecord();
            String name = rec != null ? rec.getDeviceName() : null;
            if (name == null) {
                try { name = d.getName(); } catch (Exception ignored) { }
            }
            boolean hasService = false;
            if (rec != null) {
                List<ParcelUuid> uuids = rec.getServiceUuids();
                if (uuids != null) {
                    for (ParcelUuid u : uuids) if (SERVICE_UUID.equals(u.getUuid())) hasService = true;
                }
            }
            if (!hasService && (name == null || !name.startsWith("Dycore"))) return;
            final String id = d.getAddress();
            final String shown = name != null ? name : "Dycore";
            final int rssi = result.getRssi();
            main.post(() -> {
                found.put(id, d);
                JSONObject o = obj("type", "scan", "id", id, "name", shown);
                try { o.put("rssi", rssi); } catch (JSONException ignored) { }
                emit(o);
            });
        }

        @Override
        public void onScanFailed(int errorCode) {
            main.post(() -> {
                scanning = false;
                emitError("La búsqueda Bluetooth falló (código " + errorCode + "). Apaga y enciende el Bluetooth.");
                emit(obj("type", "scanEnd"));
            });
        }
    };

    // ------------------------------------------------------------------------------------------------
    // Conexión
    // ------------------------------------------------------------------------------------------------

    private final Runnable connectTimeout = () -> {
        if (!ready && gatt != null) {
            closeGatt();
            emitState("desconectado", "El ESP32 no respondió. Acércate, verifica que esté encendido y vuelve a intentarlo.");
        }
    };

    private void connect(String id) {
        if (!ensureBluetoothReady()) {
            pendingConnectId = id;
            return;
        }
        stopScan();
        closeGatt();
        BluetoothDevice d = found.get(id);
        if (d == null) {
            try {
                d = adapter.getRemoteDevice(id);
            } catch (IllegalArgumentException e) {
                emitState("desconectado", "Dispositivo no válido.");
                return;
            }
        }
        String n = null;
        try { n = d.getName(); } catch (Exception ignored) { }
        connectedName = n != null ? n : "Dycore";
        emitState("conectando", "");
        gatt = d.connectGatt(this, false, gattCallback, BluetoothDevice.TRANSPORT_LE);
        if (gatt == null) {
            emitState("desconectado", "No se pudo iniciar la conexión.");
            return;
        }
        main.postDelayed(connectTimeout, CONNECT_TIMEOUT_MS);
    }

    private void fail(String message) {
        closeGatt();
        emitState("desconectado", message);
    }

    private void closeGatt() {
        main.removeCallbacks(connectTimeout);
        main.removeCallbacks(heartbeat);
        ready = false;
        rxChar = null;
        queue.clear();
        writing = false;
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (gatt != null) {
            try {
                gatt.disconnect();
                gatt.close();
            } catch (Exception ignored) { }
            gatt = null;
        }
    }

    /** Envía DETENER y cierra la conexión un instante después. */
    private void stopAndDisconnect(String message) {
        if (gatt == null) {
            emitState("desconectado", message);
            return;
        }
        if (ready) {
            queue.clear();
            queue.add("S");
            pump();
            final BluetoothGatt g = gatt;
            ready = false;  // no aceptar más órdenes
            main.removeCallbacks(heartbeat);
            main.postDelayed(() -> {
                if (gatt == g) closeGatt();
                emitState("desconectado", message);
            }, 300);
        } else {
            closeGatt();
            emitState("desconectado", message);
        }
    }

    private final BluetoothGattCallback gattCallback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            main.post(() -> {
                if (g != gatt) return;
                if (newState == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) {
                    // Paquetes más grandes para los mensajes de estado; después, descubrir servicios.
                    if (!g.requestMtu(185)) g.discoverServices();
                } else {
                    boolean wasReady = ready;
                    closeGatt();
                    emitState("desconectado", wasReady
                            ? "Se perdió la conexión con el ESP32. El servo se detiene solo."
                            : "No se pudo conectar (código " + status + "). Reinicia el ESP32 y vuelve a intentarlo.");
                }
            });
        }

        @Override
        public void onMtuChanged(BluetoothGatt g, int mtu, int status) {
            main.post(() -> {
                if (g == gatt) g.discoverServices();
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (g != gatt) return;
                BluetoothGattService svc = g.getService(SERVICE_UUID);
                if (svc == null) {
                    fail("Este dispositivo no tiene el programa Dycore. ¿Cargaste el firmware en el ESP32?");
                    return;
                }
                BluetoothGattCharacteristic rx = svc.getCharacteristic(RX_UUID);
                BluetoothGattCharacteristic tx = svc.getCharacteristic(TX_UUID);
                if (rx == null || tx == null) {
                    fail("La versión del firmware del ESP32 no coincide con la app.");
                    return;
                }
                rxChar = rx;
                g.setCharacteristicNotification(tx, true);
                BluetoothGattDescriptor cccd = tx.getDescriptor(CCCD_UUID);
                if (cccd == null) {
                    fail("El ESP32 no permite recibir datos (falta el descriptor 2902).");
                    return;
                }
                boolean ok;
                if (Build.VERSION.SDK_INT >= 33) {
                    ok = g.writeDescriptor(cccd, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) == BluetoothStatusCodes.SUCCESS;
                } else {
                    ok = writeDescriptorLegacy(g, cccd);
                }
                if (!ok) fail("No se pudieron activar los datos del ESP32.");
            });
        }

        @Override
        public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor descriptor, int status) {
            main.post(() -> {
                if (g != gatt) return;
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    fail("No se pudieron activar los datos del ESP32 (código " + status + ").");
                    return;
                }
                main.removeCallbacks(connectTimeout);
                ready = true;
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                emitState("conectado", "");
                enqueue("I");
                main.postDelayed(heartbeat, HEARTBEAT_MS);
            });
        }

        @Override
        public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            main.post(() -> {
                if (g != gatt) return;
                writing = false;
                pump();
            });
        }

        // Android 13 o superior
        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
            received(c, value);
        }

        // Android 12 o anterior
        @SuppressWarnings("deprecation")
        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            received(c, c.getValue());
        }
    };

    @SuppressWarnings("deprecation")
    private static boolean writeDescriptorLegacy(BluetoothGatt g, BluetoothGattDescriptor d) {
        d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
        return g.writeDescriptor(d);
    }

    private void received(BluetoothGattCharacteristic c, byte[] value) {
        if (value == null || !TX_UUID.equals(c.getUuid())) return;
        String text = new String(value, StandardCharsets.UTF_8);
        emit(obj("type", "data", "text", text));
    }

    // ------------------------------------------------------------------------------------------------
    // Envío de órdenes (en serie: Bluetooth solo admite una escritura a la vez)
    // ------------------------------------------------------------------------------------------------

    private void enqueue(String text) {
        if (!ready || text == null || text.isEmpty()) return;
        if (text.startsWith("S")) {
            queue.clear();            // DETENER pasa por delante de todo
            queue.addFirst(text);
        } else if (text.startsWith("M ")) {
            // Del control manual solo importa la última posición
            Iterator<String> it = queue.iterator();
            while (it.hasNext()) if (it.next().startsWith("M ")) it.remove();
            queue.add(text);
        } else if (text.equals("P")) {
            if (!queue.isEmpty() || writing) return; // cualquier orden en curso ya sirve de latido
            queue.add(text);
        } else {
            queue.add(text);
        }
        pump();
    }

    private void pump() {
        if (writing || queue.isEmpty() || gatt == null || rxChar == null) return;
        String text = queue.poll();
        byte[] value = text.getBytes(StandardCharsets.UTF_8);
        boolean ok;
        if (Build.VERSION.SDK_INT >= 33) {
            ok = gatt.writeCharacteristic(rxChar, value, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT) == BluetoothStatusCodes.SUCCESS;
        } else {
            ok = writeCharacteristicLegacy(gatt, rxChar, value);
        }
        if (ok) {
            writing = true;
            writeStartedAt = SystemClock.elapsedRealtime();
        } else {
            queue.addFirst(text);
            main.postDelayed(this::pump, 40);
        }
    }

    @SuppressWarnings("deprecation")
    private static boolean writeCharacteristicLegacy(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
        c.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
        c.setValue(value);
        return g.writeCharacteristic(c);
    }

    private final Runnable heartbeat = new Runnable() {
        @Override
        public void run() {
            if (!ready) return;
            // Si una escritura se quedó colgada, se libera
            if (writing && SystemClock.elapsedRealtime() - writeStartedAt > 2000) {
                writing = false;
                pump();
            }
            enqueue("P");
            main.postDelayed(this, HEARTBEAT_MS);
        }
    };
}
