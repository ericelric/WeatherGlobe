import { DataTexture, LinearFilter, SRGBColorSpace } from "three";
import { RAIN_STOPS, rampPixels, SNOW_STOPS, TEMPERATURE_STOPS } from "@/lib/colorScales";

const WIDTH = 256;

function rampTexture(stops: Parameters<typeof rampPixels>[0]) {
  const texture = new DataTexture(rampPixels(stops, WIDTH), WIDTH, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const temperatureRamp = rampTexture(TEMPERATURE_STOPS);
export const rainRamp = rampTexture(RAIN_STOPS);
export const snowRamp = rampTexture(SNOW_STOPS);
