/**
 * GLSL for Three.js ShaderMaterial. Three injects precision, projectionMatrix,
 * modelViewMatrix, modelMatrix, cameraPosition, position, normal and uv.
 * Colours are written in display (sRGB) space everywhere, so passes compose exactly.
 */
export interface ShaderSource { vertexShader: string; fragmentShader: string }

/** Round soft points with perspective size attenuation and slow scintillation. */
export const starShader: ShaderSource = {
  vertexShader: /* glsl */ `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aPhase;
    uniform float uTime;
    uniform float uScale;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float size = aSize * uScale / max(-mv.z, 1.0);
      gl_PointSize = clamp(size, 1.0, 42.0);
      // Sub-pixel stars keep their flux by fading instead of shimmering.
      vAlpha = clamp(size, 0.25, 1.0) * (0.88 + 0.12 * sin(uTime * 1.3 + aPhase));
      vColor = aColor;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uOpacity;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      if (r > 1.0) discard;
      float core = exp(-r * r * 7.0);
      float halo = (1.0 - r) * (1.0 - r) * 0.35;
      gl_FragColor = vec4(vColor, (core + halo) * vAlpha * uOpacity);
    }`,
};

/** Spiral galaxy: a rigidly rotating density pattern with small epicyclic motion. */
export const galaxyShader: ShaderSource = {
  vertexShader: /* glsl */ `
    attribute vec4 aOrbit;
    attribute vec3 aColor;
    uniform float uTime;
    uniform float uScale;
    uniform float uRadius;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float r = aOrbit.x;
      float angle = aOrbit.y + uTime * 0.025 + 0.05 * sin(uTime * 0.18 + r * 1.7);
      vec3 p = vec3(cos(angle) * r, aOrbit.z, sin(angle) * r);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float size = aOrbit.w * uScale / max(-mv.z, 1.0);
      gl_PointSize = clamp(size, 1.0, 30.0);
      vAlpha = clamp(size, 0.3, 1.0) * (1.0 - 0.55 * smoothstep(0.55, 1.0, r / uRadius));
      vColor = aColor;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: starShader.fragmentShader,
};

const billboardVertex = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uSize;
    gl_Position = projectionMatrix * mv;
  }`;

/** Emission nebula from domain-warped value noise with dust lanes. */
export const nebulaShader: ShaderSource = {
  vertexShader: billboardVertex,
  fragmentShader: /* glsl */ `
    #ifndef OCTAVES
    #define OCTAVES 4
    #endif
    uniform float uTime;
    uniform float uSeed;
    uniform float uOpacity;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec2 vUv;
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float sum = 0.0, amp = 0.5;
      mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < OCTAVES; i++) {
        sum += amp * noise(p);
        p = turn * p * 2.03 + 17.1;
        amp *= 0.5;
      }
      return sum;
    }
    void main() {
      vec2 c = vUv - 0.5;
      float edge = 1.0 - smoothstep(0.08, 0.5, length(c));
      if (edge <= 0.001) discard;
      vec2 p = c * 4.0 + uSeed;
      vec2 warp = vec2(fbm(p + uTime * 0.008), fbm(p + 5.2 - uTime * 0.006));
      float density = fbm(p + warp * 2.2);
      float lanes = smoothstep(0.38, 0.72, fbm(p * 1.9 + warp));
      float glow = pow(smoothstep(0.28, 0.85, density), 1.7) * (1.0 - 0.75 * lanes);
      vec3 color = mix(uColorA, uColorB, smoothstep(0.3, 0.75, warp.x));
      gl_FragColor = vec4(color, glow * edge * uOpacity);
    }`,
};

/** Soft stellar halo with a faint four-point diffraction pattern. */
export const glowShader: ShaderSource = {
  vertexShader: billboardVertex,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uSpikes;
    varying vec2 vUv;
    void main() {
      vec2 c = (vUv - 0.5) * 2.0;
      float r = length(c);
      if (r > 1.0) discard;
      float core = exp(-r * r * 38.0);
      float halo = exp(-r * 5.0) * 0.55;
      float spikes = uSpikes * (exp(-abs(c.x) * 90.0) + exp(-abs(c.y) * 90.0)) * pow(1.0 - r, 3.0) * 0.5;
      float a = (core + halo + spikes) * (1.0 - smoothstep(0.7, 1.0, r));
      gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.7), a * uOpacity);
    }`,
};

/** Day/night shading for bodies lit by a point source. */
export const bodyShader: ShaderSource = {
  vertexShader: /* glsl */ `
    varying vec3 vNormalW;
    varying vec3 vPositionW;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vPositionW = world.xyz;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform vec3 uLight;
    varying vec3 vNormalW;
    varying vec3 vPositionW;
    void main() {
      vec3 n = normalize(vNormalW);
      vec3 toLight = normalize(uLight - vPositionW);
      vec3 toEye = normalize(cameraPosition - vPositionW);
      float day = smoothstep(-0.15, 0.9, dot(n, toLight));
      float rim = pow(1.0 - max(dot(n, toEye), 0.0), 3.0);
      gl_FragColor = vec4(uColor * (0.14 + 0.86 * day) + uColor * rim * 0.35, 1.0);
    }`,
};

/** Orbit and constellation lines, with an optional travelling signal. */
export const lineShader: ShaderSource = {
  vertexShader: /* glsl */ `
    attribute float aT;
    varying float vT;
    void main() {
      vT = aT;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uTime;
    uniform float uPulse;
    varying float vT;
    void main() {
      float head = fract(vT - uTime * 0.22);
      float pulse = uPulse * pow(head, 14.0);
      gl_FragColor = vec4(uColor, clamp(uOpacity + pulse, 0.0, 1.0));
    }`,
};

/** Textured plane for the observation layers. */
export const plateShader: ShaderSource = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D uMap;
    uniform float uOpacity;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(uMap, vUv).rgb;
      float edge = step(vUv.x, 0.006) + step(0.994, vUv.x) + step(vUv.y, 0.006) + step(0.994, vUv.y);
      float lum = dot(c, vec3(0.3, 0.59, 0.11));
      vec3 color = mix(c, vec3(0.56, 0.68, 0.95), min(edge, 1.0));
      gl_FragColor = vec4(color, uOpacity * mix(0.2 + 0.8 * lum, 0.9, min(edge, 1.0)));
    }`,
};

const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/** Deep-field base colour drawn behind everything. */
export const backdropShader: ShaderSource = {
  vertexShader: screenVertex,
  fragmentShader: /* glsl */ `
    uniform float uShift;
    varying vec2 vUv;
    void main() {
      vec3 deep = vec3(0.027, 0.043, 0.094);
      vec3 plate = vec3(0.047, 0.078, 0.165);
      float d = distance(vUv, vec2(0.72, 0.55 + 0.1 * sin(uShift * 0.7)));
      gl_FragColor = vec4(mix(plate, deep, smoothstep(0.0, 0.85, d)), 1.0);
    }`,
};

/**
 * Point-mass gravitational lens applied to the rendered frame. Each pixel at angle
 * theta samples the source at beta = theta - thetaE^2 * theta / |theta|^2.
 */
export const lensShader: ShaderSource = {
  vertexShader: screenVertex,
  fragmentShader: /* glsl */ `
    uniform sampler2D uScene;
    uniform vec2 uCenter;
    uniform float uEinstein;
    uniform float uAspect;
    varying vec2 vUv;
    void main() {
      vec2 theta = vUv - uCenter;
      theta.x *= uAspect;
      float r2 = dot(theta, theta);
      float e2 = uEinstein * uEinstein;
      // A softened core avoids the point-mass singularity; the taper keeps the effect local.
      float taper = exp(-r2 / max(e2 * 14.0, 1e-5));
      vec2 beta = theta - theta * (e2 / (r2 + e2 * 0.08)) * taper;
      beta.x /= uAspect;
      vec3 color = texture2D(uScene, uCenter + beta).rgb;
      // Squared by multiplication: pow() is undefined for the negative offsets inside the ring.
      float offset = (sqrt(r2) - uEinstein) / max(uEinstein * 0.08, 1e-4);
      float ring = exp(-offset * offset);
      color += color * ring * 0.45 * step(0.001, uEinstein);
      float vignette = 1.0 - 0.28 * smoothstep(0.45, 0.95, distance(vUv, vec2(0.5)));
      gl_FragColor = vec4(color * vignette, 1.0);
    }`,
};

export const ALL_SHADERS: Record<string, ShaderSource> = {
  starShader, galaxyShader, nebulaShader, glowShader, bodyShader, lineShader, plateShader, backdropShader, lensShader,
};
