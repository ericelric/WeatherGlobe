import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DataTexture,
  LinearMipmapLinearFilter,
  type PerspectiveCamera,
  Ray,
  Sphere,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import { EARTH_IMAGE_WIDTH } from "@/lib/earthImages";
import { type EarthTile, tileLight, tilesInView } from "@/lib/earthTiles";
import { vec3ToLatLon } from "@/lib/geo";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { FIELD_OF_VIEW } from "./GlobeControls";
import { realisticFragment, surfaceVertex } from "./shaders";

/** How far the image of the whole Earth may be stretched before tiles replace it, and how many at most. */
const SETTINGS = {
  large: { stretch: 2.3, tiles: 8 },
  /** Each tile takes about 22 MB of graphics memory per image, so phones load fewer of them. */
  small: { stretch: 1.2, tiles: 6 },
};
/** Points across the screen, and a little beyond it, that are checked for the tile below them. */
const SCREEN_STEPS = Array.from({ length: 9 }, (_, i) => (i / 4 - 1) * 1.15);
/** Near the edge of the globe the surface is seen at such a flat angle that tiles add nothing. */
const FLATTEST_VIEW = 0.35;
/** A flight to a place passes over many tiles; only those that stay in view this long are loaded. */
const SETTLE_MS = 150;
const ATTEMPTS = 5;
const TILE_ANGLE = Math.PI / 4;
const HALF_FOV = (FIELD_OF_VIEW / 2) * (Math.PI / 180);
const EARTH = new Sphere(new Vector3(), 1);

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

/** Screen pixels per pixel of the whole Earth image, at the center of the view. */
function imageStretch(distance: number, screenHeight: number) {
  const pixelsPerRadian = screenHeight / (2 * Math.tan(HALF_FOV) * (distance - 1));
  return pixelsPerRadian / (EARTH_IMAGE_WIDTH / (2 * Math.PI));
}

function surfacePoints(camera: PerspectiveCamera) {
  const ray = new Ray(camera.position);
  const point = new Vector3();
  return SCREEN_STEPS.flatMap((x) =>
    SCREEN_STEPS.flatMap((y) => {
      ray.direction.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      const visible = ray.intersectSphere(EARTH, point) && -point.dot(ray.direction) > FLATTEST_VIEW;
      return visible ? [vec3ToLatLon(point.toArray())] : [];
    }),
  );
}

/** Sharper images of the area in view, drawn over the image of the whole Earth. */
export function EarthTiles({ sun }: { sun: Vector3 }) {
  const settings = useMediaQuery("(max-width: 768px)") ? SETTINGS.small : SETTINGS.large;
  const [tiles, setTiles] = useState<EarthTile[]>([]);
  const wanted = useRef({ key: "", since: 0, applied: true });

  useFrame(({ camera, size, gl, invalidate }) => {
    const stretch = imageStretch(camera.position.length(), size.height * gl.getPixelRatio());
    const next =
      stretch > settings.stretch
        ? tilesInView(
            surfacePoints(camera as PerspectiveCamera),
            vec3ToLatLon(camera.position.toArray()),
            settings.tiles,
          )
        : [];
    const key = next
      .map(({ column, row }) => `${column}-${row}`)
      .sort()
      .join();
    if (key !== wanted.current.key) wanted.current = { key, since: performance.now(), applied: false };
    if (wanted.current.applied) return;
    if (performance.now() - wanted.current.since < SETTLE_MS) return invalidate();

    wanted.current.applied = true;
    setTiles((current) =>
      next.map((tile) => current.find(({ column, row }) => column === tile.column && row === tile.row) ?? tile),
    );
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
