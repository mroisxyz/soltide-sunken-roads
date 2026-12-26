// Three.js WebGLRenderer, ACESFilmic tone mapping, procedural PMREM sky-environment
// IBL reflections (so brass, copper, and crystals gleam richly), player-tracking PCF
// directional sun shadows, bounce fill light, and dynamic atmosphere palettes.
import * as THREE from 'three';

const PALETTES = {
  goldenHour: {
    zenithColor: new THREE.Color(0x1f7ec4),
    horizonColor: new THREE.Color(0xfcd9a6),
    sunColor: new THREE.Color(0xffc773),
    fogColor: new THREE.Color(0xedd5b8),
    sunLightColor: new THREE.Color(0xffe8bf),
    fillLightColor: new THREE.Color(0x94d2f5),
    hemiSky: new THREE.Color(0xa2daf8),
    hemiGround: new THREE.Color(0xb88b62),
    shallowWater: new THREE.Color(0x20c4b8),
    deepWater: new THREE.Color(0x0e547d),
    sunIntensity: 3.15,
    fillIntensity: 0.95,
    hemiIntensity: 1.28,
  },
  highSun: {
    zenithColor: new THREE.Color(0x1f82c9),
    horizonColor: new THREE.Color(0xc9ecf2),
    sunColor: new THREE.Color(0xfff4cc),
    fogColor: new THREE.Color(0xcbe8ee),
    sunLightColor: new THREE.Color(0xfff6e0),
    fillLightColor: new THREE.Color(0x99dcff),
    hemiSky: new THREE.Color(0xb0e4ff),
    hemiGround: new THREE.Color(0x9c8b68),
    shallowWater: new THREE.Color(0x1ec8bd),
    deepWater: new THREE.Color(0x0f5a87),
    sunIntensity: 3.2,
    fillIntensity: 0.9,
    hemiIntensity: 1.3,
  },
  twilightDusk: {
    zenithColor: new THREE.Color(0x263f70),
    horizonColor: new THREE.Color(0xf29f6d),
    sunColor: new THREE.Color(0xffae5c),
    fogColor: new THREE.Color(0xc48f82),
    sunLightColor: new THREE.Color(0xffc98f),
    fillLightColor: new THREE.Color(0x7aa4e0),
    hemiSky: new THREE.Color(0x90a8dc),
    hemiGround: new THREE.Color(0x785652),
    shallowWater: new THREE.Color(0x2299a8),
    deepWater: new THREE.Color(0x13385e),
    sunIntensity: 2.75,
    fillIntensity: 1.05,
    hemiIntensity: 1.18,
  },
};

function buildProceduralSkyEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(50, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vP;
      void main() {
        float y = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 bot = vec3(0.42, 0.34, 0.28);
        vec3 mid = vec3(0.95, 0.80, 0.62);
        vec3 top = vec3(0.28, 0.58, 0.82);
        vec3 col = y < 0.5 ? mix(bot, mid, y * 2.0) : mix(mid, top, (y - 0.5) * 2.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  skyGeo.dispose();
  skyMat.dispose();
  return rt.texture;
}

export function createSceneRendererAndLighting(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe6ccb0, 0.00122);
  scene.environment = buildProceduralSkyEnvMap(renderer);

  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.4, 1800);

  const hemiLight = new THREE.HemisphereLight(0x98d2f2, 0xb0845c, 1.25);
  scene.add(hemiLight);

  // Key golden sun casting soft PCF shadows
  const sunLight = new THREE.DirectionalLight(0xffe4b8, 3.1);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 460;
  const extent = 135;
  sunLight.shadow.camera.left = -extent;
  sunLight.shadow.camera.right = extent;
  sunLight.shadow.camera.top = extent;
  sunLight.shadow.camera.bottom = -extent;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool sky-ocean bounce fill light from opposite azimuth so cliff & monument shadow faces stay sculptural
  const fillLight = new THREE.DirectionalLight(0x8bc6e8, 0.95);
  fillLight.position.set(-120, 75, 110);
  scene.add(fillLight);

  const sunDir = new THREE.Vector3(0.62, 0.42, 0.56).normalize();

  const currentPalette = {
    zenithColor: new THREE.Color(),
    horizonColor: new THREE.Color(),
    sunColor: new THREE.Color(),
    fogColor: new THREE.Color(),
    shallowWater: new THREE.Color(),
    deepWater: new THREE.Color(),
  };

  function selectPalette(timeOfDay) {
    if (timeOfDay >= 17.6 || timeOfDay < 6.4) return PALETTES.twilightDusk;
    if (timeOfDay >= 10.0 && timeOfDay <= 15.0) return PALETTES.highSun;
    return PALETTES.goldenHour;
  }

  function updateLighting(timeOfDay, focusPos) {
    const pal = selectPalette(timeOfDay);
    currentPalette.zenithColor.copy(pal.zenithColor);
    currentPalette.horizonColor.copy(pal.horizonColor);
    currentPalette.sunColor.copy(pal.sunColor);
    currentPalette.fogColor.copy(pal.fogColor);
    currentPalette.shallowWater.copy(pal.shallowWater);
    currentPalette.deepWater.copy(pal.deepWater);

    // Side-raking golden light angle so monuments, arches, and character show bright lit + rich soft shadow planes
    if (timeOfDay >= 17.6) {
      // Warm dusk light raking across western cliff lighthouse from south-west
      sunDir.set(0.45, 0.30, 0.84).normalize();
    } else if (timeOfDay >= 10.0 && timeOfDay <= 15.0) {
      sunDir.set(0.55, 0.68, 0.48).normalize();
    } else {
      // Golden hour: sun slightly left-forward/raking so aqueduct arches & Spire glow richly in warm sunlight!
      sunDir.set(0.64, 0.36, 0.68).normalize();
    }

    sunLight.position.set(
      focusPos.x + sunDir.x * 185,
      focusPos.y + sunDir.y * 185,
      focusPos.z + sunDir.z * 185,
    );
    sunLight.target.position.copy(focusPos);
    sunLight.target.updateMatrixWorld();

    fillLight.position.set(
      focusPos.x - sunDir.x * 140,
      focusPos.y + 85,
      focusPos.z - sunDir.z * 140,
    );

    sunLight.color.copy(pal.sunLightColor);
    sunLight.intensity = pal.sunIntensity;
    fillLight.color.copy(pal.fillLightColor);
    fillLight.intensity = pal.fillIntensity;
    hemiLight.color.copy(pal.hemiSky);
    hemiLight.groundColor.copy(pal.hemiGround);
    hemiLight.intensity = pal.hemiIntensity;
    scene.fog.color.copy(pal.fogColor);

    return { sunDir, palette: currentPalette };
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { renderer, scene, camera, sunLight, updateLighting };
}
