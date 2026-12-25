import { Stars } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, BackSide, SRGBColorSpace, Texture, TextureLoader, Vector3 } from "three";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { EarthTiles } from "./EarthTiles";
import { atmosphereFragment, realisticFragment, surfaceVertex } from "./shaders";

class EarthTextureLoader extends TextureLoader {
  load(
    url: string,
    onLoad?: (texture: Texture<HTMLImageElement>) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    return super.load(
      url,
      (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 8;
        onLoad?.(texture);
      },
      onProgress,
      onError,
    );
  }
}

export function RealisticEarth({ sun }: { sun: Vector3 }) {
  const size = useMediaQuery("(max-width: 768px)") ? "2k" : "4k";
  const [day, night] = useLoader(EarthTextureLoader, [
    `/textures/earth-day-${size}.jpg`,
    `/textures/earth-night-${size}.jpg`,
  ]);

  const surfaceUniforms = useMemo(
    () => ({
      dayMap: { value: day },
      nightMap: { value: night },
      sunDirection: { value: sun },
    }),
    [day, night, sun],
  );
  const atmosphereUniforms = useMemo(() => ({ sunDirection: { value: sun } }), [sun]);

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <Stars radius={60} depth={30} count={2500} factor={5} saturation={0} fade speed={0} />
      <mesh>
        <sphereGeometry args={[1, 128, 96]} />
        <shaderMaterial
          vertexShader={surfaceVertex}
          fragmentShader={realisticFragment}
          uniforms={surfaceUniforms}
        />
      </mesh>
      <EarthTiles sun={sun} />
      <mesh scale={1.085}>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial
          vertexShader={surfaceVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmosphereUniforms}
          side={BackSide}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
