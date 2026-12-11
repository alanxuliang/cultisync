---
license: cc-by-4.0
pretty_name: CultiSync California vineyard observations
tags:
- agriculture
- remote-sensing
- sentinel-2
- ndvi
- vineyards
configs:
- config_name: observations
  data_files: observations.csv
- config_name: rainfall
  data_files: rainfall.csv
- config_name: fields
  data_files: fields.csv
---

# CultiSync California vineyard observations

Clear-sky Sentinel-2 NDVI observations and modelled daily rainfall for five vineyard blocks in coastal
and inland California, as recorded by [CultiSync](https://cultisync.com/): a two-year archive
(2024-09-18 to 2026-09-17) plus each field's latest 30 days at the time of export (to 2026-11-07).
The two blocks do not meet: no field has rows from 2026-09-18 to 2026-10-08.
That gap comes from how the data were exported, not from missing observations or zero rainfall.

- `observations.csv`: one row per clear day per field: mean NDVI, the fraction of the parcel's pixels
  imaged that day that were clear, and the number of clear pixels. Only days that passed the clear-observation rule
  appear; see the methodology at https://cultisync.com/methodology.
- `rainfall.csv`: NASA POWER modelled daily rainfall. An empty `rain_mm` means the source reported no value;
  it is not zero. `model` is present on every row and names the model POWER reported for the request that
  returned the row:
  `MERRA2` is the climate-quality reanalysis; `GEOSIT` is GEOS-IT, which POWER uses for recent weeks until
  MERRA-2 is published (POWER replaces it within about two to three months). Rows marked `GEOSIT` were
  fetched inside that window and were not refreshed later, so they can differ from the MERRA-2 values
  POWER serves for the same days today. The model is reported per request, not per day: if one request
  spanned both, its rows read `MERRA2+GEOSIT` and which model gave each day cannot be told. Because each
  field's months were fetched at different times, the same dates can come from different models for
  different fields; check `model` before comparing or summing rainfall across fields or over time.
- `fields.csv`: county, region, area and a centroid rounded to 0.01°. Field names and boundary
  identifiers are not published.

## Sources and attribution

Contains modified Copernicus Sentinel data 2024–2026, processed through the Copernicus Data Space
Ecosystem. Rainfall data were obtained from the NASA Langley Research Center (LaRC) POWER Project funded
through the NASA Earth Science/Applied Science Program. Field locations derive from the California DWR /
Land IQ 2023 crop map. These derived tables are licensed CC BY 4.0; the source terms also apply.

## Limits

Each Sentinel-2 pixel mixes vine rows and inter-row cover. NDVI is not a yield, stress or disease
measure. Rainfall is a regional model, not a gauge.
