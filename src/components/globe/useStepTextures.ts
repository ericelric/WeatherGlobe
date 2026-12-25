import { useEffect, useMemo, useState } from "react";
import { RepeatWrapping, type Texture, TextureLoader, Vector2 } from "three";
import type { LayerKey, StepBlend, WeatherManifest } from "@/lib/weatherLayers";

type TexturePair = { from: Texture<HTMLImageElement>; to: Texture<HTMLImageElement> };

/** What every image layer needs to draw itself. */
export type LayerProps = {
  manifest: WeatherManifest;
  step: StepBlend;
  onResult: (layer: LayerKey, ok: boolean) => void;
};

async function loadStep(url: string) {
  const texture = await new TextureLoader().loadAsync(url);
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Loads a layer's images for the two model steps around now, as uniforms for `stepSampler`.
 * Keeps the previous pair until the next one has loaded, so the layer never blinks.
 */
export function useStepTextures(layer: LayerKey, { manifest, step, onResult }: LayerProps) {
  const [textures, setTextures] = useState<TexturePair | null>(null);
  const fromUrl = step.from[layer];
  const toUrl = step.to[layer];

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadStep(fromUrl), loadStep(toUrl)]).then(
      ([from, to]) => {
        if (cancelled) {
          from.dispose();
          to.dispose();
          return;
        }
        setTextures({ from, to });
        onResult(layer, true);
      },
      () => {
        if (!cancelled) onResult(layer, false);
      },
    );
    return () => {
      cancelled = true;
    };
    // A new manifest can bring newer data under the same file names.
  }, [manifest, layer, fromUrl, toUrl, onResult]);

  useEffect(
    () => () => {
      textures?.from.dispose();
      textures?.to.dispose();
    },
    [textures],
  );

  return useMemo(
    () =>
      textures && {
        fromMap: { value: textures.from },
        toMap: { value: textures.to },
        blend: { value: step.mix },
        gridSize: { value: new Vector2(textures.from.image.width, textures.from.image.height) },
      },
    [textures, step.mix],
  );
}
