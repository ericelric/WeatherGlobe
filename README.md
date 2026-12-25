# Weather Globe

Current weather around the world on an interactive 3D globe. Built with Next.js and React Three Fiber.

Live at [weatherglobe.vercel.app](https://weatherglobe.vercel.app).

```bash
npm install
npm run data   # download current weather layers (covers about 24 hours)
npm run dev    # development server
npm test       # unit tests
npm run build  # production build
```

## Languages

The site is in English and German. `src/proxy.ts` picks one from the browser's `Accept-Language` header, with English as the fallback. All interface texts are in `src/lib/texts.ts`; the privacy page has one component per language.

## Weather layers

`npm run data` downloads the newest NOAA GFS forecast and writes cloud, temperature and rain/snow images, wind grids and a `manifest.json` to `public/weather` (not committed).

In production, `.github/workflows/weather-data.yml` does the same every 6 hours and force-pushes the result to a `data` branch. Point the site at it with:

```
NEXT_PUBLIC_WEATHER_DATA_URL=https://raw.githubusercontent.com/ericelric/WeatherGlobe/data
```

GitHub pauses scheduled workflows in public repositories after 60 days without activity. The site then says the layers are out of date; re-enable the workflow in the Actions tab.

## Sources

- Day and night imagery: NASA GIBS (Blue Marble, Black Marble), saved in `public/textures`. The detailed tiles shown when zoomed in come from `scripts/earth-tiles.sh`
- Coastlines and country borders: Natural Earth via `world-atlas`
- Local weather and city search: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use), called from the visitor's browser
- Country names for clicked points: Natural Earth via `world-atlas`, looked up offline
- Globe icons in the style button on phones: [Font Awesome Free](https://fontawesome.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
- Clouds, wind, temperature, rain and snow: NOAA Global Forecast System (public domain), from the NOAA Open Data bucket on AWS. The data has one value about every 28 km; the finer cloud structure on the realistic globe is decorative
