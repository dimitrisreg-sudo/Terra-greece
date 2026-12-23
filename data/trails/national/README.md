# Greek walking network — OpenStreetMap snapshot

Source: [Geofabrik Greece extract](https://download.geofabrik.de/europe/greece.html), downloaded 2026-12-20. © OpenStreetMap contributors; [ODbL 1.0](https://www.openstreetmap.org/copyright). The source data and this derived database are provided under ODbL 1.0. The ANKO CC BY-SA dataset remains independently stored and credited separately; the interface can display both sources together.

The extraction contains 47,864 ways (`highway=path`, and footways tagged `sac_scale` or `hiking=yes`) and 1,409 `route=hiking` or `route=foot` relations. Index bounding boxes cover the full stored records, not only the part inside a viewport. Nationwide preview geometries are simplified for performance; detailed geometries are available at zoom 11+. Each relation represents the geometry present in the Geofabrik extract, not necessarily every international extension. Mapped records may overlap or be incomplete and are not field-verified for access or current conditions.

Regenerate with `scripts/build-national-trails.py` using GDAL and the Greece PBF; provide `--date YYYY-MM-DD`.
