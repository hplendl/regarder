# Changelog

All notable changes to Regarder are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- Replica extracts (shapefile, file geodatabase, mobile geodatabase) and the service capability
  check now go through the ArcGIS Maps SDK request API, so a signed-in user's token is sent to
  secured feature services.
- Signing in mid-session retries layers that failed to open and does not require a full page reload.
- Export of a sketched selection uses the current object-id set, including features added or removed
  by later clicks.
- GeoJSON export groups polygon rings into exteriors and holes and writes a MultiPolygon when there
  is more than one exterior ring.
- Zoom to a selection queries the extent in batches, so it is no longer limited to the first 200
  features.
- Integrated Windows Authentication uses `auth.expiration` when set, and still defaults to 60
  minutes.

## [1.0.0] - 2026-10-29

First public release.

- Config-driven map viewer for feature layers, map image services, vector tiles, web maps, GeoJSON,
  and CSV.
- Two example configurations that use public ArcGIS sample services and run without a login.
- Sign-in for ArcGIS Online and ArcGIS Enterprise through OAuth 2.0, which is the path portal SAML
  and enterprise logins use, plus an Integrated Windows Authentication option for intranet portals.
- Selection by click, rectangle, lasso, and attribute query, with highlights and a feature table.
- Export of selected or filtered features to CSV and GeoJSON, and to shapefile, file geodatabase, or
  mobile geodatabase when the feature service supports `createReplica`.
- Print layouts and formats against a configurable print service.
- Layer list, legend, layer search, basemap gallery, home, and zoom in a responsive layout.
