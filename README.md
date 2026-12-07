# Nashik Weather Monitor

![Nashik-Weather-Monitor running locally](docs/portfolio/app-screenshot.jpg)

Captured from the running Nashik dashboard after the weather API returned data. Values are from the capture time, not a current forecast.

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

Portfolio project: Prince Kumar. Confirm contributor and third-party credits before selecting a license.
