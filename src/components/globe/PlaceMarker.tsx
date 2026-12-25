import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, type PerspectiveCamera, type Sprite, SRGBColorSpace, Vector3 } from "three";
import { latLonToVec3 } from "@/lib/geo";
import type { Place } from "@/lib/places";
import { remInPixels } from "@/lib/rem";

/** Size of the picture in sixteenths of a rem, with room for the shadow around the pin. */
const WIDTH = 34;
const HEIGHT = 42;
const TIP = { x: WIDTH / 2, y: 37 };
/** Keeps the pin sharp on high-resolution screens. */
const RESOLUTION = 4;
/** The blue of the app icon. */
const PIN_COLOR = "#1a5cb0";

export function PlaceMarker({ place }: { place: Place }) {
  const sprite = useRef<Sprite>(null);
  const viewHeight = useThree((state) => state.size.height);
  const fieldOfView = useThree((state) => (state.camera as PerspectiveCamera).fov);
  const position = useMemo(() => new Vector3(...latLonToVec3(place.lat, place.lon)), [place]);
  const texture = useMemo(() => createPinTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  // Without the depth test the globe can't cut into the pin, but the far side has to be hidden here.
  useFrame(({ camera }) => {
    if (sprite.current) sprite.current.visible = position.dot(camera.position) > 1;
  });

  const unit = ((2 * Math.tan(MathUtils.degToRad(fieldOfView / 2))) / viewHeight) * (remInPixels() / 16);
  return (
    <sprite
      ref={sprite}
      position={position}
      scale={[WIDTH * unit, HEIGHT * unit, 1]}
      center={[TIP.x / WIDTH, 1 - TIP.y / HEIGHT]}
      renderOrder={6}
    >
      <spriteMaterial map={texture} sizeAttenuation={false} depthTest={false} depthWrite={false} />
    </sprite>
  );
}

function createPinTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * RESOLUTION;
  canvas.height = HEIGHT * RESOLUTION;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");

  context.scale(RESOLUTION, RESOLUTION);
  context.translate(TIP.x, TIP.y);
  const pin = new Path2D("M0 0C-3-6-11-12-11-20a11 11 0 0 1 22 0C11-12 3-6 0 0Z");
  context.lineJoin = "round";
  context.lineWidth = 4.4;
  context.strokeStyle = "#fff";
  context.shadowColor = "rgb(0 0 0 / 0.55)";
  context.shadowBlur = 3 * RESOLUTION;
  context.shadowOffsetY = RESOLUTION;
  context.stroke(pin);
  context.shadowColor = "transparent";
  context.fillStyle = PIN_COLOR;
  context.fill(pin);
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(0, -20, 4, 0, Math.PI * 2);
  context.fill();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
