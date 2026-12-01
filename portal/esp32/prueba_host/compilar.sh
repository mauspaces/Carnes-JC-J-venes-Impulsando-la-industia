#!/bin/sh
# Revisa que el sketch compile como C++ con encabezados simulados (sintaxis y tipos). Uso: sh compilar.sh
set -e
cd "$(dirname "$0")"
# DOS_ANTENAS=true sh compilar.sh  prueba la variante de dos antenas sin tocar el .ino
sed -e 's/#include <\(WiFi\|HTTPClient\|SPI\|MFRC522\|OneWire\|DallasTemperature\)\.h>//' -e "s/const bool DOS_ANTENAS = [a-z]*;/const bool DOS_ANTENAS = ${DOS_ANTENAS:-false};/" ../portal_referencia/portal_referencia.ino > /tmp/sketch.cpp
printf '#include "%s/arduino_simulado.h"\n' "$PWD" | cat - /tmp/sketch.cpp > /tmp/sketch_full.cpp
printf 'int main(){ setup(); for (int i = 0; i < 3; i++) loop(); return 0; }\n' >> /tmp/sketch_full.cpp
g++ -std=c++17 -Wall -Wextra -Wno-unused-parameter ${EXTRA_CXXFLAGS:-} -o /tmp/sketch_host /tmp/sketch_full.cpp
/tmp/sketch_host > /tmp/sketch_salida.txt
echo "sketch OK (compila y corre setup/loop con encabezados simulados)"
