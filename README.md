# Nashik Weather Monitor

![Nashik Weather Monitor project banner](docs/portfolio/cover.svg)

**Explore forecasts and air-quality context in one lightweight dashboard.**

[Captured dashboard](docs/portfolio/app-screenshot.jpg) · [Workflow diagram](docs/portfolio/workflow.svg) · [Implementation walkthrough](docs/portfolio/CASE-STUDY.md) · [Run locally](#run-locally)

[![Genuine Nashik Weather Monitor interface evidence](docs/portfolio/app-screenshot.jpg)](docs/portfolio/app-screenshot.jpg)

This is a genuine local capture after a weather data response. It is historical evidence, not a live forecast or safety advisory.

**Weather & air-quality explorer** · HTML · CSS · JavaScript · Open-Meteo

View forecasts, air-quality indicators and mapped context in a lightweight browser app.

## What is implemented

A browser dashboard that reads forecast and air-quality endpoints and saves the last result in local storage. It requires a network connection for fresh data.


## Run locally

From the project root, after installing the declared tools:

```text
python -m http.server 8080 --bind 127.0.0.1
```

Open http://127.0.0.1:8080

These are intended entry points. Local verification for this preview: **JavaScript entry point syntax checked; browser behavior not tested**.

## Limitations

Weather data, charts and maps load from external services. Keep provider attribution and verify usage terms before release. Forecasts are not safety guarantees.

## Credits

Portfolio project: Prince Kumar.

## License and repository scope

Original application software is available under the [MIT License](LICENSE), subject to [licensing scope and third-party attribution](LICENSE-SCOPE.md).

The dashboard calls Open-Meteo forecast, air-quality and geocoding endpoints, and loads Leaflet, OpenStreetMap tiles and Chart.js. Preserve the existing provider attribution and follow each provider's current service/data terms. The included historical screenshot is a city-level weather response, not a current forecast or safety guarantee.

This publication preserves the original code and historical documented evidence. A separate runtime or physical-hardware test was not performed during this visibility update.


## Technical documentation and presentation

- [Technical report and migration SOP (PDF)](Documentation/Industrial_SOP/Nashik_Weather_Monitor_Technical_Report_and_SOP.pdf)
- [Editable report (DOCX)](Documentation/Industrial_SOP/Nashik_Weather_Monitor_Technical_Report_and_SOP.docx)
- [Markdown technical SOP](Documentation/Industrial_SOP/Nashik_Weather_Monitor_README_SOP.md)
- [Engineering presentation (PPTX)](Documentation/Industrial_SOP/Nashik_Weather_Monitor_Engineering_Presentation.pptx)
- [Supplementary file checksums](Documentation/Industrial_SOP/SHA256SUMS.txt)

These materials document the original public source, its recorded checks and known limitations. No fresh execution or production deployment is claimed.

## Professional engineering documentation

- [Technical report (PDF)](docs/Professional_Report.pdf) — 7 pages, project architecture, process flow, demonstrated scope and validation boundaries.
- [Professional presentation (PowerPoint)](docs/Professional_Presentation.pptx) — 8 editable slides with standard fade transitions.

The interface is a genuine historical capture, not a live forecast or safety advisory.
