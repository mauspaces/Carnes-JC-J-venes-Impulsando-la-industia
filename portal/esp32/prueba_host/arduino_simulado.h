// Encabezado simulado MÍNIMO para revisar sintaxis y tipos del sketch con g++ en una PC.
// No es el SDK del ESP32: no prueba pines, tiempos ni radio. La compilación real va en CI (arduino-cli).
#pragma once
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <string>
#include <algorithm>
using std::min;
#define HIGH 1
#define INPUT_PULLUP 2
#define WL_CONNECTED 3
#define WIFI_STA 1
#define DEVICE_DISCONNECTED_C -127
inline unsigned long millis() { static unsigned long t = 0; return t += 7; }  // el tiempo avanza en cada consulta
inline uint32_t esp_random() { return 4; }
inline int digitalRead(int) { return 0; }
inline void pinMode(int, int) {}
struct String : std::string { String(const char* s = "") : std::string(s) {} String& operator+=(const char* s) { append(s); return *this; } const char* c_str() const { return std::string::c_str(); } };
struct SerialT { void begin(int) {} template <class... A> void printf(const char* f, A... a) { std::printf(f, a...); } void println(const char* s) { std::puts(s); } } Serial;
struct WiFiT { int status() { return WL_CONNECTED; } long RSSI() { return -60; } void mode(int) {} void setAutoReconnect(bool) {} void begin(const char*, const char*) {} } WiFi;
struct HTTPClient { void setTimeout(int) {} void begin(const char*) {} void addHeader(const char*, const char*) {} int POST(const String& cuerpo) { std::printf("POST %s\n", cuerpo.c_str()); return 200; } String getString() { return ""; } void end() {} };
struct SPIT { void begin() {} } SPI;
struct Uid { uint8_t size; uint8_t uidByte[10]; };
// Cada lector ve una sola vez la tarjeta 04A1B2C3 (como una tarima que cruza la cortina).
// Con -DINTERIOR_PRIMERO, el lector exterior (el primero que se construye) ve la tarjeta después del interior: una salida.
inline int siguiente_lector() { static int n = 0; return n++; }
struct MFRC522 { Uid uid; bool visto = false; int idx = siguiente_lector(), consultas = 0; MFRC522(int, int) {} void PCD_Init() {}
#ifdef INTERIOR_PRIMERO
  bool PICC_IsNewCardPresent() { return !visto && (idx == 1 || ++consultas > 1); }
#else
  bool PICC_IsNewCardPresent() { return !visto; }
#endif
  bool PICC_ReadCardSerial() { visto = true; uid.size = 4; const uint8_t u[4] = {0x04, 0xA1, 0xB2, 0xC3}; std::memcpy(uid.uidByte, u, 4); return true; }
  void PICC_HaltA() {} };
struct OneWire { OneWire(int) {} };
struct DallasTemperature { DallasTemperature(OneWire*) {} void begin() {} void setWaitForConversion(bool) {} void requestTemperatures() {} float getTempCByIndex(int) { return -18.0f; } };
