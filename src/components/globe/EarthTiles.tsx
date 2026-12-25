import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { DataTexture, LinearMipmapLinearFilter, SRGBColorSpace, Texture, type Vector3 } from "three";
import { type EarthTile, tileLight, tilesAround, visibleAngle } from "@/lib/earthTiles";
import { vec3ToLatLon } from "@/lib/geo";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { FIELD_OF_VIEW } from "./GlobeControls";
import { realisticFragment, surfaceVertex } from "./shaders";

/** Closer than this, the image of the whole Earth starts to look blurry. */
const DETAIL_DISTANCE = 2.7;
/** Also loads tiles just outside the view, and covers the shift beside an open forecast. */
const MARGIN_DEGREES = 8;
/** Each tile takes about 22 MB of graphics memory per image. */
const TILE_LIMIT = { large: 8, small: 4 };
const ATTEMPTS = 5;
const TILE_ANGLE = Math.PI / 4;
const HALF_FOV = (FIELD_OF_VIEW / 2) * (Math.PI / 180);

/** Stands in for an image that is not visible in a tile. */
const BLACK = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
BLACK.needsUpdate = true;

async function loadTile(name: string, { column, row }: EarthTile, signal: AbortSignal) {
  const response = await fetch(`/textures/tiles/${name}-${column}-${row}.webp`, { signal });
  if (!response.ok) throw new Error(`Earth tile failed with status ${response.status}`);
  // Decodes outside the main thread, so the globe keeps moving.
  const image = await createImageBitmap(await response.blob(), {
    imageOrientation: "flipY",
    colorSpaceConversion: "none",
  });
  const texture = new Texture(image);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  texture.addEventListener("dispose", () => image.close());
  return texture;
}

/** Tries again after a dropped connection, waiting a little longer each time. */
async function loadTileWithRetries(name: string, tile: EarthTile, signal: AbortSignal) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await loadTile(name, tile, signal);
    } catch (error) {
      if (signal.aborted || attempt === ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

/** Null while loading or after a failure; the image of the whole Earth stays visible below. */
function useTile(name: string, tile: EarthTile, needed: boolean) {
  const [texture, setTexture] = useState<Texture | null>(null);

  useEffect(() => {
    if (!needed) return;
    const controller = new AbortController();
    let loaded: Texture | null = null;
    loadTileWithRetries(name, tile, controller.signal).then(
      (next) => {
        if (controller.signal.aborted) return next.dispose();
        loaded = next;
        setTexture(next);
      },
      () => {},
    );
    return () => {
      controller.abort();
      loaded?.dispose();
      setTexture(null);
    };
  }, [name, tile, needed]);

  return needed ? texture : BLACK;
}

/** Sharper images of the area in view, drawn over the image of the whole Earth. */
export function EarthTiles({ sun }: { sun: Vector3 }) {
  const limit = useMediaQuery("(max-width: 768px)") ? TILE_LIMIT.small : TILE_LIMIT.large;
  const [tiles, setTiles] = useState<EarthTile[]>([]);

  useFrame(({ camera, size }) => {
    const distance = camera.position.length();
    const angle = visibleAngle(distance, HALF_FOV, size.width / size.height) + MARGIN_DEGREES;
    const next =
      distance < DETAIL_DISTANCE
        ? tilesAround(vec3ToLatLon(camera.position.toArray()), angle, limit)
        : [];
    setTiles((current) => {
      const kept = next.map(
        (tile) => current.find(({ column, row }) => column === tile.column && row === tile.row) ?? tile,
      );
      const same = kept.length === current.length && kept.every((tile) => current.includes(tile));
      return same ? current : kept;
    });
  });

  return tiles.map((tile) => <Tile key={`${tile.column}-${tile.row}`} tile={tile} sun={sun} />);
}

function Tile({ tile, sun }: { tile: EarthTile; sun: Vector3 }) {
  const light = tileLight(vec3ToLatLon(sun.toArray()), tile);
  const day = useTile("day", tile, light.day);
  const night = useTile("night", tile, light.night);

  const uniforms = useMemo(
    () => day && night && { dayMap: { value: day }, nightMap: { value: night }, sunDirection: { value: sun } },
    [day, night, sun],
  );
  if (!uniforms) return null;

  return (
    <mesh>
      {/* Uses the same grid as the whole Earth, so it stays just above it everywhere. */}
      <sphereGeometry
        args={[1.0002, 16, 24, tile.column * TILE_ANGLE, TILE_ANGLE, tile.row * TILE_ANGLE, TILE_ANGLE]}
      />
      <shaderMaterial vertexShader={surfaceVertex} fragmentShader={realisticFragment} uniforms={uniforms} />
    </mesh>
  );
}
