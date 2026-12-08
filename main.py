
import zipfile
import xml.etree.ElementTree as ET
import csv
import json
import urllib.parse
import urllib.request
from pathlib import Path
from pyproj import Transformer


def obtener_altitudes(puntos):
    ubicaciones = "|".join(
        f"{punto['Latitud']:.6f},{punto['Longitud']:.6f}"
        for punto in puntos
    )
    url = "https://api.open-elevation.com/api/v1/lookup?" + urllib.parse.urlencode(
        {"locations": ubicaciones}
    )

    with urllib.request.urlopen(url, timeout=30) as respuesta:
        datos = json.loads(respuesta.read().decode("utf-8"))

    elevaciones = datos.get("results")
    if not elevaciones or len(elevaciones) != len(puntos):
        raise RuntimeError("El servicio de elevaciones no devolvió todos los puntos.")

    for punto, elevacion in zip(puntos, elevaciones):
        punto["Altitud"] = elevacion["elevation"]


def kmz_a_utm(archivo_kmz, archivo_csv="coordenadas_utm.csv"):
    # Sistema de referencia: WGS84 -> UTM 30N
    transformer = Transformer.from_crs(
        "EPSG:4326",
        "EPSG:32630",
        always_xy=True
    )

    ns = {"kml": "http://www.opengis.net/kml/2.2"}

    # Abrir KMZ y localizar el KML
    with zipfile.ZipFile(archivo_kmz, "r") as kmz:
        kml_file = next(
            f for f in kmz.namelist()
            if f.lower().endswith(".kml")
        )
        contenido = kmz.read(kml_file)

    root = ET.fromstring(contenido)

    resultados = []

    # Buscar todas las líneas
    for linea_idx, linea in enumerate(
        root.findall(".//kml:LineString", ns), start=1
    ):
        coordenadas = linea.find("kml:coordinates", ns)

        if coordenadas is None:
            continue

        puntos = coordenadas.text.strip().split()

        for punto_idx, punto in enumerate(puntos, start=1):
            valores = list(map(float, punto.split(",")))

            lon = valores[0]
            lat = valores[1]

            # Transformar a UTM
            este, norte = transformer.transform(lon, lat)

            resultados.append({
                "linea": linea_idx,
                "punto": punto_idx,
                "Longitud": lon,
                "Latitud": lat,
                "Este": este,
                "Norte": norte,
                "Altitud": None
            })

    # Exportar CSV
    if not resultados:
        raise ValueError("No se encontraron LineString en el KMZ.")

    obtener_altitudes(resultados)

    with open(archivo_csv, "w", newline="", encoding="utf-8") as f:
        campos = ["linea", "punto", "Longitud", "Latitud", "Este", "Norte", "Altitud"]
        writer = csv.DictWriter(f, fieldnames=campos)
        writer.writeheader()
        writer.writerows(resultados)

    print(f"Vértices procesados: {len(resultados)}")
    print(f"Archivo generado: {archivo_csv}")
    print("Sistema de coordenadas: WGS84 / UTM 30N (EPSG:32630)")

    return resultados


if __name__ == "__main__":
    puntos = kmz_a_utm("./Prueba.kmz")
