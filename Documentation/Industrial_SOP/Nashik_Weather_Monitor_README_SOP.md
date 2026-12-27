# Nashik Weather Monitor

**Prince Kumar | Sandip University | v1.0 | 27 December 2026**

Source: https://github.com/iamprince3/Nashik-Weather-Monitor — commit `490b87ba70f767047598abb851213dbd411be703`

## 1. Project metadata
Target: HTML, CSS, JavaScript, Open-Meteo, Leaflet, Chart.js

## 2. Executive summary
Combine weather and air-quality context in a simple responsive dashboard with recent local cache.

Browser queries Open-Meteo forecast, air quality and geocoding, draws charts/maps with attribution and caches last result in localStorage.

> **Recorded evidence:** Original JavaScript entry point syntax check passed; browser behavior not tested in prior preview. Genuine screenshot was historical local response, not today's forecast.

> **Scope:** No current forecast guarantee, safety advisory, physical sensor network or weather forecast validation; third-party service access required.

## 3. Software & PC environment
| Dependency | Requirement |
| --- | --- |
| Runtime | Python static server and modern browser |
| Network | Required for current weather/geocoding/map services |
| Provider | Open-Meteo, OpenStreetMap tiles, Chart.js, Leaflet |
| Evidence | Archived snapshot is not current |

## 4. System architecture and BOM

```mermaid
flowchart LR
  N0["Location request"] --> N1
  N1["Forecast & air API"] --> N2
  N2["Browser data handling"] --> N3
  N3["Chart / map / local cache"]
```

| Component | Specification | Qty |
| --- | --- | --- |
| Workstation | HTML, CSS, JavaScript, Open-Meteo, Leaflet, Chart.js | 1 |
| Application | Browser dashboard; external forecast responses | 1 |
| Physical PLC | Not present | 0 |

127.0.0.1:8080 to browser; external HTTPS providers for fresh data; no physical device.

## 5. I/O and tags
| Address | Tag | Type | Meaning |
| --- | --- | --- | --- |
| Input | location | text | Geocoding request |
| Data | forecast | provider data | Weather values |
| Data | air quality | provider data | Context indicators |
| Storage | localStorage | last response | Stale cache |

## 6. Sequence
1. Start static server.
2. Open 127.0.0.1:8080.
3. Choose location and inspect status of returned data.
4. Review weather/air indicators, provider attribution and map.
5. Distinguish fresh data from cached result; use official advisories for safety.

Network live request or retained last result; no operational sensor/PLC mode.

## 7. Program structure
| Layer | Responsibility |
| --- | --- |
| index.html | Interface entry |
| docs/portfolio/CASE-STUDY.md | Implementation notes |
| docs/portfolio/app-screenshot.jpg | Archived UI |
| README.md | Reproduction and scope |

## 8. Key logic
### Data flow
Forecast and air-quality data originate externally, not measured by a local sensor.

### Cache
Last result stored locally; stale information is not a live report.

### Verification
Syntax checked; screenshot genuine historic response but no current runtime test.

## 9. Safety / alarms
| Condition | Cause | Action |
| --- | --- | --- |
| Unavailable data | Provider/network failure | Check provider status and label stale response |
| Map unavailable | Tile/CDN failure | Do not infer missing geo-data |
| Emergency | Forecast not guarantee | Consult official source |

## 10. Commissioning
1. Clone Nashik-Weather-Monitor or extract ZIP into new working folder.
2. python -m http.server 8080 --bind 127.0.0.1
3. Open http://127.0.0.1:8080; keep network available for fresh provider response.
4. Preserve archived evidence and record any fresh checks separately.

## 11. Troubleshooting
| Issue | Response |
| --- | --- |
| Blank charts | Check network, provider response and browser console. |
| Old forecast | Verify timestamp and cache behavior. |
| Provider terms | Preserve existing attribution. |

## 12. HMI / evidence and conclusion
Lightweight weather/air-quality explorer with historical UI evidence. Independently validate actual forecasts and browser runtime before stronger claims.

![Genuine historical dashboard response](https://github.com/iamprince3/Nashik-Weather-Monitor/blob/490b87ba70f767047598abb851213dbd411be703/docs/portfolio/app-screenshot.jpg?raw=true)

Sources:
- https://github.com/iamprince3/Nashik-Weather-Monitor/blob/490b87ba70f767047598abb851213dbd411be703/README.md
- https://github.com/iamprince3/Nashik-Weather-Monitor/blob/490b87ba70f767047598abb851213dbd411be703/docs/portfolio/CASE-STUDY.md
- https://github.com/iamprince3/Nashik-Weather-Monitor/blob/490b87ba70f767047598abb851213dbd411be703/LICENSE-SCOPE.md