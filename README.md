<div align="center" dir="auto">
   <a href="https://weatherglobe.vercel.app" rel="nofollow"><img width="150" alt="Weather Globe logo" src="src/app/icon.svg"></a><br>
</div>

<h1 align="center">Weather Globe - See the World's Weather Live</h1>

**Weather Globe** shows the current weather around the world on an interactive 3D Earth. Watch clouds and wind move across the globe, or pick any place to see its weather and 7-day forecast. It only uses free data and needs no API keys.

🚀 **Live Demo**: [weatherglobe.vercel.app](https://weatherglobe.vercel.app)

<img width="1440" alt="The realistic globe with clouds, wind and the forecast for Rome" src="docs/realistic.webp" />

## Features

- **Two Globe Styles**: A realistic Earth with day and night, or a minimal map with country borders
- **Weather Layers**: Clouds, animated wind, temperature, and rain and snow in any combination
- **Local Weather**: Click anywhere on the globe for the nearest city, current conditions and a 7-day forecast
- **City Search & My Location**: Fly to any city or to where you are
- **Touch Controls**: Pinch to zoom, turn the globe over the poles and twist it with two fingers
- **English & German**: Follows the language of your browser or phone
- **°C & °F**: Click the temperature to switch, your choice is remembered
- **Dark & Light Mode**: The minimal globe adapts to the system theme
- **Privacy-Friendly**: No accounts, ads, analytics or cookies

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/), [React 19](https://react.dev/)
- **Language**: TypeScript
- **3D**: [three.js](https://threejs.org/), [React Three Fiber](https://github.com/pmndrs/react-three-fiber), custom shaders
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Weather Data**: [NOAA GFS](https://registry.opendata.aws/noaa-gfs-bdp-pds/) for the layers, [Open-Meteo](https://open-meteo.com/) for the search and forecast
- **Automation**: GitHub Actions
- **Hosting**: Vercel

## Getting Started

You need Node.js 24.

1. Clone the repository:

   ```sh
   git clone https://github.com/ericelric/WeatherGlobe.git
   cd WeatherGlobe
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Download the current weather layers (they cover about 24 hours):

   ```sh
   npm run data
   ```

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

Other commands: `npm test` runs the unit tests, `npm run lint` checks the code and `npm run build` creates the production build.

## Usage

1. Drag the globe to turn it, and scroll or pinch to zoom.

2. Click a place, search for a city or use your location to see the weather there.

3. Turn the weather layers on and off in the **Layers** panel.

4. Switch between the **Realistic** and **Minimal** globe at the top right.

## How It Works

- **Weather layers**: `npm run data` turns the newest NOAA forecast into images and wind grids in `public/weather`. In production, a [GitHub Actions workflow](.github/workflows/weather-data.yml) does this every 6 hours and publishes the result to the `data` branch.
- **Search and forecast**: The browser asks Open-Meteo directly.
- **Nearest city**: The browser looks it up in `src/lib/cities.json`. `node scripts/cities.ts` recreates that list from GeoNames.
- **Languages**: `src/proxy.ts` picks English or German from the browser's `Accept-Language` header. All interface texts are in `src/lib/texts.ts`.

To use the published layers instead of local ones, set this environment variable:

```env
NEXT_PUBLIC_WEATHER_DATA_URL=https://raw.githubusercontent.com/ericelric/WeatherGlobe/data
```

**Note**: GitHub pauses scheduled workflows in public repositories after 60 days without activity. The site then says that the layers are out of date. Re-enable the workflow in the Actions tab.

## Screenshots

### Desktop

**Minimal globe** with temperature, rain and snow

<img width="1440" alt="The minimal globe with temperature, rain and snow" src="docs/minimal.webp" />

### Mobile

| Weather at a glance | Full forecast |
| :---: | :---: |
| <img width="300" alt="Weather Globe on a phone" src="docs/phone.webp" /> | <img width="300" alt="The 7-day forecast on a phone" src="docs/phone-forecast.webp" /> |

## Credits

- **Earth imagery**: [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) (Blue Marble, Black Marble)
- **Clouds, wind, temperature, rain and snow**: NOAA Global Forecast System. It has one value about every 28 km, the finer cloud structure on the realistic globe is decorative
- **Local weather and city search**: [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), free for non-commercial use
- **City names on the globe**: [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), shortened to cities with 15,000 people or more
- **Coastlines, borders and country names**: [Natural Earth](https://www.naturalearthdata.com/)
- **Globe icons on phones**: [Font Awesome Free](https://fontawesome.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

---

Weather Globe - See the World's Weather Live<br>
Licensed under the MIT License. See [LICENSE](LICENSE) file for details. Images and weather data keep their own terms, see [Credits](#credits).
