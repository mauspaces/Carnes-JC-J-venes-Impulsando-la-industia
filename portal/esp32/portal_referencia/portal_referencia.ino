// Portal UbicaJC: código de REFERENCIA para el ESP32 (contrato v1, ver portal/CONTRATO.md).
// Pazos: es un punto de partida que ya cumple el contrato; ajusten pines y lo que haga falta.
//
// Bibliotecas (Gestor de bibliotecas del Arduino IDE):
//   - MFRC522 (GithubCommunity / miguelbalboa)
//   - OneWire (Paul Stoffregen)
//   - DallasTemperature (Miles Burton)
// Placa: "ESP32 Dev Module" (paquete esp32 de Espressif).
//
// Conexiones sugeridas:
//   RC522  SDA/SS->5  SCK->18  MOSI->23  MISO->19  RST->22  3.3V  GND   (¡a 3.3 V, no a 5 V!)
//   DS18B20  datos->4 con resistencia de 4.7 kΩ entre datos y 3.3 V
//   Sensor magnético (reed) entre pin 27 y GND (usa el pull-up interno): imán junto = puerta cerrada

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ---------- configurar aquí ----------
const char* WIFI_SSID = "UbicaJC-demo";
const char* WIFI_PASS = "cambiar-esto";
const char* PUENTE    = "http://192.168.137.1:8080/api/eventos";  // la IP que imprime el puente al arrancar
const char* CLAVE     = "cambiar-esto";  // la misma que se le da al puente con --clave
const char* DISPOSITIVO = "portal-c3a";
const char* CAMARA      = "C3A";  // C1, C2, C3A, C3B, C4 o C5
// -------------------------------------

const int PIN_SS = 5, PIN_RST = 22, PIN_TEMP = 4, PIN_PUERTA = 27;
const unsigned long CADA_TEMP = 30000, CADA_LATIDO = 10000, REINTENTO = 5000;
const unsigned long MISMO_TAG_MS = 3000, ANTIRREBOTE_MS = 50;

MFRC522 rfid(PIN_SS, PIN_RST);
OneWire oneWire(PIN_TEMP);
DallasTemperature sensores(&oneWire);

uint32_t arranque;
uint32_t seq = 0;

// Cola local: si no hay WiFi o el puente no contesta, los eventos esperan aquí.
const int COLA_MAX = 60, EV_MAX = 200;
char cola[COLA_MAX][EV_MAX];
int colaIni = 0, colaN = 0;
unsigned long ultimoIntento = 0;

void encolar(const char* tipo, const char* extra) {
  if (colaN == COLA_MAX) {  // llena: se pierde el más viejo
    colaIni = (colaIni + 1) % COLA_MAX;
    colaN--;
  }
  int pos = (colaIni + colaN) % COLA_MAX;
  snprintf(cola[pos], EV_MAX,
           "{\"v\":1,\"tipo\":\"%s\",\"dispositivo\":\"%s\",\"camara\":\"%s\",\"arranque\":%lu,\"seq\":%lu,\"ms\":%lu%s%s}",
           tipo, DISPOSITIVO, CAMARA, (unsigned long)arranque, (unsigned long)seq++, millis(),
           extra[0] ? "," : "", extra);
  colaN++;
}

void enviarCola() {
  if (colaN == 0 || WiFi.status() != WL_CONNECTED) return;
  int n = min(colaN, 20);  // lotes de hasta 20 para no gastar mucha RAM
  String cuerpo = "[";
  for (int i = 0; i < n; i++) {
    if (i) cuerpo += ",";
    cuerpo += cola[(colaIni + i) % COLA_MAX];
  }
  cuerpo += "]";

  HTTPClient http;
  http.setTimeout(2000);
  http.begin(PUENTE);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Clave-Portal", CLAVE);
  int codigo = http.POST(cuerpo);
  if (codigo == 200 || codigo == 400) {  // 200 aceptado; 400 nunca va a pasar, no reintentar
    if (codigo == 400) Serial.printf("[400] %s\n", http.getString().c_str());
    colaIni = (colaIni + n) % COLA_MAX;
    colaN -= n;
  } else {
    if (codigo == 401) Serial.println("[401] clave del portal incorrecta: revisar CLAVE");
    Serial.printf("[sin puente] codigo %d, %d en cola\n", codigo, colaN);
    ultimoIntento = millis();
  }
  http.end();
}

// ---------- RFID ----------
char ultimoTag[21] = "";
unsigned long ultimoTagMs = 0;

void revisarRFID() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  char tag[21];
  int len = min((int)rfid.uid.size, 10);
  for (int i = 0; i < len; i++) sprintf(tag + i * 2, "%02X", rfid.uid.uidByte[i]);
  tag[len * 2] = '\0';
  rfid.PICC_HaltA();

  if (strcmp(tag, ultimoTag) == 0 && millis() - ultimoTagMs < MISMO_TAG_MS) return;  // mismo tag, misma pasada
  strcpy(ultimoTag, tag);
  ultimoTagMs = millis();

  char extra[64];
  snprintf(extra, sizeof extra, "\"tag\":\"%s\",\"dir\":\"desconocida\"", tag);
  encolar("paso", extra);
  Serial.printf("Paso: %s\n", tag);
}

// ---------- puerta ----------
bool puertaAbierta = false, lecturaPrevia = false;
unsigned long cambioMs = 0, abiertaDesde = 0;

void revisarPuerta() {
  bool abierta = digitalRead(PIN_PUERTA) == HIGH;  // sin imán, el pull-up la deja en HIGH
  if (abierta != lecturaPrevia) { lecturaPrevia = abierta; cambioMs = millis(); }
  if (millis() - cambioMs < ANTIRREBOTE_MS || abierta == puertaAbierta) return;
  puertaAbierta = abierta;
  if (abierta) {
    abiertaDesde = millis();
    encolar("puerta", "\"estado\":\"abierta\"");
  } else {
    char extra[48];
    snprintf(extra, sizeof extra, "\"estado\":\"cerrada\",\"abierta_s\":%lu", (millis() - abiertaDesde) / 1000);
    encolar("puerta", extra);
  }
  Serial.printf("Puerta %s\n", abierta ? "abierta" : "cerrada");
}

// ---------- temperatura (sin bloquear) ----------
unsigned long pedidaMs = 0, ultimaTemp = 0;
bool esperandoTemp = false;

void revisarTemp() {
  if (!esperandoTemp && millis() - ultimaTemp >= CADA_TEMP) {
    sensores.requestTemperatures();  // asíncrono: se lee ~800 ms después
    pedidaMs = millis();
    esperandoTemp = true;
  }
  if (esperandoTemp && millis() - pedidaMs >= 800) {
    esperandoTemp = false;
    ultimaTemp = millis();
    float c = sensores.getTempCByIndex(0);
    if (c == DEVICE_DISCONNECTED_C || c == 85.0 || c < -55 || c > 125) {  // lectura inválida: no se manda
      Serial.println("Sensor de temperatura sin lectura valida");
      return;
    }
    char extra[24];
    snprintf(extra, sizeof extra, "\"c\":%.1f", c);
    encolar("temp", extra);
  }
}

// ---------- latido ----------
unsigned long ultimoLatido = 0;

void revisarLatido() {
  if (millis() - ultimoLatido < CADA_LATIDO && ultimoLatido != 0) return;
  ultimoLatido = millis();
  char extra[40];
  snprintf(extra, sizeof extra, "\"rssi\":%d,\"cola\":%d", WiFi.status() == WL_CONNECTED ? (int)WiFi.RSSI() : 0, colaN);
  encolar("latido", extra);
}

void setup() {
  Serial.begin(115200);
  arranque = esp_random();
  pinMode(PIN_PUERTA, INPUT_PULLUP);
  lecturaPrevia = puertaAbierta = digitalRead(PIN_PUERTA) == HIGH;
  SPI.begin();
  rfid.PCD_Init();
  sensores.begin();
  sensores.setWaitForConversion(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.printf("Portal %s (%s), arranque %lu\n", DISPOSITIVO, CAMARA, (unsigned long)arranque);
}

void loop() {
  revisarRFID();
  revisarPuerta();
  revisarTemp();
  revisarLatido();
  // Manda en cuanto hay algo; si el último intento falló, espera REINTENTO antes de volver a probar.
  if (colaN > 0 && (ultimoIntento == 0 || millis() - ultimoIntento >= REINTENTO)) {
    ultimoIntento = 0;
    enviarCola();
  }
}
