export const surfaceVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPositionW;

void main() {
  vUv = uv;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPositionW = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const realisticFragment = /* glsl */ `
uniform sampler2D dayMap;
uniform sampler2D nightMap;
uniform vec3 sunDirection;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPositionW;

void main() {
  vec3 normal = normalize(vNormalW);
  vec3 view = normalize(cameraPosition - vPositionW);
  float sun = dot(normal, sunDirection);
  float daylight = smoothstep(-0.1, 0.22, sun);

  vec3 surface = texture2D(dayMap, vUv).rgb;
  vec3 day = surface * mix(0.8, 1.9, clamp(sun, 0.0, 1.0));

  vec3 night = texture2D(nightMap, vUv).rgb * 1.5;
  vec3 color = mix(night, day, daylight);

  float rim = pow(1.0 - max(dot(normal, view), 0.0), 4.0);
  color += vec3(0.16, 0.42, 0.95) * rim * mix(0.05, 0.6, daylight);

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 sunDirection;
varying vec3 vNormalW;
varying vec3 vPositionW;

void main() {
  vec3 normal = normalize(vNormalW);
  vec3 view = normalize(cameraPosition - vPositionW);
  // 0 at the outer edge of the shell, 1 where it meets the Earth's outline.
  float depth = clamp(-dot(normal, view) / 0.39, 0.0, 1.0);
  float daylight = smoothstep(-0.35, 0.45, dot(normal, sunDirection));
  float glow = pow(depth, 7.0) * mix(0.03, 0.7, daylight);

  gl_FragColor = vec4(vec3(0.2, 0.5, 1.0) * glow, 1.0);
  #include <colorspace_fragment>
}
`;

export const minimalFragment = /* glsl */ `
uniform sampler2D landMask;
uniform vec3 landColor;
uniform vec3 seaColor;
uniform vec3 shadeColor;
uniform float shadeStrength;
uniform vec3 sunDirection;
varying vec2 vUv;
varying vec3 vNormalW;

void main() {
  float land = smoothstep(0.35, 0.65, texture2D(landMask, vUv).r);
  float night = 1.0 - smoothstep(-0.05, 0.05, dot(normalize(vNormalW), sunDirection));
  vec3 color = mix(mix(seaColor, landColor, land), shadeColor, night * shadeStrength);

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

/** Reads a weather image, blended between the two model steps around now. */
const stepSampler = /* glsl */ `
uniform sampler2D fromMap;
uniform sampler2D toMap;
uniform float blend;
uniform vec2 gridSize;
varying vec2 vUv;

/** Grid points sit on the poles and on 180° W, while texture samples sit in the middle of pixels. */
vec2 toDataUv(vec2 sphereUv) {
  return vec2(sphereUv.x + 0.5 / gridSize.x, (sphereUv.y * (gridSize.y - 1.0) + 0.5) / gridSize.y);
}

vec4 sampleSteps() {
  vec2 dataUv = toDataUv(vUv);
  return mix(texture2D(fromMap, dataUv), texture2D(toMap, dataUv), blend);
}
`;

export const temperatureFragment = /* glsl */ `
${stepSampler}
uniform vec2 byteScale;
uniform vec2 colorRange;
uniform sampler2D ramp;
uniform float opacity;

void main() {
  float celsius = byteScale.x + sampleSteps().r * byteScale.y;
  float position = (celsius - colorRange.x) / (colorRange.y - colorRange.x);

  gl_FragColor = vec4(texture2D(ramp, vec2(position, 0.5)).rgb, opacity);
  #include <colorspace_fragment>
}
`;

export const precipitationFragment = /* glsl */ `
${stepSampler}
uniform sampler2D rainRamp;
uniform sampler2D snowRamp;
uniform float opacity;

void main() {
  vec2 rainSnow = sampleSteps().rg;
  // Added up, so there is no gap where rain turns into snow.
  float level = min(rainSnow.r + rainSnow.g, 1.0);
  float snowShare = rainSnow.g / max(rainSnow.r + rainSnow.g, 0.001);
  vec3 rain = texture2D(rainRamp, vec2(level, 0.5)).rgb;
  vec3 snow = texture2D(snowRamp, vec2(level, 0.5)).rgb;

  gl_FragColor = vec4(mix(rain, snow, snowShare), smoothstep(0.0, 0.25, level) * opacity);
  #include <colorspace_fragment>
}
`;

export const cloudFragment = /* glsl */ `
${stepSampler}
uniform float detail;
uniform vec3 dayColor;
uniform vec3 nightColor;
uniform float maxOpacity;
uniform vec3 sunDirection;
varying vec3 vNormalW;

/** Smooth (cubic) sampling from four reads, because plain sampling shows the coarse grid up close. */
float sampleSmooth(sampler2D map, vec2 dataUv) {
  vec2 position = dataUv * gridSize - 0.5;
  vec2 f = fract(position);
  vec2 cell = position - f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 low = (cell - 0.5 + w1 / (w0 + w1)) / gridSize;
  vec2 high = (cell + 1.5 + w3 / (w2 + w3)) / gridSize;
  vec2 share = w2 + w3;
  return mix(
    mix(texture2D(map, low).r, texture2D(map, vec2(high.x, low.y)).r, share.x),
    mix(texture2D(map, vec2(low.x, high.y)).r, texture2D(map, high).r, share.x),
    share.y
  );
}

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(
    mix(mix(hash(cell), hash(cell + e.yxx), f.x), mix(hash(cell + e.xyx), hash(cell + e.yyx), f.x), f.y),
    mix(mix(hash(cell + e.xxy), hash(cell + e.yxy), f.x), mix(hash(cell + e.xyy), hash(cell + e.yyy), f.x), f.y),
    f.z
  );
}

/** Made-up structure finer than the data, between -1 and 1. Layers too fine for the screen are left out. */
float fineStructure(vec3 point) {
  float pixel = max(length(dFdx(point)), length(dFdy(point)));
  float frequency = 110.0;
  float strength = 0.5;
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    float visible = 1.0 - smoothstep(0.15, 0.45, frequency * pixel);
    if (visible <= 0.0) break;
    total += (noise(point * frequency) * 2.0 - 1.0) * strength * visible;
    frequency *= 2.1;
    strength *= 0.6;
  }
  return total;
}

void main() {
  vec2 dataUv = toDataUv(vUv);
  float cover = mix(sampleSmooth(fromMap, dataUv), sampleSmooth(toMap, dataUv), blend);
  // Strongest at half cover, so clear sky stays clear and solid cloud stays solid.
  if (detail > 0.0) {
    cover = clamp(cover + fineStructure(normalize(vNormalW)) * detail * 4.0 * cover * (1.0 - cover), 0.0, 1.0);
  }

  float sun = dot(normalize(vNormalW), sunDirection);
  float daylight = smoothstep(-0.1, 0.22, sun);
  vec3 lit = dayColor * mix(0.62, 1.0, clamp(sun * 1.6, 0.0, 1.0));

  gl_FragColor = vec4(mix(nightColor, lit, daylight), cover * maxOpacity);
  #include <colorspace_fragment>
}
`;

/**
 * Draws one streak per instance. Each streak slides along a precalculated path, then moves on
 * to another path, so nothing has to be sent to the graphics card while it runs.
 */
export const windVertex = /* glsl */ `
uniform highp sampler2D paths;
uniform float cycles;
uniform float trail;
uniform float lineWidth;
uniform vec2 screenSize;
varying float vAlong;
varying float vAcross;
varying float vStrength;

const float RADIUS = 1.004;
const int ROW_STEP = 7919;

float random(int seed) {
  return fract(sin(float(seed) * 12.9898) * 43758.5453);
}

vec4 pathPoint(int row, float progress) {
  int last = textureSize(paths, 0).x - 1;
  float position = clamp(progress, 0.0, 1.0) * float(last);
  int index = min(int(position), last - 1);
  return mix(
    texelFetch(paths, ivec2(index, row), 0),
    texelFetch(paths, ivec2(index + 1, row), 0),
    position - float(index)
  );
}

vec4 toClip(vec3 point) {
  return projectionMatrix * modelViewMatrix * vec4(normalize(point) * RADIUS, 1.0);
}

void main() {
  float cycle = cycles + random(gl_InstanceID);
  int row = (gl_InstanceID + int(cycle) * ROW_STEP) % textureSize(paths, 0).y;
  float head = fract(cycle) * (1.0 + trail);
  float progress = clamp(head - trail * (1.0 - position.x), 0.0, 1.0);

  vec4 point = pathPoint(row, progress);
  vec4 clip = toClip(point.xyz);
  vec4 before = toClip(pathPoint(row, progress - 0.01).xyz);
  vec4 after = toClip(pathPoint(row, progress + 0.01).xyz);
  vec2 direction = (after.xy / after.w - before.xy / before.w) * screenSize;
  float size = length(direction);
  vec2 side = size > 1e-5 ? vec2(-direction.y, direction.x) / size : vec2(0.0);
  clip.xy += side * position.y * lineWidth / screenSize * clip.w;
  gl_Position = clip;

  float fadeIn = smoothstep(0.0, 0.12, head);
  float fadeOut = 1.0 - smoothstep(1.0, 1.0 + trail, head);
  vAlong = position.x;
  vAcross = position.y;
  vStrength = fadeIn * fadeOut * mix(0.35, 1.0, smoothstep(1.0, 12.0, point.w));
}
`;

export const windFragment = /* glsl */ `
uniform vec3 lineColor;
uniform vec3 edgeColor;
uniform float edgeOpacity;
varying float vAlong;
varying float vAcross;
varying float vStrength;

void main() {
  float distanceToCenter = abs(vAcross);
  float core = 1.0 - smoothstep(0.3, 0.6, distanceToCenter);
  float edge = (1.0 - smoothstep(0.5, 1.0, distanceToCenter)) * edgeOpacity;
  float alpha = max(core, edge) * vStrength * vAlong;

  gl_FragColor = vec4(mix(edgeColor, lineColor, core), alpha);
  #include <colorspace_fragment>
}
`;
