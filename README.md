# Observatorio de la isla de calor urbana en la Región Metropolitana de Santiago (1950–2026)

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25769693.svg)](https://doi.org/10.5281/zenodo.25769693) [![Licencia: CC BY 4.0](https://img.shields.io/badge/Licencia-CC%20BY%204.0-lightgrey.svg)](LICENSE) [![ORCID](https://img.shields.io/badge/ORCID-0009--0000--5982--8863-A6CE39.svg)](https://orcid.org/0009-0000-5982-8863)

Plataforma científica abierta en **5 pestañas** (`Inicio`, `Visor H3`, `Olas de calor`, `Monografía` en `4` partes y `9` capítulos + Prólogo, y `Datos abiertos`) sobre la generación, evolución diurna y nocturna, olas de calor oficiales DMC, morfometría de archipiélagos cálidos, **islas de frío urbanas (`LL` vs. sombra de cañón `LH`)** y exposición social (**Censo 2024**) en las **52 comunas** de la Región Metropolitana de Santiago.

Desarrollado por **John Treimun Ríos**, Geógrafo e Investigador Territorial Aplicado ([john.treimun.r@uai.cl](mailto:john.treimun.r@uai.cl) · [ORCID 0009-0000-5982-8863](https://orcid.org/0009-0000-5982-8863) · [OntologiaTerritorial](https://github.com/OntologiaTerritorial)).

> **Sitio web (GitHub Pages):** **[https://ontologiaterritorial.github.io/Isla_de_Calor_RMS/](https://ontologiaterritorial.github.io/Isla_de_Calor_RMS/)**  
> **DOI citable (Zenodo):** **[https://doi.org/10.5281/zenodo.25769693](https://doi.org/10.5281/zenodo.25769693)** (Concept DOI · versión `v1.0.0`: [`10.5281/zenodo.25769694`](https://doi.org/10.5281/zenodo.25769694))  
> **Video resumen (`36 s · 1080p`):** [`media/observatorio_isla_calor_rms_linkedin.mp4`](media/observatorio_isla_calor_rms_linkedin.mp4)  
> **Infraestructura de procesamiento satelital:** **[Data Cube Chile](https://datacubechile.cl/)** (iniciativa científica de la Universidad Adolfo Ibáñez, Data Observatory y CSIRO Chile)  
> **Marco teórico vinculado:** [Ontología Territorial y Geotensores: El Territorio como devenir, tensión y posibilidad (Tomo I)](https://zenodo.org/records/17444604) (`doi:10.5281/zenodo.17444604`)

<p align="center">
  <img src=".github/assets/portada_inicio.png" alt="Portada Inicio del Observatorio de la isla de calor urbana en la Región Metropolitana de Santiago con corte atmosférico interactivo Día/Noche/Invierno" width="96%" />
</p>

---

## Origen y proyección multiciudad

A partir de una tesis de pregrado de 2013 en Antofagasta, esta investigación revisita y amplía ese enfoque con métodos espacio-temporales compuestos para estudiar el clima urbano en Santiago y abrir una base metodológica escalable a futuras ciudades.

## Arquitectura de 5 pestañas (`1620 px`)

| Pestaña | Archivo | Descripción |
|---|---|---|
| **Inicio** | [`index.html`](index.html) | Portada con corte atmosférico conceptual interactivo en carrusel (*Día · Noche · Invierno*), pulso SVG y chip NOAA actualizado mensualmente. |
| **Visor H3** | [`visor.html`](visor.html) | Diagnóstico histórico retrospectivo (`1985–2026`) sobre `13.227` hexágonos [H3](https://h3geo.org/) (`~64 ha/celda`), temperatura ajustada a `520 m`, cubo [Data Cube Chile](https://datacubechile.cl/) de `42 años`, comparación `A vs. B`, ficha comunal y Excel (`.xlsx`). |
| **Olas de calor** | [`olas.html`](olas.html) | Laboratorio guiado en 4 bandas: 5 estaciones oficiales DMC (`1961–2025`), efecto línea base móvil (`+1,11 °C`), sinergia nocturna CLUHI (`+0,58 °C` diurnas / `+1,98 °C` nocturnas), respuesta satelital sin tendencia (42 años), riesgo compuesto Censo 2024 y ventana sinóptica vigente de 5 días. |
| **Monografía** | [`monografia.html`](monografia.html) | Obra completa guiada por preguntas en `4` partes (`Prólogo` + `9` capítulos) con gráficos Plotly, mapas Leaflet (`Mapas 2.1, 3.1, 5.1 y 7.1`), ecuaciones KaTeX, **`Sección 3.4` de islas de frío**, salud pública día vs. noche (`Sección 6.1`) y `81` referencias APA 7. |
| **Datos abiertos** | [`datos.html`](datos.html) | Libro Excel multihoja, contornos GeoJSON, `36` matrices CSV en UTF-8, video resumen Full HD (`MP4`), diccionario técnico filtrable de `45` variables, trazabilidad en [Data Cube Chile](https://datacubechile.cl/) y declaración ético-legal humano–IA (`#etica`). |

---

## Alcance empírico verificado

- **Serie meteorológica histórica:** `77 años` de registros DMC (`dic. 1949–2026`, `20` estaciones; `2.371.075` lecturas horarias) + series oficiales ETCCDI (`1961–2025`, `n = 64` años válidos en `OC`).
- **Hipercubo satelital continuo (30 m):** `42 años` procesados en **[Data Cube Chile](https://datacubechile.cl/)** (`1985–2026`: `39` veranos `DJF` y `37` inviernos `JJA` en `13.227` hexágonos H3 resolución 8; `38` y `35` temporadas limpias tras filtro de nubosidad).
- **Acoplamiento piel–aire (diurno):** `626` escenas despejadas Landsat Colección 2 Nivel 2 (`1984–2026`, WRS `233/083`), `11.091` pares estación–fecha y `4.924` lecturas horarias sincrónicas (`r = 0,8391`; `R² = 0,7038`).
- **Radiometría nocturna y estacional:** MODIS Terra/Aqua (`MOD11A2` y `MYD11A2 v061`, compuestos 8-días `2000–2026`; `r = 0,9478` frente al aire `00–05 h` y `r = 0,9377` frente a `Tmín`).
- **Morfometría bipolar (Sección 3.4):** `220` polígonos de islas cálidas (`1994–2026`, `32 → 12` macroislas regionales y `31` subnúcleos intraurbanos `Gi*`), junto con **islas de frío vegetadas (`LL`: `3.250,0 ha`, `SUHI −1,35 °C`, `50.844` hab.)** frente a **sombra de cañón urbano (`LH`: `2.219,0 ha`, `88,1 %` impermeable, `376.995` hab.)** y asimetría extrema `Gi*` (`p < 0,01`, `|z| ≥ 2,576`: **`273` cálidas vs. `3` frías** en Gran Santiago).
- **Exposición social (Censo 2024):** cruce con las `70.096` manzanas del **Censo 2024** (`400.684` residentes en islas críticas `HH` a escala fina H3 R9 en las 52 comunas; `210.634` en riesgo compuesto y `70.213` en riesgo triple sobre la agregación H3 R8 cruzada con olas DMC).
- **Ciencia abierta:** `81` referencias APA 7 verificadas bidireccionalmente y `36` archivos CSV abiertos (`1` diccionario + `6` tablas DMC/olas + `29` tablas analíticas base) en `data_visor/descargas/`.

---

## Automatización ligera (`GitHub Actions`)

El flujo [`.github/workflows/actualizar_datos.yml`](.github/workflows/actualizar_datos.yml) ejecuta la actualización mensual del índice oficial **NOAA CPC** (`data_visor/live_noaa.json`, día `12` a las `14:00 UTC`) mediante [`scripts/actualizar_live_5d.py`](scripts/actualizar_live_5d.py) y despliega las 5 pestañas en GitHub Pages (`actions/upload-pages-artifact` + `actions/deploy-pages`).

---

## Licencia y citación

- **Licencia:** Esta obra (monografía, visualizaciones, conjuntos de datos abiertos y scripts de publicación) se distribuye bajo licencia **[Creative Commons Atribución 4.0 Internacional (CC BY 4.0)](LICENSE)** (`CC-BY-4.0`). Puede compartirse y adaptarse libremente citando la autoría original.
- **Metadatos de citación:** Disponibles en formato estándar [`CITATION.cff`](CITATION.cff) (botón *Cite this repository* en GitHub) y [`.zenodo.json`](.zenodo.json) para archivado persistente con DOI en Zenodo.
- **Cita sugerida (APA 7):** Treimun Ríos, J. (2026). *Observatorio de la isla de calor urbana en la Región Metropolitana de Santiago (1950–2026): análisis espectral, morfometría de archipiélagos, exposición Censo 2024 y pronóstico espacial* (Versión 1.0.1) [Software y conjunto de datos]. Zenodo. https://doi.org/10.5281/zenodo.25769693

---

## Nota de colaboración y transparencia

Obra de **autoría personal de John Treimun Ríos** ([john.treimun.r@uai.cl](mailto:john.treimun.r@uai.cl) · ORCID [`0009-0000-5982-8863`](https://orcid.org/0009-0000-5982-8863)). Se empleó apoyo técnico auxiliar de herramientas de inteligencia artificial para edición de código, organización web, revisión de consistencia y visualización gráfica; toda decisión metodológica, interpretación científica y responsabilidad editorial corresponde al autor.
