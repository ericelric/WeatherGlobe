import { WeatherGlobe } from "@/components/WeatherGlobe";
import { EARTH_IMAGES } from "@/lib/earthImages";

export default function Home() {
  const { smallScreen, small, large } = EARTH_IMAGES;
  const images = [
    ...small.map((href) => ({ href, media: smallScreen })),
    ...large.map((href) => ({ href, media: `not all and ${smallScreen}` })),
  ];
  return (
    <>
      {/* Otherwise the images only start loading once the 3D code has arrived. */}
      {images.map(({ href, media }) => (
        // three.js requests images with crossOrigin, and the browser only reuses a matching preload.
        <link key={href} rel="preload" as="image" href={href} media={media} crossOrigin="anonymous" />
      ))}
      <WeatherGlobe />
    </>
  );
}
