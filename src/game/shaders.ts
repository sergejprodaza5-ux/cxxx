import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/** Normalized direction pointing toward the golden-hour sun disc in the sky. */
export const SUN_DIR = new THREE.Vector3(0.56, 0.34, -0.75).normalize();

export interface SkyDomeRig {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
  };
  dispose: () => void;
}

/** Custom GLSL Rayleigh/Mie atmospheric sky dome with volumetric-style fBm cumulus clouds & HDR solar halo. */
export function createSkyDome(): SkyDomeRig {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: SUN_DIR.clone() },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.03 + vec2(11.3, 4.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.15, 1.0);

        // HDR Rayleigh sky gradient with warm atmospheric horizon band
        vec3 zenith = vec3(0.16, 0.34, 0.64);
        vec3 midSky = vec3(0.44, 0.62, 0.82);
        vec3 horizon = vec3(0.95, 0.85, 0.72);
        vec3 groundTint = vec3(0.26, 0.28, 0.20);

        vec3 sky = mix(horizon, midSky, pow(max(elev, 0.0), 0.36));
        sky = mix(sky, zenith, pow(max(elev, 0.0), 1.18));

        // Mie forward scattering & HDR solar disc
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float haze = pow(sunDot, 4.2) * 0.48;
        float halo = pow(sunDot, 34.0) * 0.78;
        float disc = smoothstep(0.9983, 0.9995, sunDot) * 3.8;

        sky += vec3(1.0, 0.82, 0.56) * haze;
        sky += vec3(1.0, 0.90, 0.68) * halo;
        sky += vec3(1.6, 1.42, 1.10) * disc;

        // Subtle high-altitude cirrus veil
        if (dir.y > 0.05) {
          vec2 cirrusUv = dir.xz / (dir.y + 0.36) * 2.1 + vec2(uTime * 0.003, -uTime * 0.0015);
          float cStr = smoothstep(0.55, 0.84, fbm(cirrusUv * vec2(1.0, 2.2)));
          sky = mix(sky, vec3(0.98, 0.94, 0.88), cStr * 0.24 * smoothstep(0.05, 0.3, dir.y));
        }

        // Crisp sunlit drifting cumulus cloud layer above horizon
        if (dir.y > 0.03) {
          vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.15;
          cloudUv += vec2(uTime * 0.0085, uTime * 0.003);
          float density = fbm(cloudUv);
          float detail = fbm(cloudUv * 2.4 - vec2(uTime * 0.005, 0.0));
          float cloudMask = smoothstep(0.46, 0.72, density * 0.78 + detail * 0.24);
          cloudMask *= smoothstep(0.03, 0.2, dir.y);

          float sampleSun = fbm(cloudUv + uSunDir.xz * 0.14);
          float lit = clamp((density - sampleSun) * 2.3 + 0.66, 0.0, 1.0);
          vec3 cloudShadow = vec3(0.44, 0.49, 0.59);
          vec3 cloudLit = mix(vec3(0.99, 0.97, 0.92), vec3(1.05, 0.88, 0.64), pow(sunDot, 3.0) * 0.62);
          vec3 cloudCol = mix(cloudShadow, cloudLit, lit);
          // Silver-lining forward scatter along cloud edges
          cloudCol += vec3(1.1, 0.92, 0.7) * pow(sunDot, 7.0) * (1.0 - cloudMask * 0.6) * 0.36;

          sky = mix(sky, cloudCol, cloudMask * 0.84);
        }

        // Below horizon fallback
        sky = mix(groundTint, sky, smoothstep(-0.08, 0.03, dir.y));

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(330, 32, 20);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface RiverWaterRig {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uFogColor: { value: THREE.Color };
    uFogDensity: { value: number };
  };
  dispose: () => void;
}

/**
 * River water with real-time planar reflection (Reflector + distorted normal sampling) on GPU,
 * Beer-Lambert emerald absorption, Fresnel blend, animated shoreline foam, and sun sparkle.
 */
export function createRiverWater(fogColorHex: number, fogDensity: number, isSoftwareGl = false): RiverWaterRig {
  const geo = new THREE.PlaneGeometry(310, 24, 64, 12);

  if (!isSoftwareGl) {
    const waterShader = {
      name: 'PlanarRiverWaterShader',
      uniforms: {
        color: { value: new THREE.Color(0x1f494f) },
        tDiffuse: { value: null },
        textureMatrix: { value: new THREE.Matrix4() },
        uTime: { value: 0 },
        uSunDir: { value: SUN_DIR.clone() },
        uFogColor: { value: new THREE.Color(fogColorHex) },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        uniform float uTime;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.22 + uTime * 1.4) * 0.035 + cos(p.y * 0.38 - uTime * 1.1) * 0.025;
          vReflUv = textureMatrix * vec4(p, 1.0);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float waveHeight(vec2 p, float t) {
          float w1 = vnoise(p * 0.36 + vec2(t * 0.44, t * 0.12));
          float w2 = vnoise(p * 0.78 - vec2(t * 0.32, -t * 0.18));
          float w3 = vnoise(p * 1.45 + vec2(t * 0.18, -t * 0.24));
          return w1 * 0.58 + w2 * 0.34 + w3 * 0.08;
        }

        void main() {
          vec2 p = vWorldPos.xz;
          float eps = 0.28;
          float hC = waveHeight(p, uTime);
          float hX = waveHeight(p + vec2(eps, 0.0), uTime);
          float hZ = waveHeight(p + vec2(0.0, eps), uTime);
          vec3 normal = normalize(vec3((hC - hX) * 1.75, 1.0, (hC - hZ) * 1.75));

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);

          // Sample real planar reflection distorted by animated ripple normals
          vec4 proj = vReflUv;
          proj.xy += normal.xz * proj.w * 0.055;
          vec3 refl = texture2DProj(tDiffuse, proj).rgb;

          // Beer-Lambert emerald-teal river absorption body
          float edgeDist = abs(vUv.y - 0.5) * 2.0;
          vec3 deepCol = vec3(0.05, 0.17, 0.22);
          vec3 shallowCol = vec3(0.16, 0.33, 0.31);
          vec3 bodyCol = mix(deepCol, shallowCol, smoothstep(0.42, 0.95, edgeDist));

          // Physically inspired Fresnel blend with crisp planar reflection
          float reflWeight = clamp(0.18 + fresnel * 0.78, 0.0, 0.92);
          vec3 col = mix(bodyCol, refl * vec3(0.95, 0.96, 0.98), reflWeight);

          // Sharp golden sun specular glint across ripples
          vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
          float spec = pow(max(dot(normal, halfVec), 0.0), 110.0);
          float specSoft = pow(max(dot(normal, halfVec), 0.0), 18.0) * 0.16;
          col += vec3(1.0, 0.9, 0.66) * (spec * 1.65 + specSoft);

          // Flowing white shoreline foam & eddy streaks
          float foamNoise = vnoise(p * 1.05 + vec2(uTime * 0.95, 0.0));
          float bankFoam = smoothstep(0.75, 0.97, edgeDist + (foamNoise - 0.5) * 0.26);
          col = mix(col, vec3(0.94, 0.95, 0.9), bankFoam * 0.55);

          // Match scene exponential fog
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    };

    const reflector = new Reflector(geo, {
      clipBias: 0.004,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x1f494f,
      multisample: 0,
      shader: waterShader,
    });
    // Reflector assumes local normal (0, 0, 1); rotate the mesh to lie flat on XZ plane
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.set(0, 0.12, -18);
    reflector.renderOrder = 1;

    const rMat = reflector.material as THREE.ShaderMaterial;
    const uniforms = {
      uTime: rMat.uniforms.uTime as { value: number },
      uSunDir: rMat.uniforms.uSunDir as { value: THREE.Vector3 },
      uFogColor: rMat.uniforms.uFogColor as { value: THREE.Color },
      uFogDensity: rMat.uniforms.uFogDensity as { value: number },
    };

    return {
      mesh: reflector,
      uniforms,
      dispose: () => {
        reflector.dispose();
        geo.dispose();
        rMat.dispose();
      },
    };
  }

  // Lightweight fallback for software WebGL
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: SUN_DIR.clone() },
    uFogColor: { value: new THREE.Color(fogColorHex) },
    uFogDensity: { value: fogDensity },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.22 + uTime * 1.4) * 0.04;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        float edgeDist = abs(vUv.y - 0.5) * 2.0;
        vec3 col = mix(vec3(0.08, 0.21, 0.26), vec3(0.32, 0.52, 0.58), edgeDist * 0.7 + 0.15);
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, mix(0.88, 0.55, smoothstep(0.84, 1.0, edgeDist)));
      }
    `,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.12, -18);
  mesh.renderOrder = 1;

  return {
    mesh,
    uniforms,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface GodRaysRig {
  group: THREE.Group;
  uniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
  };
  dispose: () => void;
}

/** Volumetric golden-hour crepuscular light shafts + soft ground-hugging illuminated valley haze. */
export function createGodRays(): GodRaysRig {
  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.18 },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float hFade = smoothstep(0.0, 0.34, vUv.x) * smoothstep(1.0, 0.66, vUv.x);
        float vFade = smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float angleFade = pow(abs(dot(vWorldNormal, viewDir)), 1.4);

        // Mie forward scattering intensifies beams slightly when looking toward the sun
        float mie = 0.72 + 0.55 * pow(max(dot(-viewDir, normalize(vec3(0.56, 0.34, -0.75))), 0.0), 3.0);

        float streak = noise(vec2(vUv.x * 7.2 + uTime * 0.06, vUv.y * 2.2 - uTime * 0.09));
        float fineDust = noise(vec2(vUv.x * 16.0 - uTime * 0.04, vUv.y * 8.0 + uTime * 0.05));
        float density = (0.58 + streak * 0.42) * (0.72 + fineDust * 0.28);

        float camDist = length(cameraPosition - vWorldPos);
        float nearFade = smoothstep(10.0, 28.0, camDist);

        float alpha = hFade * vFade * angleFade * density * nearFade * uOpacity * mie;
        vec3 col = mix(vec3(1.0, 0.78, 0.46), vec3(1.0, 0.94, 0.76), vUv.y);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });

  const group = new THREE.Group();
  const rayDir = SUN_DIR.clone().normalize().negate();
  const upVec = new THREE.Vector3(0, -1, 0);
  const alignQuat = new THREE.Quaternion().setFromUnitVectors(upVec, rayDir);

  const shafts: Array<{ x: number; z: number; width: number; length: number; yaw: number; yOff: number }> = [
    { x: -18, z: 2, width: 22, length: 94, yaw: 0.2, yOff: 32 },
    { x: -16, z: 4, width: 16, length: 90, yaw: 1.75, yOff: 31 },
    { x: 2, z: -14, width: 30, length: 100, yaw: -0.35, yOff: 34 },
    { x: 6, z: -16, width: 22, length: 94, yaw: 1.25, yOff: 33 },
    { x: 30, z: -26, width: 28, length: 104, yaw: 0.15, yOff: 36 },
    { x: -34, z: -38, width: 34, length: 108, yaw: -0.25, yOff: 38 },
    { x: 18, z: -52, width: 38, length: 114, yaw: 0.45, yOff: 40 },
    { x: -24, z: 28, width: 20, length: 86, yaw: 0.9, yOff: 30 },
  ];

  const geos: THREE.BufferGeometry[] = [];
  for (const s of shafts) {
    const geo = new THREE.PlaneGeometry(s.width, s.length, 1, 1);
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    const spin = new THREE.Quaternion().setFromAxisAngle(rayDir, s.yaw);
    mesh.quaternion.multiplyQuaternions(spin, alignQuat);
    mesh.position.set(s.x, s.yOff, s.z).addScaledVector(SUN_DIR, 14);
    group.add(mesh);
  }

  // Soft ground-hugging volumetric valley haze plane over the river basin
  const hazeGeo = new THREE.PlaneGeometry(170, 56);
  hazeGeo.rotateX(-Math.PI / 2);
  geos.push(hazeGeo);
  const hazeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: uniforms.uTime },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float hn(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float ex = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float ez = smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.64, vUv.y);
        float w = hn(vUv * vec2(6.5, 3.0) + vec2(uTime * 0.035, 0.0)) * 0.6 + hn(vUv * 12.0 - vec2(uTime * 0.025, 0.0)) * 0.4;
        float a = ex * ez * smoothstep(0.28, 0.85, w) * 0.08;
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.72) * a, a);
      }
    `,
  });
  const hazeMesh = new THREE.Mesh(hazeGeo, hazeMat);
  hazeMesh.position.set(0, 2.35, -18);
  hazeMesh.renderOrder = 2;
  group.add(hazeMesh);

  return {
    group,
    uniforms,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mat.dispose();
      hazeMat.dispose();
    },
  };
}

/** Extend MeshStandardMaterial with gentle wind sway + backlit subsurface scattering (SSS) for tree crowns & cloth. */
export function applyWindSway(
  material: THREE.MeshStandardMaterial,
  amplitude: number,
  speed: number,
  timeUniform: { value: number },
  sssStrength = 0.38
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.uniforms.uSssSunDir = { value: SUN_DIR.clone() };
    shader.vertexShader = `uniform float uWindTime;\nvarying vec3 vFoliageWorld;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float hFactor = clamp(position.y * 0.45 + 0.15, 0.0, 1.0);
      vec4 wOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        wOrigin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #endif
      float phase = uWindTime * ${speed.toFixed(2)} + wOrigin.x * 0.22 + wOrigin.z * 0.17;
      transformed.x += sin(phase) * ${amplitude.toFixed(3)} * hFactor;
      transformed.z += cos(phase * 0.78) * ${(amplitude * 0.65).toFixed(3)} * hFactor;
      vFoliageWorld = wOrigin.xyz + transformed;
      `
    );

    if (sssStrength > 0.0) {
      shader.fragmentShader =
        `uniform vec3 uSssSunDir;\nvarying vec3 vFoliageWorld;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        // Subsurface scattering (warm sunlit transmission through thin needles, leaves & fabric)
        vec3 sssView = normalize(cameraPosition - vFoliageWorld);
        float sssBack = pow(max(dot(-sssView, normalize(uSssSunDir)), 0.0), 2.8);
        float sssSide = 0.25 + 0.75 * max(dot(normalize(uSssSunDir), vec3(0.0, 1.0, 0.0)), 0.0);
        gl_FragColor.rgb += gl_FragColor.rgb * vec3(1.15, 0.96, 0.34) * (sssBack * ${sssStrength.toFixed(2)} * 1.15 + sssSide * 0.04);
        #include <dithering_fragment>
        `
      );
    }
  };
}

/** Enhance alpha-cutout grass & reed material with gusting wind wave sway, root AO & golden backlit SSS. */
export function applyGrassShader(material: THREE.MeshStandardMaterial, timeUniform: { value: number }, amplitude = 0.26): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.uniforms.uSunDir = { value: SUN_DIR.clone() };
    shader.vertexShader =
      `uniform float uWindTime;\nvarying float vBladeH;\nvarying vec3 vBladeWorld;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float bladeH = clamp(uv.y, 0.0, 1.0);
      vBladeH = bladeH;
      vec4 wOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        wOrigin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #endif
      float gust = sin(uWindTime * 1.45 + wOrigin.x * 0.12 + wOrigin.z * 0.09);
      float flutter = sin(uWindTime * 3.1 + wOrigin.x * 0.65 + wOrigin.z * 0.52) * 0.28;
      float bend = bladeH * bladeH;
      transformed.x += (gust + flutter) * ${amplitude.toFixed(3)} * bend;
      transformed.z += (gust * 0.55 - flutter * 0.4) * ${amplitude.toFixed(3)} * bend;
      vBladeWorld = (wOrigin.xyz + transformed);
      `
    );

    shader.fragmentShader =
      `uniform vec3 uSunDir;\nvarying float vBladeH;\nvarying vec3 vBladeWorld;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      // Root ambient occlusion + strong golden backlit subsurface scattering on tips
      vec3 gView = normalize(cameraPosition - vBladeWorld);
      float backLit = pow(max(dot(-gView, normalize(uSunDir)), 0.0), 2.5);
      float wrapGlow = 0.5 + 0.5 * vBladeH;
      gl_FragColor.rgb *= mix(0.56, 1.12, smoothstep(0.0, 0.85, vBladeH));
      gl_FragColor.rgb += vec3(0.54, 0.42, 0.12) * backLit * vBladeH * wrapGlow * 0.58;
      #include <dithering_fragment>
      `
    );
  };
}

/**
 * Enhance terrain MeshStandardMaterial with macro world-space noise, crevice/height AO,
 * slope rock contrast, and animated drifting cumulus cloud shadows.
 */
export function applyTerrainEnhancement(
  material: THREE.MeshStandardMaterial,
  timeUniform?: { value: number },
  aoTex?: THREE.Texture
): void {
  const uTime = timeUniform ?? { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = uTime;
    if (aoTex) shader.uniforms.uTerrainAo = { value: aoTex };
    shader.vertexShader =
      `varying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNormal;\nvarying vec2 vTerrainUv;\n` +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `
      #include <worldpos_vertex>
      vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vTerrainWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
      vTerrainUv = uv;
      `
    );
    shader.fragmentShader =
      `uniform float uCloudTime;\n` +
      (aoTex ? `uniform sampler2D uTerrainAo;\n` : '') +
      `varying vec3 vTerrainWorldPos;\nvarying vec3 vTerrainWorldNormal;\nvarying vec2 vTerrainUv;\n
       float tcHash(vec2 p) {
         return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
       }
       float tcNoise(vec2 p) {
         vec2 i = floor(p);
         vec2 f = fract(p);
         f = f * f * (3.0 - 2.0 * f);
         return mix(
           mix(tcHash(i), tcHash(i + vec2(1.0, 0.0)), f.x),
           mix(tcHash(i + vec2(0.0, 1.0)), tcHash(i + vec2(1.0, 1.0)), f.x),
           f.y
         );
       }\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Smooth multi-scale macro tonal variation erasing tile repetition without speckle
        float mWave = sin(vTerrainWorldPos.x * 0.05) * cos(vTerrainWorldPos.z * 0.044);
        float mNoise = tcNoise(vTerrainWorldPos.xz * 0.065) * 0.72 + tcNoise(vTerrainWorldPos.xz * 0.14) * 0.28;
        diffuseColor.rgb *= (0.95 + mWave * 0.04 + (mNoise - 0.5) * 0.08);

        // Crevice & slope ambient occlusion (darkens concave depressions, riverbank & cliff seams)
        float heightAo = smoothstep(-1.5, 4.5, vTerrainWorldPos.y) * 0.2 + 0.8;
        float slopeAo = mix(0.78, 1.02, clamp(vTerrainWorldNormal.y, 0.0, 1.0));
        diffuseColor.rgb *= heightAo * slopeAo;
        ` +
          (aoTex
            ? `float texAo = texture2D(uTerrainAo, vTerrainUv * 16.0).r;\ndiffuseColor.rgb *= mix(0.78, 1.0, texAo);\n`
            : '') +
          `
        // Animated drifting cumulus cloud shadows projected smoothly across the valley
        vec2 cUv = vTerrainWorldPos.xz * 0.015 + vec2(uCloudTime * 0.018, uCloudTime * 0.008);
        float cPat = tcNoise(cUv) * 0.65 + tcNoise(cUv * 2.15 + vec2(4.2, 1.7)) * 0.35;
        float cloudShadow = smoothstep(0.50, 0.76, cPat);
        diffuseColor.rgb *= mix(1.03, 0.77, cloudShadow);
        `
      );
  };
}

/**
 * Clean Cinematic ShaderPass (NO film grain):
 * - Optional radial blast shockwave heat-distortion
 * - Subtle edge-aware denoise on flat regions + crisp unsharp-mask micro-clarity
 * - Balanced S-curve contrast, warm/cool split toning, smart vibrance & optical vignette
 */
export const ColorGradingShader = {
  name: 'ColorGradingShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uExposure: { value: 1.03 },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.09 },
    uVignette: { value: 0.2 },
    uClarity: { value: 0.22 },
    uBlastCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uBlastStrength: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uExposure;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uClarity;
    uniform vec2 uBlastCenter;
    uniform float uBlastStrength;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;

      // Subtle radial shockwave heat distortion during heavy explosions
      if (uBlastStrength > 0.001) {
        vec2 toBlast = uv - uBlastCenter;
        float aspect = uResolution.x / max(1.0, uResolution.y);
        vec2 scaled = vec2(toBlast.x * aspect, toBlast.y);
        float d = length(scaled);
        float wave = sin(d * 42.0 - uTime * 22.0) * exp(-d * 7.5);
        uv += normalize(toBlast + vec2(1e-5)) * wave * uBlastStrength * 0.012;
        uv = clamp(uv, 0.001, 0.999);
      }

      vec2 texelStep = 1.0 / max(uResolution, vec2(1.0));
      vec4 base = texture2D(tDiffuse, uv);
      vec3 cN = texture2D(tDiffuse, uv + vec2(0.0, texelStep.y)).rgb;
      vec3 cS = texture2D(tDiffuse, uv - vec2(0.0, texelStep.y)).rgb;
      vec3 cE = texture2D(tDiffuse, uv + vec2(texelStep.x, 0.0)).rgb;
      vec3 cW = texture2D(tDiffuse, uv - vec2(texelStep.x, 0.0)).rgb;
      vec3 blur = (cN + cS + cE + cW) * 0.25;

      // Edge-aware smoothing on low-contrast noisy pixels, crisp clarity on real edges
      vec3 detail = base.rgb - blur;
      float edge = dot(abs(detail), vec3(0.333));
      vec3 col = mix(blur, base.rgb + detail * uClarity, smoothstep(0.008, 0.045, edge));

      col *= uExposure;

      // Balanced cinematic S-curve contrast around mid-grey
      vec3 curved = mix(col, col * col * (3.0 - 2.0 * col), 0.14);
      col = max(vec3(0.0), (curved - 0.5) * uContrast + 0.5);

      // Warm golden highlights / cool slate-blue shadows split toning
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.95, 0.98, 1.04);
      vec3 highlightTint = vec3(1.04, 1.01, 0.94);
      col *= mix(shadowTint, highlightTint, smoothstep(0.2, 0.85, luma));

      // Smart vibrance boost (preserves clean skin/sky gradients)
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      col = mix(vec3(luma), col, uSaturation + (1.0 - sat) * 0.07);

      // Soft optical lens vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.38, 0.9, length(d)) * uVignette;
      col = max(vec3(0.0), col * vig);

      gl_FragColor = vec4(col, base.a);
    }
  `,
};

/**
 * Bake a true procedural HDRI equirectangular environment texture (HalfFloat) with intense sun disc,
 * Rayleigh/Mie scattering, warm sunlit clouds, and verdant ground bounce, converted via PMREMGenerator.
 */
export function createOutdoorEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const w = 256;
  const h = 128;
  const data = new Uint16Array(w * h * 4);
  const sun = SUN_DIR.clone().normalize();
  const dir = new THREE.Vector3();

  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const phi = (1.0 - v) * Math.PI; // 0 = zenith, PI = nadir
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const theta = u * Math.PI * 2;
      dir.set(sinP * Math.cos(theta), cosP, sinP * Math.sin(theta));

      let r = 0;
      let g = 0;
      let b = 0;

      if (dir.y >= 0) {
        const t = Math.pow(dir.y, 0.45);
        r = THREE.MathUtils.lerp(1.45, 0.28, t);
        g = THREE.MathUtils.lerp(1.22, 0.52, t);
        b = THREE.MathUtils.lerp(0.95, 0.92, t);

        const sunDot = Math.max(0, dir.dot(sun));
        const halo = Math.pow(sunDot, 22) * 2.4;
        const disc = Math.pow(sunDot, 420) * 16.0;
        r += 1.0 * halo + 1.15 * disc;
        g += 0.84 * halo + 0.98 * disc;
        b += 0.58 * halo + 0.72 * disc;
      } else {
        const gt = Math.pow(-dir.y, 0.48);
        r = THREE.MathUtils.lerp(0.88, 0.22, gt);
        g = THREE.MathUtils.lerp(0.76, 0.26, gt);
        b = THREE.MathUtils.lerp(0.58, 0.16, gt);
      }

      const idx = (y * w + x) * 4;
      data[idx] = THREE.DataUtils.toHalfFloat(r);
      data[idx + 1] = THREE.DataUtils.toHalfFloat(g);
      data[idx + 2] = THREE.DataUtils.toHalfFloat(b);
      data[idx + 3] = THREE.DataUtils.toHalfFloat(1.0);
    }
  }

  const hdrTex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.colorSpace = THREE.LinearSRGBColorSpace;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const envTex = pmrem.fromEquirectangular(hdrTex).texture;
  hdrTex.dispose();
  pmrem.dispose();
  return envTex;
}
