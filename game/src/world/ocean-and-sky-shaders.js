// Custom GLSL stylized turquoise reef ocean with organic fBM wave foam streaks,
// caustic sun shimmer & exponential haze, plus a painterly gradient sky dome.
import * as THREE from 'three';

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.055 + uTime * 1.25) * 0.14;
    float w2 = cos(wp.z * 0.048 - uTime * 1.0 + wp.x * 0.025) * 0.12;
    float w3 = sin((wp.x * 0.8 - wp.z * 1.1) * 0.09 + uTime * 1.9) * 0.05;
    wp.y += w1 + w2 + w3;
    vWave = w1 + w2 + w3;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  varying vec3 vWorldPos;
  varying float vWave;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbmWater(vec2 p) {
    float v = 0.0;
    v += vnoise(p) * 0.55;
    v += vnoise(p * 2.13 + vec2(3.1, -1.7)) * 0.30;
    v += vnoise(p * 4.31 + vec2(-2.4, 5.2)) * 0.15;
    return v;
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float dist = length(cameraPosition - vWorldPos);

    // Organic wind-rippled water normal (zero polka dots!)
    vec2 uv1 = vWorldPos.xz * vec2(0.075, 0.14) + vec2(uTime * 0.18, -uTime * 0.09);
    vec2 uv2 = vWorldPos.xz * vec2(0.14, 0.08) + vec2(-uTime * 0.12, uTime * 0.15);
    float n1 = fbmWater(uv1);
    float n2 = fbmWater(uv2);
    vec3 normal = normalize(vec3((n1 - 0.5) * 0.24, 1.0, (n2 - 0.5) * 0.24));

    // Shallow turquoise archipelago reef transitioning to deep cerulean sea
    float radial = smoothstep(130.0, 440.0, length(vWorldPos.xz));
    vec3 baseCol = mix(uShallowColor, uDeepColor, radial);

    // Subtle sunlit underwater caustic glow in shallow lagoon waters
    float caustic = smoothstep(0.58, 0.78, n1 * 0.6 + n2 * 0.4) * (1.0 - radial);
    baseCol += vec3(0.08, 0.18, 0.16) * caustic;

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.2);
    baseCol = mix(baseCol, uFogColor * 1.05, fresnel * 0.42);

    // Crisp sun specular path across ripples
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 84.0);
    float sheen = pow(max(dot(normal, halfVec), 0.0), 16.0) * 0.18;

    // Wind-stretched whitecap foam filaments on wave crests
    float streak = fbmWater(vWorldPos.xz * vec2(0.045, 0.18) + vec2(uTime * 0.14, 0.0));
    float foam = smoothstep(0.70, 0.84, streak + vWave * 0.45) * (1.0 - radial * 0.6);

    vec3 col = baseCol + uFoamColor * (foam * 0.36) + vec3(1.0, 0.95, 0.80) * (spec * 1.05 + sheen);

    float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 0.90);
  }
`;

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.56));

    // Subtle warm sun atmospheric glow & crisp disc
    vec3 sDir = normalize(uSunDir);
    float sunDot = max(dot(d, sDir), 0.0);
    sky += uSunColor * pow(sunDot, 9.0) * 0.36;
    sky += vec3(1.0, 0.98, 0.90) * smoothstep(0.9982, 0.9994, sunDot) * 1.1;

    // Painterly high-altitude cumulus bands
    if (d.y > 0.04) {
      vec2 uv = d.xz / (d.y + 0.28) * 1.35 + vec2(uTime * 0.006, -uTime * 0.004);
      float c = noise(uv) * 0.55 + noise(uv * 2.15 + 4.2) * 0.30 + noise(uv * 4.4 - 1.7) * 0.15;
      float cloudMask = smoothstep(0.55, 0.76, c) * smoothstep(0.04, 0.20, d.y) * (1.0 - smoothstep(0.68, 0.96, d.y));
      vec3 cloudCol = mix(vec3(1.0, 0.96, 0.90), uSunColor * 1.1, pow(sunDot, 2.0) * 0.55);
      sky = mix(sky, cloudCol, cloudMask * 0.62);
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createOceanAndSkySystem(scene) {
  const oceanGeo = new THREE.PlaneGeometry(2400, 2400, 140, 140);
  oceanGeo.rotateX(-Math.PI / 2);

  const oceanUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.38, 0.65).normalize() },
    uShallowColor: { value: new THREE.Color(0x22bcae) },
    uDeepColor: { value: new THREE.Color(0x0f5075) },
    uFoamColor: { value: new THREE.Color(0xf6fbf9) },
    uFogColor: { value: new THREE.Color(0xe6ccb0) },
    uFogDensity: { value: 0.00122 },
  };

  const oceanMat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    uniforms: oceanUniforms,
    transparent: true,
    depthWrite: false,
  });

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.renderOrder = 2;
  oceanMesh.name = 'LivingTideOcean';
  scene.add(oceanMesh);

  const skyGeo = new THREE.SphereGeometry(1350, 32, 20);
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color(0x286fa8) },
    uHorizonColor: { value: new THREE.Color(0xf6cca0) },
    uSunColor: { value: new THREE.Color(0xffbe6b) },
    uSunDir: { value: new THREE.Vector3(0.6, 0.38, 0.65).normalize() },
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'ArchipelagoSkyDome';
  scene.add(skyMesh);

  function update(elapsedTime, tideHeight, sunDir, lightingPalette, cameraPos) {
    oceanMesh.position.y = tideHeight;
    skyMesh.position.copy(cameraPos);
    oceanUniforms.uTime.value = elapsedTime;
    oceanUniforms.uSunDir.value.copy(sunDir);
    oceanUniforms.uFogColor.value.copy(lightingPalette.fogColor);
    oceanUniforms.uShallowColor.value.copy(lightingPalette.shallowWater);
    oceanUniforms.uDeepColor.value.copy(lightingPalette.deepWater);

    skyUniforms.uTime.value = elapsedTime;
    skyUniforms.uSunDir.value.copy(sunDir);
    skyUniforms.uZenithColor.value.copy(lightingPalette.zenithColor);
    skyUniforms.uHorizonColor.value.copy(lightingPalette.horizonColor);
    skyUniforms.uSunColor.value.copy(lightingPalette.sunColor);
  }

  return { oceanMesh, skyMesh, update };
}
