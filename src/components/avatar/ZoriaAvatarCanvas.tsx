import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  AVATAR_INTERACTION_CATALOG,
  DEFAULT_AVATAR_PRIMARY_COLOR,
} from './interactionCatalog';
import type {
  AvatarBaseState,
  AvatarInteractionCode,
  AvatarPresetId,
} from './types';

export interface ZoriaAvatarCanvasProps {
  modelUrl: string;
  presetId: AvatarPresetId;
  primaryColor: string;
  baseState: AvatarBaseState;
  interactionCode: AvatarInteractionCode | null;
  interactionToken: string | null;
  interactive: boolean;
  onInteractionEnd?: (code: AvatarInteractionCode) => void;
  onLoadReady?: () => void;
  onLoadError?: () => void;
}

interface PresetLightingConfig {
  keyColor: string;
  keyIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimAccentColor: string;
  rimBlendRatio: number;
  rimIntensity: number;
  pedestalAccentColor: string;
  pedestalOpacity: number;
  ringOpacity: number;
  exposure: number;
  envIntensity: number;
}

const PRESET_LIGHTING: Record<AvatarPresetId, PresetLightingConfig> = {
  executive: {
    keyColor: '#FFF9F2',
    keyIntensity: 1.75,
    hemiSkyColor: '#E2ECFF',
    hemiGroundColor: '#1E293B',
    hemiIntensity: 0.95,
    fillColor: '#DBEAFE',
    fillIntensity: 0.58,
    rimAccentColor: '#1E3A8A',
    rimBlendRatio: 0.35,
    rimIntensity: 1.45,
    pedestalAccentColor: '#0F172A',
    pedestalOpacity: 0.24,
    ringOpacity: 0.58,
    exposure: 1.0,
    envIntensity: 0.18,
  },
  tech: {
    keyColor: '#ECFEFF',
    keyIntensity: 1.85,
    hemiSkyColor: '#CFFAFE',
    hemiGroundColor: '#0F172A',
    hemiIntensity: 1.0,
    fillColor: '#A5F3FC',
    fillIntensity: 0.66,
    rimAccentColor: '#06B6D4',
    rimBlendRatio: 0.6,
    rimIntensity: 2.1,
    pedestalAccentColor: '#06B6D4',
    pedestalOpacity: 0.34,
    ringOpacity: 0.8,
    exposure: 1.02,
    envIntensity: 0.22,
  },
  friendly: {
    keyColor: '#FFF7ED',
    keyIntensity: 1.78,
    hemiSkyColor: '#FFFFFF',
    hemiGroundColor: '#475569',
    hemiIntensity: 1.05,
    fillColor: '#E0F2FE',
    fillIntensity: 0.64,
    rimAccentColor: '#60A5FA',
    rimBlendRatio: 0.42,
    rimIntensity: 1.5,
    pedestalAccentColor: '#38BDF8',
    pedestalOpacity: 0.26,
    ringOpacity: 0.62,
    exposure: 1.02,
    envIntensity: 0.2,
  },
  minimal: {
    keyColor: '#FFFFFF',
    keyIntensity: 1.7,
    hemiSkyColor: '#F8FAFC',
    hemiGroundColor: '#64748B',
    hemiIntensity: 1.08,
    fillColor: '#F1F5F9',
    fillIntensity: 0.62,
    rimAccentColor: '#94A3B8',
    rimBlendRatio: 0.45,
    rimIntensity: 1.25,
    pedestalAccentColor: '#94A3B8',
    pedestalOpacity: 0.18,
    ringOpacity: 0.44,
    exposure: 1.0,
    envIntensity: 0.16,
  },
};

const TARGET_MODEL_HEIGHT = 1.8;
const CAMERA_FOV_DEG = 32;
const CROSS_FADE_SECONDS = 0.28;
const MAX_PIXEL_RATIO = 2;
const MAX_YAW_RAD = 0.22;
const MAX_PITCH_RAD = 0.065;
const POINTER_LERP = 0.085;
const SAFE_HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function resolveSafeColor(color: string): THREE.Color {
  const trimmed = color.trim();
  const safeHex = SAFE_HEX_COLOR_PATTERN.test(trimmed)
    ? trimmed
    : DEFAULT_AVATAR_PRIMARY_COLOR;
  return new THREE.Color(safeHex);
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return 'WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window;
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = size;
  shadowCanvas.height = size;
  const ctx = shadowCanvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.48,
  );
  gradient.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  gradient.addColorStop(0.42, 'rgba(15, 23, 42, 0.16)');
  gradient.addColorStop(0.75, 'rgba(15, 23, 42, 0.04)');
  gradient.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(shadowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPedestalGlowTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = size;
  glowCanvas.height = size;
  const ctx = glowCanvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.28)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(glowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function isTexture(value: unknown): value is THREE.Texture {
  return value instanceof THREE.Texture;
}

function tuneLoadedMaterial(material: THREE.Material): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) {
    return;
  }

  const name = material.name.toLowerCase();
  const isFabric = name.includes('top') || name.includes('bottom');
  const isSkin = name.includes('body');
  const isHair = name.includes('hair') || name.includes('eyelash');
  const isShoes = name.includes('shoe');

  if (isFabric) {
    material.metalness = 0;
    material.roughness = 0.96;
    material.envMapIntensity = 0.12;
  } else if (isSkin) {
    material.metalness = 0;
    material.roughness = Math.max(material.roughness, 0.78);
    material.envMapIntensity = 0.16;
  } else if (isHair) {
    material.metalness = 0;
    material.roughness = Math.max(material.roughness, 0.72);
    material.envMapIntensity = 0.22;
  } else if (isShoes) {
    material.metalness = 0.04;
    material.roughness = Math.max(material.roughness, 0.68);
    material.envMapIntensity = 0.26;
  } else {
    material.envMapIntensity = 0.2;
  }

  if (material instanceof THREE.MeshPhysicalMaterial) {
    if (isFabric) {
      material.specularIntensity = 0.04;
      material.specularIntensityMap = null;
      material.specularColorMap = null;
      material.roughnessMap = null;
      material.metalnessMap = null;
    } else if (isSkin) {
      material.specularIntensity = 0.1;
      material.specularIntensityMap = null;
      material.specularColorMap = null;
      material.roughnessMap = null;
      material.metalnessMap = null;
    } else if (isHair) {
      material.specularIntensity = 0.18;
      material.specularIntensityMap = null;
      material.specularColorMap = null;
    } else if (isShoes) {
      material.specularIntensity = 0.2;
      material.specularIntensityMap = null;
      material.specularColorMap = null;
    }
  }

  material.needsUpdate = true;
}

function disposeMaterial(material: THREE.Material): void {
  const record = material as unknown as Record<string, unknown>;
  const disposedTextures = new Set<THREE.Texture>();

  for (const key of Object.keys(record)) {
    const value = record[key];
    if (isTexture(value) && !disposedTextures.has(value)) {
      disposedTextures.add(value);
      value.dispose();
    }
  }
  material.dispose();
}

function disposeObjectTree(
  root: THREE.Object3D,
  extraTextures?: ReadonlySet<THREE.Texture>,
): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
      if (object.geometry instanceof THREE.BufferGeometry) {
        geometries.add(object.geometry);
      }
      if (Array.isArray(object.material)) {
        for (const mat of object.material) {
          materials.add(mat);
        }
      } else if (object.material instanceof THREE.Material) {
        materials.add(object.material);
      }
    }
  });

  for (const geometry of geometries) {
    geometry.dispose();
  }
  for (const material of materials) {
    disposeMaterial(material);
  }
  if (extraTextures) {
    for (const texture of extraTextures) {
      texture.dispose();
    }
  }
}

function computePosedBoundingBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  let hasPoint = false;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) {
      return;
    }
    const geometry = child.geometry;
    if (!(geometry instanceof THREE.BufferGeometry)) {
      return;
    }
    const posAttr = geometry.getAttribute('position');
    if (!posAttr) {
      return;
    }

    if (child instanceof THREE.SkinnedMesh && child.skeleton) {
      child.skeleton.update();
    }

    const count = posAttr.count;
    for (let index = 0; index < count; index += 1) {
      child.getVertexPosition(index, vertex);
      vertex.applyMatrix4(child.matrixWorld);
      box.expandByPoint(vertex);
      hasPoint = true;
    }
  });

  if (!hasPoint) {
    box.setFromObject(root);
  }

  return box;
}

interface SceneHandles {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  pedestalMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  outerRingMat: THREE.MeshBasicMaterial;
  applyLighting: (preset: AvatarPresetId, colorHex: string) => void;
  updateCameraFraming: (width: number, height: number) => void;
  syncPlayback: (opts: {
    baseState: AvatarBaseState;
    interactionCode: AvatarInteractionCode | null;
    interactionToken: string | null;
    forceRestartInteraction: boolean;
  }) => void;
  applyReducedMotion: (reduced: boolean) => void;
  renderFrame: () => void;
}

export function ZoriaAvatarCanvas({
  modelUrl,
  presetId,
  primaryColor,
  baseState,
  interactionCode,
  interactionToken,
  interactive,
  onInteractionEnd,
  onLoadReady,
  onLoadError,
}: ZoriaAvatarCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<SceneHandles | null>(null);

  const presetIdRef = useRef<AvatarPresetId>(presetId);
  const primaryColorRef = useRef<string>(primaryColor);
  const baseStateRef = useRef<AvatarBaseState>(baseState);
  const interactionCodeRef = useRef<AvatarInteractionCode | null>(interactionCode);
  const interactionTokenRef = useRef<string | null>(interactionToken);
  const interactiveRef = useRef<boolean>(interactive);
  const onInteractionEndRef = useRef(onInteractionEnd);
  const onLoadReadyRef = useRef(onLoadReady);
  const onLoadErrorRef = useRef(onLoadError);
  const lastHandledTokenRef = useRef<string | null>(null);

  useEffect(() => {
    presetIdRef.current = presetId;
  }, [presetId]);

  useEffect(() => {
    primaryColorRef.current = primaryColor;
  }, [primaryColor]);

  useEffect(() => {
    baseStateRef.current = baseState;
  }, [baseState]);

  useEffect(() => {
    interactionCodeRef.current = interactionCode;
  }, [interactionCode]);

  useEffect(() => {
    interactionTokenRef.current = interactionToken;
  }, [interactionToken]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    onInteractionEndRef.current = onInteractionEnd;
  }, [onInteractionEnd]);

  useEffect(() => {
    onLoadReadyRef.current = onLoadReady;
  }, [onLoadReady]);

  useEffect(() => {
    onLoadErrorRef.current = onLoadError;
  }, [onLoadError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    if (!detectWebGLSupport()) {
      onLoadErrorRef.current?.();
      return undefined;
    }

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'block h-full w-full';
    canvas.style.display = 'block';

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      onLoadErrorRef.current?.();
      return undefined;
    }

    let isDisposed = false;
    let rafId: number | null = null;
    let interactionTimer: number | null = null;
    let loadedModel: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let currentBaseAction: THREE.AnimationAction | null = null;
    let activeInteractionAction: THREE.AnimationAction | null = null;
    let activeInteractionCode: AvatarInteractionCode | null = null;
    let activePlaybackSeq = 0;
    let reducedMotion = readReducedMotion();

    const actions = new Map<string, THREE.AnimationAction>();
    const detachedModelTextures = new Set<THREE.Texture>();
    const framedBounds = {
      height: TARGET_MODEL_HEIGHT,
      width: 0.92,
      depth: 0.56,
    };
    const pointerTarget = { x: 0, y: 0 };
    const currentRotation = { x: 0, y: 0 };

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = PRESET_LIGHTING[presetIdRef.current].exposure;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();

    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    let roomEnv: RoomEnvironment | null = null;
    try {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      scene.environmentIntensity = PRESET_LIGHTING[presetIdRef.current].envIntensity;
    } catch {
      scene.environment = null;
    }

    const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, 3 / 4, 0.1, 40);
    const lookTarget = new THREE.Vector3(0, TARGET_MODEL_HEIGHT * 0.48, 0);

    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#475569', 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF9F2', 2.35);
    keyLight.position.set(2.4, 4.2, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -0.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#E0F2FE', 0.8);
    fillLight.position.set(-2.6, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#2563EB', 1.7);
    rimLight.position.set(-1.6, 2.8, -3.2);
    scene.add(rimLight);

    // Pedestal/halo y sombra de contacto en el suelo (Y = 0)
    const floorGroup = new THREE.Group();
    scene.add(floorGroup);

    const shadowTexture = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.002;
    floorGroup.add(shadowMesh);

    const pedestalGlowTex = createPedestalGlowTexture();
    const pedestalGeo = new THREE.CircleGeometry(0.68, 64);
    const pedestalMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      map: pedestalGlowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.26,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.rotation.x = -Math.PI / 2;
    pedestalMesh.position.y = 0.001;
    floorGroup.add(pedestalMesh);

    const ringGeo = new THREE.RingGeometry(0.51, 0.545, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(DEFAULT_AVATAR_PRIMARY_COLOR),
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.004;
    floorGroup.add(ringMesh);

    const outerRingGeo = new THREE.RingGeometry(0.62, 0.635, 72);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(DEFAULT_AVATAR_PRIMARY_COLOR),
      transparent: true,
      depthWrite: false,
      opacity: 0.25,
      side: THREE.DoubleSide,
    });
    const outerRingMesh = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRingMesh.rotation.x = -Math.PI / 2;
    outerRingMesh.position.y = 0.003;
    floorGroup.add(outerRingMesh);

    const characterPivot = new THREE.Group();
    scene.add(characterPivot);

    const applyLighting = (preset: AvatarPresetId, colorHex: string) => {
      const cfg = PRESET_LIGHTING[preset];
      const brandColor = resolveSafeColor(colorHex);
      const rimAccent = new THREE.Color(cfg.rimAccentColor);
      const blendedRim = brandColor.clone().lerp(rimAccent, cfg.rimBlendRatio);
      const pedestalColor = brandColor
        .clone()
        .lerp(new THREE.Color(cfg.pedestalAccentColor), 0.38);

      hemiLight.color.set(cfg.hemiSkyColor);
      hemiLight.groundColor.set(cfg.hemiGroundColor);
      hemiLight.intensity = cfg.hemiIntensity;

      keyLight.color.set(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;

      fillLight.color.set(cfg.fillColor);
      fillLight.intensity = cfg.fillIntensity;

      rimLight.color.copy(blendedRim);
      rimLight.intensity = cfg.rimIntensity;

      pedestalMat.color.copy(pedestalColor);
      pedestalMat.opacity = cfg.pedestalOpacity;

      ringMat.color.copy(brandColor);
      ringMat.opacity = cfg.ringOpacity;

      outerRingMat.color.copy(pedestalColor);
      outerRingMat.opacity = cfg.ringOpacity * 0.42;

      renderer.toneMappingExposure = cfg.exposure;
      if (scene.environment) {
        scene.environmentIntensity = cfg.envIntensity;
      }
    };

    const updateCameraFraming = (width: number, height: number) => {
      const safeWidth = Math.max(width, 1);
      const safeHeight = Math.max(height, 1);
      const aspect = safeWidth / safeHeight;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
      renderer.setSize(safeWidth, safeHeight, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      // Margen superior e inferior para manos en alto, halo y etiqueta inferior
      const paddedHeight = framedBounds.height * 1.24;
      const paddedWidth = Math.max(framedBounds.width * 1.38, 1.26);
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const tanHalfVFov = Math.tan(vFov / 2);
      const hFov = 2 * Math.atan(tanHalfVFov * aspect);
      const tanHalfHFov = Math.tan(hFov / 2);

      const distForHeight = paddedHeight / 2 / tanHalfVFov;
      const distForWidth = paddedWidth / 2 / Math.max(tanHalfHFov, 0.05);
      const distance = Math.max(distForHeight, distForWidth) + framedBounds.depth * 0.55;

      // Apunta ligeramente por debajo del centro geométrico para dar aire a la cabeza
      // y mostrar el pedestal completo por encima de la etiqueta inferior.
      lookTarget.set(0, framedBounds.height * 0.46, 0);
      camera.position.set(0, framedBounds.height * 0.5, distance);
      camera.lookAt(lookTarget);
    };

    const renderFrame = () => {
      if (isDisposed) {
        return;
      }
      renderer.render(scene, camera);
    };

    const clearInteractionTimer = () => {
      if (interactionTimer !== null) {
        window.clearTimeout(interactionTimer);
        interactionTimer = null;
      }
    };

    const transitionToBaseState = (nextBase: AvatarBaseState, immediate = false) => {
      if (!mixer) {
        return;
      }
      const nextAction = actions.get(nextBase) ?? actions.get('espera_viva');
      if (!nextAction) {
        return;
      }

      if (reducedMotion) {
        const idleAction = actions.get('espera_viva') ?? nextAction;
        mixer.stopAllAction();
        idleAction.reset();
        idleAction.setLoop(THREE.LoopRepeat, Infinity);
        idleAction.clampWhenFinished = false;
        idleAction.setEffectiveWeight(1);
        idleAction.setEffectiveTimeScale(1);
        idleAction.play();
        mixer.update(0);
        idleAction.paused = true;
        currentBaseAction = idleAction;
        activeInteractionAction = null;
        activeInteractionCode = null;
        renderFrame();
        return;
      }

      nextAction.enabled = true;
      nextAction.paused = false;
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);

      const previousAction = activeInteractionAction ?? currentBaseAction;
      if (previousAction && previousAction !== nextAction) {
        if (immediate) {
          previousAction.stop();
          nextAction.reset().play();
        } else {
          nextAction.reset().play();
          previousAction.crossFadeTo(nextAction, CROSS_FADE_SECONDS, false);
        }
      } else if (previousAction !== nextAction || !nextAction.isRunning()) {
        nextAction.reset().play();
      }

      currentBaseAction = nextAction;
      activeInteractionAction = null;
      activeInteractionCode = null;
    };

    const finishActiveInteraction = (seq: number) => {
      if (isDisposed || seq !== activePlaybackSeq) {
        return;
      }
      clearInteractionTimer();
      const finishedCode = activeInteractionCode;
      if (!finishedCode) {
        return;
      }
      activeInteractionCode = null;
      if (!reducedMotion) {
        transitionToBaseState(baseStateRef.current, false);
      } else {
        activeInteractionAction = null;
      }
      onInteractionEndRef.current?.(finishedCode);
    };

    const playInteraction = (
      code: AvatarInteractionCode,
      token: string | null,
      forceRestart: boolean,
    ) => {
      if (!mixer) {
        return;
      }
      if (!forceRestart && token !== null && token === lastHandledTokenRef.current) {
        return;
      }
      lastHandledTokenRef.current = token;
      clearInteractionTimer();
      activePlaybackSeq += 1;
      const currentSeq = activePlaybackSeq;
      activeInteractionCode = code;

      if (reducedMotion) {
        // En movimiento reducido mantenemos pose limpia de espera_viva (frame 0 pausado)
        // y restauramos `activeInteractionCode` DESPUÉS de `transitionToBaseState` para
        // que `finishActiveInteraction` notifique el fin tras la duración del acento visual.
        transitionToBaseState('espera_viva', true);
        activeInteractionCode = code;
        const accentDuration = AVATAR_INTERACTION_CATALOG[code].durationMs;
        interactionTimer = window.setTimeout(() => {
          finishActiveInteraction(currentSeq);
        }, accentDuration);
        return;
      }

      const nextAction = actions.get(code);
      if (!nextAction) {
        const fallbackMs = AVATAR_INTERACTION_CATALOG[code].durationMs;
        interactionTimer = window.setTimeout(() => {
          finishActiveInteraction(currentSeq);
        }, fallbackMs);
        return;
      }

      const previousAction = activeInteractionAction ?? currentBaseAction;

      nextAction.enabled = true;
      nextAction.paused = false;
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);

      if (previousAction && previousAction !== nextAction) {
        nextAction.reset().play();
        previousAction.crossFadeTo(nextAction, CROSS_FADE_SECONDS, false);
      } else {
        // Repetición consecutiva del mismo clip: reinicia desde time = 0 inmediatamente.
        nextAction.reset();
        nextAction.play();
      }

      activeInteractionAction = nextAction;

      const clipDurationMs = Math.max(nextAction.getClip().duration * 1000, 350);
      interactionTimer = window.setTimeout(() => {
        finishActiveInteraction(currentSeq);
      }, Math.ceil(clipDurationMs) + 180);
    };

    const syncPlayback: SceneHandles['syncPlayback'] = ({
      baseState: nextBase,
      interactionCode: nextInteraction,
      interactionToken: nextToken,
      forceRestartInteraction,
    }) => {
      if (!mixer) {
        return;
      }
      if (nextInteraction) {
        playInteraction(nextInteraction, nextToken, forceRestartInteraction);
      } else {
        lastHandledTokenRef.current = null;
        if (activeInteractionCode !== null) {
          clearInteractionTimer();
          activePlaybackSeq += 1;
          activeInteractionCode = null;
        }
        transitionToBaseState(nextBase, false);
      }
    };

    const applyReducedMotion = (reduced: boolean) => {
      reducedMotion = reduced;
      if (reduced) {
        pointerTarget.x = 0;
        pointerTarget.y = 0;
        currentRotation.x = 0;
        currentRotation.y = 0;
        characterPivot.rotation.set(0, 0, 0);
        if (activeInteractionCode) {
          const code = activeInteractionCode;
          const token = interactionTokenRef.current;
          playInteraction(code, token, true);
        } else {
          transitionToBaseState('espera_viva', true);
        }
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        renderFrame();
      } else {
        if (activeInteractionCode) {
          playInteraction(activeInteractionCode, interactionTokenRef.current, true);
        } else {
          transitionToBaseState(baseStateRef.current, true);
        }
        startLoop();
      }
    };

    applyLighting(presetIdRef.current, primaryColorRef.current);
    updateCameraFraming(container.clientWidth || 300, container.clientHeight || 400);

    const clock = new THREE.Clock();

    const animate = () => {
      if (isDisposed || reducedMotion) {
        rafId = null;
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      if (mixer) {
        mixer.update(delta);
      }

      // Seguimiento sutil al cursor sobre el pivote del personaje sin alterar huesos
      const targetY = interactiveRef.current ? pointerTarget.x * MAX_YAW_RAD : 0;
      const targetX = interactiveRef.current ? pointerTarget.y * MAX_PITCH_RAD : 0;
      const lerpFactor = 1 - Math.pow(1 - POINTER_LERP, delta * 60);
      currentRotation.y += (targetY - currentRotation.y) * lerpFactor;
      currentRotation.x += (targetX - currentRotation.x) * lerpFactor;
      characterPivot.rotation.set(currentRotation.x, currentRotation.y, 0);

      renderFrame();
      rafId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (isDisposed || reducedMotion || rafId !== null) {
        return;
      }
      clock.getDelta();
      rafId = requestAnimationFrame(animate);
    };

    const handleMixerFinished = (event: { action: THREE.AnimationAction }) => {
      if (isDisposed) {
        return;
      }
      if (activeInteractionAction && event.action === activeInteractionAction) {
        finishActiveInteraction(activePlaybackSeq);
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposed) {
        return;
      }
      const entry = entries[0];
      const nextWidth = entry ? entry.contentRect.width : container.clientWidth;
      const nextHeight = entry ? entry.contentRect.height : container.clientHeight;
      if (nextWidth > 0 && nextHeight > 0) {
        updateCameraFraming(nextWidth, nextHeight);
        renderFrame();
      }
    });
    resizeObserver.observe(container);

    const hostElement: HTMLElement =
      container.closest<HTMLElement>('figure') ?? container;
    const handlePointerMove = (event: PointerEvent) => {
      if (!interactiveRef.current || reducedMotion || event.pointerType === 'touch') {
        return;
      }
      const rect = hostElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    hostElement.addEventListener('pointermove', handlePointerMove, { passive: true });
    hostElement.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (!isDisposed) {
        applyReducedMotion(event.matches);
      }
    };
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', handleMotionChange);
      } else {
        motionQuery.addListener(handleMotionChange);
      }
    }

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      if (!isDisposed) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        onLoadErrorRef.current?.();
      }
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    handlesRef.current = {
      renderer,
      scene,
      camera,
      hemiLight,
      keyLight,
      fillLight,
      rimLight,
      pedestalMat,
      ringMat,
      outerRingMat,
      applyLighting,
      updateCameraFraming,
      syncPlayback,
      applyReducedMotion,
      renderFrame,
    };

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (isDisposed) {
          disposeObjectTree(gltf.scene);
          return;
        }

        const model = gltf.scene;
        loadedModel = model;

        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = false;
            if (child instanceof THREE.SkinnedMesh) {
              child.frustumCulled = false;
            }
            const mats = Array.isArray(child.material)
              ? child.material
              : [child.material];
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                if (mat.roughnessMap) {
                  detachedModelTextures.add(mat.roughnessMap);
                }
                if (mat.metalnessMap) {
                  detachedModelTextures.add(mat.metalnessMap);
                }
                if (mat instanceof THREE.MeshPhysicalMaterial) {
                  if (mat.specularIntensityMap) {
                    detachedModelTextures.add(mat.specularIntensityMap);
                  }
                  if (mat.specularColorMap) {
                    detachedModelTextures.add(mat.specularColorMap);
                  }
                }
                tuneLoadedMaterial(mat);
              }
            }
          }
        });

        characterPivot.add(model);

        const localMixer = new THREE.AnimationMixer(model);
        mixer = localMixer;
        localMixer.addEventListener('finished', handleMixerFinished);

        for (const clip of gltf.animations) {
          actions.set(clip.name, localMixer.clipAction(clip));
        }

        // Aplicar frame 0 de espera_viva antes de calcular Box3 para encuadrar pose real (no T-pose)
        const idleAction = actions.get('espera_viva');
        if (idleAction) {
          idleAction.reset();
          idleAction.setLoop(THREE.LoopRepeat, Infinity);
          idleAction.setEffectiveWeight(1);
          idleAction.play();
          localMixer.update(0);
        }

        const initialBox = computePosedBoundingBox(model);
        const initialSize = new THREE.Vector3();
        const initialCenter = new THREE.Vector3();
        initialBox.getSize(initialSize);
        initialBox.getCenter(initialCenter);

        const safeHeight = Math.max(initialSize.y, 0.001);
        const scale = TARGET_MODEL_HEIGHT / safeHeight;
        model.scale.multiplyScalar(scale);
        model.updateMatrixWorld(true);

        const scaledBox = computePosedBoundingBox(model);
        const scaledSize = new THREE.Vector3();
        const scaledCenter = new THREE.Vector3();
        scaledBox.getSize(scaledSize);
        scaledBox.getCenter(scaledCenter);

        model.position.x -= scaledCenter.x;
        model.position.z -= scaledCenter.z;
        model.position.y -= scaledBox.min.y;
        model.updateMatrixWorld(true);

        framedBounds.height = Math.max(scaledSize.y, 0.5);
        framedBounds.width = Math.max(scaledSize.x, 0.45);
        framedBounds.depth = Math.max(scaledSize.z, 0.35);

        updateCameraFraming(
          container.clientWidth || 300,
          container.clientHeight || 400,
        );

        lastHandledTokenRef.current = null;
        if (interactionCodeRef.current) {
          playInteraction(
            interactionCodeRef.current,
            interactionTokenRef.current,
            true,
          );
        } else {
          transitionToBaseState(baseStateRef.current, true);
        }

        onLoadReadyRef.current?.();
        renderFrame();

        if (!reducedMotion) {
          startLoop();
        }
      },
      undefined,
      () => {
        if (!isDisposed) {
          onLoadErrorRef.current?.();
        }
      },
    );

    return () => {
      isDisposed = true;
      handlesRef.current = null;
      clearInteractionTimer();

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      resizeObserver.disconnect();
      hostElement.removeEventListener('pointermove', handlePointerMove);
      hostElement.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === 'function') {
          motionQuery.removeEventListener('change', handleMotionChange);
        } else {
          motionQuery.removeListener(handleMotionChange);
        }
      }

      if (mixer) {
        mixer.removeEventListener('finished', handleMixerFinished);
        mixer.stopAllAction();
        if (loadedModel) {
          mixer.uncacheRoot(loadedModel);
        }
        mixer = null;
      }
      actions.clear();

      if (loadedModel) {
        disposeObjectTree(loadedModel, detachedModelTextures);
        characterPivot.remove(loadedModel);
        loadedModel = null;
      }
      detachedModelTextures.clear();

      disposeObjectTree(floorGroup);
      shadowTexture?.dispose();
      pedestalGlowTex?.dispose();

      scene.environment = null;
      envRenderTarget?.dispose();
      roomEnv?.dispose();
      pmremGenerator?.dispose();

      renderer.forceContextLoss();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [modelUrl]);

  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) {
      return;
    }
    handles.applyLighting(presetId, primaryColor);
    handles.renderFrame();
  }, [presetId, primaryColor]);

  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) {
      return;
    }
    handles.syncPlayback({
      baseState,
      interactionCode,
      interactionToken,
      forceRestartInteraction: false,
    });
  }, [baseState, interactionCode, interactionToken]);

  return (
    <div
      ref={containerRef}
      data-testid="zoria-avatar-canvas-host"
      className="h-full w-full"
    />
  );
}
