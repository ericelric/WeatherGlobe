const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86_400_000;

function wrapDegrees(value: number) {
  return ((((value + 180) % 360) + 360) % 360) - 180;
}

/**
 * Point on Earth where the sun is directly overhead.
 * Low-precision formula from the Astronomical Almanac, accurate to about 0.01°.
 */
export function subsolarPoint(date: Date) {
  const days = (date.getTime() - J2000) / DAY_MS;
  const meanLongitude = 280.46 + 0.9856474 * days;
  const meanAnomaly = (357.528 + 0.9856003 * days) * RAD;
  const eclipticLongitude =
    (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * RAD;
  const obliquity = (23.439 - 0.0000004 * days) * RAD;

  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));
  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLongitude),
    Math.cos(eclipticLongitude),
  );
  const siderealDegrees = 280.46062 + 360.98564737 * days;

  return {
    lat: declination / RAD,
    lon: wrapDegrees(rightAscension / RAD - siderealDegrees),
  };
}
