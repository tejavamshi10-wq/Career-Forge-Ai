import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, X } from 'lucide-react';
import type { CareerWorkspaceState } from '../types/career';
import {
  getDynamicReadinessScore,
  getLearningProgress,
  getOverallProjectProgress,
  getPortfolioStrength,
} from '../lib/metrics';

interface Career3DSceneProps {
  state: CareerWorkspaceState;
  onClose: () => void;
}

interface AtlasNodeMeta {
  id: string;
  pillar: 'Core' | 'Learn' | 'Build' | 'Prove';
  title: string;
  subtitle: string;
  metric: string;
  position: [number, number, number];
  color: number;
}

type CameraPreset = 'overview' | 'learn' | 'build' | 'prove';

const PRESET_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  overview: { pos: [7.8, 5.2, 8.6], look: [0, 1.35, 0] },
  learn: { pos: [-5.6, 3.4, 5.6], look: [-3.2, 1.25, 0.8] },
  build: { pos: [0.4, 3.1, 6.4], look: [0, 1.4, -2.6] },
  prove: { pos: [6.0, 3.6, 5.2], look: [3.2, 1.35, 0.8] },
};

// Module-scope scratch math objects (zero allocations in per-frame loop)
const _scratchMatrix = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3(1, 1, 1);
const _scratchColor = new THREE.Color();

function createProceduralFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d1322';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.16)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.35)');
    grad.addColorStop(1, 'rgba(11, 16, 27, 0.98)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concentric calibration rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    for (let r = 80; r <= 440; r += 90) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial compass ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
      ctx.lineTo(cx + Math.cos(a) * 440, cy + Math.sin(a) * 440);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalRoughnessTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const v = 110 + ((y * 17) % 45);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function Career3DScene({ state, onClose }: Career3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [webglLost, setWebglLost] = useState(false);

  const readiness = getDynamicReadinessScore(state);
  const learning = getLearningProgress(state);
  const projProg = getOverallProjectProgress(state);
  const portfolio = getPortfolioStrength(state);

  const nodesMeta: AtlasNodeMeta[] = [
    {
      id: 'core',
      pillar: 'Core',
      title: `${state.profile.name} · ${state.profile.targetRole}`,
      subtitle: state.analysis.learnBuildProve.skillGap,
      metric: `Readiness ${readiness}%`,
      position: [0, 0, 0],
      color: 0x3b82f6,
    },
    {
      id: 'learn',
      pillar: 'Learn',
      title: 'Learn & Upskill Sprint',
      subtitle: state.analysis.learnBuildProve.learningStep,
      metric: `${learning.completedCount}/${learning.totalCount} Modules (${learning.percentage}%)`,
      position: [-3.2, 0, 0.8],
      color: 0x2563eb,
    },
    {
      id: 'build',
      pillar: 'Build',
      title: 'Project Lab Architecture',
      subtitle: state.analysis.learnBuildProve.projectStep,
      metric: `${projProg.completedMilestones}/${projProg.totalMilestones} Milestones (${projProg.percentage}%)`,
      position: [0, 0, -3.1],
      color: 0xd97706,
    },
    {
      id: 'prove',
      pillar: 'Prove',
      title: 'Showcase & Portfolio Proof',
      subtitle: state.analysis.learnBuildProve.proofStep,
      metric: `Portfolio Strength ${portfolio.score}%`,
      position: [3.2, 0, 0.8],
      color: 0x16a34a,
    },
  ];

  const [selectedNode, setSelectedNode] = useState<AtlasNodeMeta>(nodesMeta[0]);

  const explodeRef = useRef(0);
  const presetTriggerRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    look: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...PRESET_TARGETS.overview.pos),
    look: new THREE.Vector3(...PRESET_TARGETS.overview.look),
  });

  useEffect(() => {
    explodeRef.current = explodeFactor;
  }, [explodeFactor]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const target = PRESET_TARGETS[preset];
    presetTriggerRef.current.pos.set(...target.pos);
    presetTriggerRef.current.look.set(...target.look);
    presetTriggerRef.current.active = true;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setHudCollapsed((v) => !v);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b101b);
    scene.fog = new THREE.FogExp2(0x0b101b, 0.032);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(...PRESET_TARGETS.overview.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envScene.dispose();
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PRESET_TARGETS.overview.look);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.5;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.addEventListener('start', () => {
      presetTriggerRef.current.active = false;
    });

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0x9ec5ff, 0x162033, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(6, 10, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.1);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createProceduralFloorTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const metalRoughTex = createBrushedMetalRoughnessTexture();
    disposableTextures.push(floorTex, shadowTex, metalRoughTex);

    // Studio Floor
    const floorGeo = new THREE.CircleGeometry(22, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);
    disposableGeometries.push(floorGeo);
    disposableMaterials.push(floorMat);

    // Soft radial contact shadow directly beneath hero structure
    const contactGeo = new THREE.PlaneGeometry(4.4, 4.4);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.y = 0.015;
    scene.add(contactShadow);
    disposableGeometries.push(contactGeo);
    disposableMaterials.push(contactMat);

    // Instanced ambient calibration studs (48 items)
    const studGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.06, 12);
    const studMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.85,
    });
    const studCount = 48;
    const studs = new THREE.InstancedMesh(studGeo, studMat, studCount);
    for (let i = 0; i < studCount; i++) {
      const ring = i < 24 ? 4.8 : 6.4;
      const idx = i % 24;
      const angle = (idx / 24) * Math.PI * 2;
      _scratchPos.set(Math.cos(angle) * ring, 0.03, Math.sin(angle) * ring);
      _scratchQuat.identity();
      _scratchScale.set(1, 1, 1);
      _scratchMatrix.compose(_scratchPos, _scratchQuat, _scratchScale);
      studs.setMatrixAt(i, _scratchMatrix);
      _scratchColor.setHex(idx % 6 === 0 ? 0x3b82f6 : 0x475569);
      studs.setColorAt(i, _scratchColor);
    }
    studs.instanceMatrix.needsUpdate = true;
    if (studs.instanceColor) studs.instanceColor.needsUpdate = true;
    studs.computeBoundingSphere();
    scene.add(studs);
    disposableGeometries.push(studGeo);
    disposableMaterials.push(studMat);

    // Shared PBR Materials with varied roughness >= 0.25 across adjacent parts
    const matBasalt = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.82,
      metalness: 0.12,
    });
    const matTitanium = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      roughnessMap: metalRoughTex,
      metalness: 0.9,
    });
    const matAnodized = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.52,
      metalness: 0.58,
    });
    const matBrass = new THREE.MeshStandardMaterial({
      color: 0xd99b3c,
      roughness: 0.22,
      metalness: 0.92,
    });
    const matCobaltMetal = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.25,
      metalness: 0.85,
    });
    const matCrystal = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.86,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 1,
      ior: 1.62,
      thickness: 1.2,
      clearcoat: 1.0,
    });
    const matCoreSeed = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 1.4,
      roughness: 0.3,
      metalness: 0.2,
    });
    disposableMaterials.push(
      matBasalt,
      matTitanium,
      matAnodized,
      matBrass,
      matCobaltMetal,
      matCrystal,
      matCoreSeed
    );

    // ---------------------------------------------------------
    // 1. COMPOSITE HERO MODEL: CareerForge Core Monument (10 Parts)
    // Pivoted at bottom-center flush on y = 0
    // ---------------------------------------------------------
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Part 1: Octagonal Beveled Base Plinth
    const octShape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const r = 1.45;
      if (i === 0) octShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else octShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    octShape.closePath();
    const plinthGeo = new THREE.ExtrudeGeometry(octShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    plinthGeo.translate(0, 0.05, 0);
    const plinthMesh = new THREE.Mesh(plinthGeo, matBasalt);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    heroGroup.add(plinthMesh);
    disposableGeometries.push(plinthGeo);

    // Part 2: Stepped Machined Lathe Collar
    const collarPoints = [
      new THREE.Vector2(0.45, 0),
      new THREE.Vector2(1.12, 0),
      new THREE.Vector2(1.12, 0.14),
      new THREE.Vector2(0.92, 0.22),
      new THREE.Vector2(0.92, 0.32),
      new THREE.Vector2(0.55, 0.36),
    ];
    const collarGeo = new THREE.LatheGeometry(collarPoints, 32);
    const collarMesh = new THREE.Mesh(collarGeo, matTitanium);
    collarMesh.position.y = 0.28;
    collarMesh.castShadow = true;
    heroGroup.add(collarMesh);
    disposableGeometries.push(collarGeo);

    // Parts 3–6: Four Beveled Architectural Pylons
    const pylonShape = new THREE.Shape();
    pylonShape.moveTo(-0.14, 0);
    pylonShape.lineTo(0.14, 0);
    pylonShape.lineTo(0.08, 1.55);
    pylonShape.lineTo(-0.08, 1.55);
    pylonShape.closePath();
    const pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    disposableGeometries.push(pylonGeo);

    const pylonMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pylon = new THREE.Mesh(pylonGeo, matAnodized);
      pylon.position.set(Math.cos(angle) * 0.88, 0.56, Math.sin(angle) * 0.88);
      pylon.rotation.y = -angle + Math.PI / 2;
      pylon.userData.baseRadius = 0.88;
      pylon.userData.angle = angle;
      pylon.castShadow = true;
      heroGroup.add(pylon);
      pylonMeshes.push(pylon);
    }

    // Part 7: Lower Conduit Ring (TubeGeometry)
    const conduitRingGeo = new THREE.TorusGeometry(0.94, 0.045, 16, 48);
    conduitRingGeo.rotateX(Math.PI / 2);
    const conduitRing = new THREE.Mesh(conduitRingGeo, matCobaltMetal);
    conduitRing.position.y = 0.64;
    heroGroup.add(conduitRing);
    disposableGeometries.push(conduitRingGeo);

    // Part 8: Crystal Faceted Core + Inner Seed
    const crystalGeo = new THREE.OctahedronGeometry(0.56, 0);
    const crystalMesh = new THREE.Mesh(crystalGeo, matCrystal);
    crystalMesh.position.y = 1.55;
    crystalMesh.castShadow = true;
    heroGroup.add(crystalMesh);
    disposableGeometries.push(crystalGeo);

    const seedGeo = new THREE.IcosahedronGeometry(0.24, 1);
    const seedMesh = new THREE.Mesh(seedGeo, matCoreSeed);
    seedMesh.position.y = 1.55;
    heroGroup.add(seedMesh);
    disposableGeometries.push(seedGeo);

    // Parts 9–10: Dual Gimbal Rings
    const outerGimbalGeo = new THREE.TorusGeometry(0.84, 0.036, 16, 56);
    const outerGimbal = new THREE.Mesh(outerGimbalGeo, matBrass);
    outerGimbal.position.y = 1.55;
    outerGimbal.castShadow = true;
    heroGroup.add(outerGimbal);
    disposableGeometries.push(outerGimbalGeo);

    const innerGimbalGeo = new THREE.TorusGeometry(0.68, 0.028, 16, 48);
    const innerGimbal = new THREE.Mesh(innerGimbalGeo, matTitanium);
    innerGimbal.position.y = 1.55;
    heroGroup.add(innerGimbal);
    disposableGeometries.push(innerGimbalGeo);

    // Part 11: Top Crown Spire (LatheGeometry)
    const crownPoints = [
      new THREE.Vector2(0.01, 0.36),
      new THREE.Vector2(0.12, 0.14),
      new THREE.Vector2(0.26, 0.04),
      new THREE.Vector2(0.18, 0),
    ];
    const crownGeo = new THREE.LatheGeometry(crownPoints, 24);
    const crownMesh = new THREE.Mesh(crownGeo, matTitanium);
    crownMesh.position.y = 2.42;
    heroGroup.add(crownMesh);
    disposableGeometries.push(crownGeo);

    // Raycast Hit Proxy for Core
    const clickables: THREE.Object3D[] = [];
    const coreProxyGeo = new THREE.CylinderGeometry(1.15, 1.15, 2.7, 12);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    disposableGeometries.push(coreProxyGeo);
    disposableMaterials.push(proxyMat);

    const coreProxy = new THREE.Mesh(coreProxyGeo, proxyMat);
    coreProxy.position.set(0, 1.35, 0);
    coreProxy.layers.set(1);
    coreProxy.userData.nodeId = 'core';
    scene.add(coreProxy);
    clickables.push(coreProxy);

    // ---------------------------------------------------------
    // 2. COMPOSITE ORBITAL NODES (Learn, Build, Prove) + Tube Conduits
    // ---------------------------------------------------------
    const animatedOrbNodes: Array<{
      id: string;
      ring: THREE.Mesh;
      sphere: THREE.Mesh;
      baseY: number;
    }> = [];

    const padGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.12, 24);
    const mastGeo = new THREE.CylinderGeometry(0.04, 0.055, 1.15, 12);
    const nodeRingGeo = new THREE.TorusGeometry(0.48, 0.035, 14, 36);
    const nodeCoreGeo = new THREE.IcosahedronGeometry(0.28, 1);
    const nodeProxyGeo = new THREE.SphereGeometry(0.62, 10, 10);
    disposableGeometries.push(padGeo, mastGeo, nodeRingGeo, nodeCoreGeo, nodeProxyGeo);

    for (const node of nodesMeta) {
      if (node.id === 'core') continue;

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(node.position[0], 0, node.position[2]);
      scene.add(nodeGroup);

      // Part 1: Anchor Pad flush on floor
      const pad = new THREE.Mesh(padGeo, matBasalt);
      pad.position.y = 0.06;
      pad.receiveShadow = true;
      pad.castShadow = true;
      nodeGroup.add(pad);

      // Part 2: Support Mast
      const mast = new THREE.Mesh(mastGeo, matAnodized);
      mast.position.y = 0.68;
      mast.castShadow = true;
      nodeGroup.add(mast);

      // Part 3: Machined Outer Bezel Ring
      const ring = new THREE.Mesh(nodeRingGeo, matTitanium);
      ring.position.y = 1.42;
      ring.castShadow = true;
      nodeGroup.add(ring);

      // Part 4: Colored Core Orb
      const orbMat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.35,
      });
      disposableMaterials.push(orbMat);
      const sphere = new THREE.Mesh(nodeCoreGeo, orbMat);
      sphere.position.y = 1.42;
      sphere.castShadow = true;
      nodeGroup.add(sphere);

      animatedOrbNodes.push({ id: node.id, ring, sphere, baseY: 1.42 });

      // Curved Energy Conduit Tube connecting Core base to Node Pad
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(node.position[0] * 0.28, 0.14, node.position[2] * 0.28),
        new THREE.Vector3(node.position[0] * 0.62, 0.22, node.position[2] * 0.62),
        new THREE.Vector3(node.position[0], 0.1, node.position[2]),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.032, 10, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: node.color,
        roughness: 0.3,
        metalness: 0.8,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tube);
      disposableGeometries.push(tubeGeo);
      disposableMaterials.push(tubeMat);

      // Click proxy on layer 1
      const proxy = new THREE.Mesh(nodeProxyGeo, proxyMat);
      proxy.position.set(node.position[0], 1.42, node.position[2]);
      proxy.layers.set(1);
      proxy.userData.nodeId = node.id;
      scene.add(proxy);
      clickables.push(proxy);
    }

    // Raycaster on dedicated layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastHoverCheck = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerClick = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.nodeId as string;
        const found = nodesMeta.find((n) => n.id === hitId);
        if (found) {
          setSelectedNode(found);
          if (found.id === 'learn' || found.id === 'build' || found.id === 'prove') {
            applyCameraPreset(found.id);
          } else {
            applyCameraPreset('overview');
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onPointerClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let currentExplode = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const syncState = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (syncState === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth damped exploded-view separation
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeRef.current, 6, dt);
      for (const pylon of pylonMeshes) {
        const a = pylon.userData.angle as number;
        const r = (pylon.userData.baseRadius as number) + currentExplode * 0.75;
        pylon.position.x = Math.cos(a) * r;
        pylon.position.z = Math.sin(a) * r;
      }
      crownMesh.position.y = 2.42 + currentExplode * 0.85;
      crystalMesh.position.y = 1.55 + Math.sin(elapsed * 1.4) * 0.05 + currentExplode * 0.2;
      seedMesh.position.y = crystalMesh.position.y;

      // Gentle mechanical rotations
      crystalMesh.rotation.y += dt * 0.45;
      seedMesh.rotation.y -= dt * 0.8;
      outerGimbal.rotation.x = elapsed * 0.38;
      outerGimbal.rotation.y = elapsed * 0.25;
      innerGimbal.rotation.y = -elapsed * 0.55;
      innerGimbal.rotation.z = elapsed * 0.3;

      for (let i = 0; i < animatedOrbNodes.length; i++) {
        const orb = animatedOrbNodes[i];
        orb.ring.rotation.y = elapsed * 0.6 + i;
        orb.ring.rotation.x = Math.sin(elapsed * 0.5 + i) * 0.35;
        orb.sphere.position.y = orb.baseY + Math.sin(elapsed * 1.6 + i * 1.2) * 0.05;
        orb.ring.position.y = orb.sphere.position.y;
      }

      // Damped camera preset transitions
      if (presetTriggerRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          presetTriggerRef.current.pos.x,
          5.5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          presetTriggerRef.current.pos.y,
          5.5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          presetTriggerRef.current.pos.z,
          5.5,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          presetTriggerRef.current.look.x,
          5.5,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          presetTriggerRef.current.look.y,
          5.5,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          presetTriggerRef.current.look.z,
          5.5,
          dt
        );
        if (camera.position.distanceTo(presetTriggerRef.current.pos) < 0.03) {
          presetTriggerRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onPointerClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#0b101b] text-slate-100">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {webglLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0b101b] p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3D Viewport Temporarily Paused
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL context was interrupted. Return to the workspace or reload to restore 3D rendering.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Workspace
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Header */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-4">
        <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#0f172a]/90 px-4 py-2.5">
          <p className="font-display text-sm font-bold text-white">
            3D Career Atlas · {state.profile.name}
          </p>
          <p className="text-xs text-slate-300">
            Click any 3D pillar or drag to orbit · {state.profile.targetRole}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0f172a]/95 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Exit 3D View</span>
        </button>
      </div>

      {/* Collapsible Unified Bottom Control Dock (Solid/rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`fixed left-1/2 z-10 -translate-x-1/2 transition-transform duration-200 ${
          hudCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
        style={{ bottom: '16px', width: 'min(900px, 94vw)' }}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700 bg-[#0f172a]/95 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl border border-slate-700 bg-[#0f172a]/95 px-4 py-3 shadow-xl">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            {/* Selected Node Summary */}
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-blue-400">
                {selectedNode.pillar} · {selectedNode.metric}
              </p>
              <p className="truncate font-display text-sm font-bold text-white">
                {selectedNode.title}
              </p>
              <p className="truncate text-xs text-slate-300">{selectedNode.subtitle}</p>
            </div>

            {/* Camera Presets + Exploded Slider */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                {(['overview', 'learn', 'build', 'prove'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      applyCameraPreset(preset);
                      const mapped = nodesMeta.find(
                        (n) => n.id === (preset === 'overview' ? 'core' : preset)
                      );
                      if (mapped) setSelectedNode(mapped);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                      activePreset === preset
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">
                <span className="whitespace-nowrap">Expand</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodeFactor}
                  onChange={(e) => setExplodeFactor(Number(e.target.value))}
                  className="w-20 accent-blue-500"
                />
              </label>

              <button
                type="button"
                aria-label="Reset camera and expansion"
                onClick={() => {
                  setExplodeFactor(0);
                  applyCameraPreset('overview');
                  setSelectedNode(nodesMeta[0]);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
