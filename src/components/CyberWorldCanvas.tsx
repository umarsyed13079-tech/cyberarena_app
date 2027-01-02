import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Bug,
  Code2,
  Lock,
  Network,
  Shield,
  TerminalSquare,
} from 'lucide-react';

interface CyberWorldCanvasProps {
  scrollProgressRef?: MutableRefObject<number>;
  className?: string;
  compact?: boolean;
}

const FLOATING_ICONS = [
  {
    id: 'shield',
    label: 'Defense',
    Icon: Shield,
    positionClass: 'top-[13%] right-[13%] sm:right-[15%]',
    depth: 22,
    delay: '0s',
    duration: '5.2s',
    tint: 'text-[#34D399] border-[#34D399]/45 shadow-[0_0_24px_-6px_rgba(52, 211, 153,0.65)]',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    Icon: TerminalSquare,
    positionClass: 'top-[34%] right-[4%] sm:right-[5%]',
    depth: 16,
    delay: '0.7s',
    duration: '6.1s',
    tint: 'text-[#34D399] border-[#34D399]/40 shadow-[0_0_22px_-6px_rgba(52, 211, 153,0.55)]',
  },
  {
    id: 'code',
    label: 'Scripting',
    Icon: Code2,
    positionClass: 'bottom-[24%] right-[7%] sm:right-[9%]',
    depth: 26,
    delay: '1.2s',
    duration: '5.6s',
    tint: 'text-[#34D399] border-[#34D399]/45 shadow-[0_0_22px_-6px_rgba(129,140,248,0.55)]',
  },
  {
    id: 'lock',
    label: 'Crypto',
    Icon: Lock,
    positionClass: 'bottom-[13%] right-[24%] sm:right-[28%]',
    depth: 18,
    delay: '0.4s',
    duration: '6.4s',
    tint: 'text-[#34D399] border-[#34D399]/40 shadow-[0_0_20px_-6px_rgba(52, 211, 153,0.5)]',
  },
  {
    id: 'network',
    label: 'Network',
    Icon: Network,
    positionClass: 'top-[22%] right-[36%] sm:right-[39%] hidden md:flex',
    depth: 14,
    delay: '1.6s',
    duration: '5.8s',
    tint: 'text-[#34D399] border-[#34D399]/40 shadow-[0_0_22px_-6px_rgba(52, 211, 153,0.55)]',
  },
  {
    id: 'bug',
    label: 'Audit',
    Icon: Bug,
    positionClass: 'bottom-[34%] right-[40%] sm:right-[43%] hidden lg:flex',
    depth: 20,
    delay: '0.9s',
    duration: '6.7s',
    tint: '-[#34D399] -[#34D399]/40 shadow-[0_0_20px_-6px_rgba(52,211,153,0.5)]',
  },
];

function probeWebGL(): { supported: boolean; isSoftware: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftware: false };
    let isSoftware = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const name = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
    } catch {
      isSoftware = false;
    }
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return { supported: true, isSoftware };
  } catch {
    return { supported: false, isSoftware: false };
  }
}

function createGlobeSurfaceTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep ocean metallic base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#111111');
    grad.addColorStop(0.5, '#091b36');
    grad.addColorStop(1, '#061021');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Crisp lat/lon digital grid
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Stylized digital continents represented as glowing dot clusters
    const hubs: Array<[number, number, number, number]> = [
      // North America
      [0.21, 0.30, 0.08, 0.08],
      [0.26, 0.36, 0.05, 0.06],
      // South America
      [0.31, 0.62, 0.05, 0.11],
      // Europe
      [0.52, 0.27, 0.06, 0.06],
      // Africa
      [0.54, 0.50, 0.06, 0.12],
      // Asia
      [0.70, 0.30, 0.12, 0.09],
      [0.78, 0.42, 0.07, 0.07],
      // Australia
      [0.84, 0.69, 0.05, 0.05],
    ];

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (const [cx, cy, rx, ry] of hubs) {
      // Soft radial aura
      const aura = ctx.createRadialGradient(
        cx * w,
        cy * h,
        4,
        cx * w,
        cy * h,
        Math.max(rx * w, ry * h) * 1.45,
      );
      aura.addColorStop(0, 'rgba(52, 211, 153, 0.26)');
      aura.addColorStop(0.55, 'rgba(52, 211, 153, 0.10)');
      aura.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Node cluster points
      for (let i = 0; i < 62; i++) {
        const angle = rand() * Math.PI * 2;
        const dist = Math.pow(rand(), 0.7);
        const px = (cx + Math.cos(angle) * rx * dist) * w;
        const py = (cy + Math.sin(angle) * ry * dist) * h;
        const r = 1.4 + rand() * 2.2;
        ctx.fillStyle =
          rand() > 0.28
            ? `rgba(52, 211, 153, ${0.45 + rand() * 0.5})`
            : `rgba(167, 139, 250, ${0.4 + rand() * 0.45})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bright equatorial data band
    const band = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.52);
    band.addColorStop(0, 'rgba(52, 211, 153, 0)');
    band.addColorStop(0.5, 'rgba(52, 211, 153, 0.35)');
    band.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, h * 0.48, w, h * 0.04);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createHoloPanelTexture(variant: 'radar' | 'wave' | 'bars' | 'grid'): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(8, 20, 38, 0.78)';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    if (variant === 'radar') {
      const cx = w / 2;
      const cy = h / 2;
      for (let r = 18; r <= 54; r += 18) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 58, cy);
      ctx.lineTo(cx + 58, cy);
      ctx.moveTo(cx, cy - 58);
      ctx.lineTo(cx, cy + 58);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 54, -0.7, 0.15);
      ctx.closePath();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.fill();

      ctx.fillStyle = '#6EE7B7';
      for (const [dx, dy] of [
        [20, -18],
        [-28, 12],
        [10, 32],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 'wave') {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 22; x < w - 22; x += 4) {
        const y = h / 2 + Math.sin(x * 0.065) * 26 + Math.cos(x * 0.13) * 12;
        if (x === 22) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(129, 140, 248, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 22; x < w - 22; x += 4) {
        const y = h / 2 + Math.cos(x * 0.055) * 18;
        if (x === 22) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (variant === 'bars') {
      const heights = [34, 62, 48, 86, 54, 96, 72, 44, 68];
      heights.forEach((bh, idx) => {
        const bx = 26 + idx * 23;
        const gradBar = ctx.createLinearGradient(0, h - 26 - bh, 0, h - 26);
        gradBar.addColorStop(0, '#6EE7B7');
        gradBar.addColorStop(1, 'rgba(52, 211, 153, 0.4)');
        ctx.fillStyle = gradBar;
        ctx.fillRect(bx, h - 26 - bh, 14, bh);
      });
    } else {
      const pts: Array<[number, number]> = [
        [44, 52],
        [102, 38],
        [168, 56],
        [212, 40],
        [72, 108],
        [136, 98],
        [194, 114],
      ];
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 95) {
            ctx.beginPath();
            ctx.moveTo(pts[i][0], pts[i][1]);
            ctx.lineTo(pts[j][0], pts[j][1]);
            ctx.stroke();
          }
        }
      }
      for (const [px, py] of pts) {
        ctx.fillStyle = '#6EE7B7';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CyberWorldCanvas({
  scrollProgressRef,
  className = '',
  compact = false,
}: CyberWorldCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iconRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const probe = probeWebGL();
    if (!probe.supported) {
      setFallbackMode(true);
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = probe.isSoftware;
    const isLowCore =
      typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(0x000000, 0);

    const canvasEl = renderer.domElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#111111', 0.042);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 0.3, compact ? 9.2 : 8.6);

    // Procedural IBL reflections via RoomEnvironment (skip on software GL / low-core to prevent long tasks)
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl && !isLowCore) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmrem.dispose();
    }

    // Lighting — cinematic cyan / cobalt / indigo 3-point rig
    const hemiLight = new THREE.HemisphereLight('#34D399', '#090f24', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#6EE7B7', 2.2);
    keyLight.position.set(6, 5, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#34D399', 1.75);
    rimLight.position.set(-7, 2.5, -5);
    scene.add(rimLight);

    const coreAccentLight = new THREE.PointLight('#34D399', 2.8, 16, 2);
    coreAccentLight.position.set(2.4, 1.2, 4.2);
    scene.add(coreAccentLight);

    // Root world group positioned toward the right on desktop for clean editorial balance
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const globeGroup = new THREE.Group();
    worldGroup.add(globeGroup);

    const updateLayoutOffset = (w: number) => {
      if (compact) {
        worldGroup.position.set(0, 0, 0);
        worldGroup.scale.setScalar(0.84);
      } else if (w >= 1100) {
        worldGroup.position.set(2.45, 0.05, 0);
        worldGroup.scale.setScalar(1.04);
      } else if (w >= 820) {
        worldGroup.position.set(1.65, 0.0, 0);
        worldGroup.scale.setScalar(0.88);
      } else {
        worldGroup.position.set(0, -0.35, -1.2);
        worldGroup.scale.setScalar(0.72);
      }
    };
    updateLayoutOffset(width);

    const R = 1.92;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // 1. Metallic digital planet core with procedural cyber continent texture
    const globeTex = createGlobeSurfaceTexture();
    globeTex.anisotropy = maxAniso;
    const coreGeo = new THREE.SphereGeometry(R, 48, 36);
    const coreMat = new THREE.MeshPhysicalMaterial({
      map: globeTex,
      color: '#F5F5F4',
      metalness: 0.62,
      roughness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.25,
      emissive: '#06324d',
      emissiveMap: globeTex,
      emissiveIntensity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // 2. Geodesic wireframe lattice slightly outside core (zero z-fighting)
    const wireGeo = new THREE.IcosahedronGeometry(R * 1.032, 3);
    const wireEdges = new THREE.WireframeGeometry(wireGeo);
    wireGeo.dispose();
    const wireMat = new THREE.LineBasicMaterial({
      color: '#34D399',
      transparent: true,
      opacity: 0.22,
    });
    const wireMesh = new THREE.LineSegments(wireEdges, wireMat);
    globeGroup.add(wireMesh);

    // 3. Atmosphere Fresnel glow halo (custom shader, depthWrite off)
    const haloGeo = new THREE.SphereGeometry(R * 1.18, 40, 32);
    const haloMat = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color('#34D399') },
        secondaryColor: { value: new THREE.Color('#34D399') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        uniform vec3 secondaryColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(0.68 - dot(vNormal, vViewDir), 0.0, 1.0), 2.8);
          vec3 col = mix(glowColor, secondaryColor, clamp(vNormal.y * 0.5 + 0.5, 0.0, 1.0) * 0.35);
          gl_FragColor = vec4(col, rim * 0.72);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    globeGroup.add(haloMesh);

    // 4. Orbital data rings
    const ringConfigs = [
      { radius: R * 1.36, tube: 0.016, color: '#34D399', rx: 1.18, ry: 0.35, rz: 0.2, speed: 0.26 },
      { radius: R * 1.56, tube: 0.011, color: '#34D399', rx: 0.85, ry: -0.62, rz: 0.4, speed: -0.18 },
      { radius: R * 1.72, tube: 0.008, color: '#34D399', rx: 1.48, ry: 0.14, rz: -0.5, speed: 0.13 },
    ];
    const orbitalRings: Array<{ mesh: THREE.Mesh; speed: number }> = [];
    const ringMatDispose: THREE.Material[] = [];
    const ringGeoDispose: THREE.BufferGeometry[] = [];
    for (const cfg of ringConfigs) {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 100);
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 1.1,
        metalness: 0.5,
        roughness: 0.25,
        transparent: true,
        opacity: 0.78,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      worldGroup.add(mesh);
      orbitalRings.push({ mesh, speed: cfg.speed });
      ringGeoDispose.push(geo);
      ringMatDispose.push(mat);
    }

    // 5. Instanced floating network nodes across the globe & low orbit
    const nodeCount = 62;
    const nodeGeo = new THREE.OctahedronGeometry(0.052, 0);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#34D399',
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.4,
    });
    const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const nodePositions: THREE.Vector3[] = [];
    const nodeScales: number[] = [];
    const nodePhases: number[] = [];

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dummy = new THREE.Object3D();
    const colorCyan = new THREE.Color('#34D399');
    const colorBlue = new THREE.Color('#34D399');
    const colorViolet = new THREE.Color('#34D399');
    const colorEmerald = new THREE.Color('#34d399');

    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const isOuter = i % 5 === 0;
      const nr = isOuter ? R * (1.28 + (i % 3) * 0.14) : R * 1.055;
      const pos = new THREE.Vector3(
        Math.cos(theta) * radiusAtY * nr,
        y * nr,
        Math.sin(theta) * radiusAtY * nr,
      );
      nodePositions.push(pos);
      nodeScales.push(isOuter ? 1.2 : 0.72 + ((i * 17) % 10) * 0.05);
      nodePhases.push(i * 0.73);

      dummy.position.copy(pos);
      dummy.scale.setScalar(nodeScales[i]);
      dummy.updateMatrix();
      nodesMesh.setMatrixAt(i, dummy.matrix);

      const mod = i % 7;
      nodesMesh.setColorAt(
        i,
        mod === 0 ? colorEmerald : mod < 4 ? colorCyan : mod < 6 ? colorBlue : colorViolet,
      );
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    if (nodesMesh.instanceColor) nodesMesh.instanceColor.needsUpdate = true;
    globeGroup.add(nodesMesh);

    // 6. Geodesic glowing data arcs connecting nearby & hub nodes
    const arcVertices: number[] = [];
    const mid = new THREE.Vector3();
    for (let i = 0; i < nodeCount; i++) {
      for (let step = 1; step <= 2; step++) {
        const j = (i + step * 5) % nodeCount;
        const a = nodePositions[i];
        const b = nodePositions[j];
        const dist = a.distanceTo(b);
        if (dist > 0.7 && dist < 3.1) {
          mid.copy(a).add(b).multiplyScalar(0.5).normalize().multiplyScalar(R * 1.34 + dist * 0.14);
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
          const pts = curve.getPoints(14);
          for (let k = 0; k < pts.length - 1; k++) {
            arcVertices.push(
              pts[k].x, pts[k].y, pts[k].z,
              pts[k + 1].x, pts[k + 1].y, pts[k + 1].z,
            );
          }
        }
      }
    }
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcVertices, 3));
    const arcMat = new THREE.LineBasicMaterial({
      color: '#34D399',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcsLine = new THREE.LineSegments(arcGeo, arcMat);
    globeGroup.add(arcsLine);

    // 7. Floating holographic panels orbiting the cyber globe
    const panelSpecs: Array<{
      variant: 'radar' | 'wave' | 'bars' | 'grid';
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number];
    }> = [
      { variant: 'radar', pos: [-2.65, 1.35, 1.35], rot: [0.1, 0.45, -0.05], scale: [1.18, 0.74] },
      { variant: 'wave', pos: [2.75, 0.95, 1.05], rot: [0.05, -0.42, 0.04], scale: [1.14, 0.72] },
      { variant: 'bars', pos: [2.35, -1.42, 1.55], rot: [-0.14, -0.32, 0], scale: [1.12, 0.7] },
      { variant: 'grid', pos: [-2.35, -1.25, 1.48], rot: [-0.1, 0.38, 0.04], scale: [1.08, 0.68] },
    ];
    const panelGeo = new THREE.PlaneGeometry(1, 1);
    const panelObjects: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    const panelTextures: THREE.CanvasTexture[] = [];
    const panelMaterials: THREE.MeshBasicMaterial[] = [];

    panelSpecs.forEach((spec, idx) => {
      const tex = createHoloPanelTexture(spec.variant);
      tex.anisotropy = maxAniso;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      mesh.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
      mesh.scale.set(spec.scale[0], spec.scale[1], 1);
      worldGroup.add(mesh);
      panelObjects.push({ mesh, baseY: spec.pos[1], phase: idx * 1.45 });
      panelTextures.push(tex);
      panelMaterials.push(mat);
    });

    // 8. Starfield & flowing cyber data particles
    const starCount = 860;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    let sSeed = 9187;
    const sRand = () => {
      sSeed = (sSeed * 48271) % 2147483647;
      return (sSeed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = sRand() * Math.PI * 2;
      const phi = Math.acos(2 * sRand() - 1);
      const dist = 12 + sRand() * 24;
      starPos[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = -Math.abs(dist * Math.cos(phi)) - 2;
      const tintPick = sRand();
      const c = tintPick > 0.72 ? colorCyan : tintPick > 0.45 ? colorBlue : new THREE.Color('#F5F5F4');
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Orbital flowing data particle stream
    const streamCount = 190;
    const streamPos = new Float32Array(streamCount * 3);
    for (let i = 0; i < streamCount; i++) {
      const a = sRand() * Math.PI * 2;
      const r = R * (1.28 + sRand() * 0.92);
      streamPos[i * 3] = Math.cos(a) * r;
      streamPos[i * 3 + 1] = (sRand() - 0.5) * 3.1;
      streamPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
    const streamMat = new THREE.PointsMaterial({
      color: '#6EE7B7',
      size: 0.055,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streamPoints = new THREE.Points(streamGeo, streamMat);
    worldGroup.add(streamPoints);

    // 9. Subtle receding digital cyber floor grid
    const floorGrid = new THREE.GridHelper(34, 34, '#34D399', '#1A1A1A');
    floorGrid.position.set(0, -3.65, -2.5);
    const gridMat = floorGrid.material as THREE.Material | THREE.Material[];
    if (Array.isArray(gridMat)) {
      gridMat.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.2;
      });
    } else {
      gridMat.transparent = true;
      gridMat.opacity = 0.2;
    }
    scene.add(floorGrid);

    // Pointer tracking (zero React re-renders)
    const targetMouse = { x: 0, y: 0 };
    const smoothMouse = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      updateLayoutOffset(w);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Software WebGL fence-synced scheduler per Three.js runtime rules
    let rafId = 0;
    let alive = true;
    let glFence: WebGLSync | null = null;
    const gl2 = isSoftwareGl ? (renderer.getContext() as WebGL2RenderingContext) : null;

    const afterDraw = (cb: () => void) => {
      if (gl2 && typeof gl2.fenceSync === 'function') {
        if (glFence) gl2.deleteSync(glFence);
        glFence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (!alive) return;
          if (glFence && gl2.clientWaitSync(glFence, 0, 0) === gl2.TIMEOUT_EXPIRED) {
            rafId = requestAnimationFrame(poll);
            return;
          }
          rafId = requestAnimationFrame(cb);
        };
        rafId = requestAnimationFrame(poll);
      } else {
        rafId = requestAnimationFrame(cb);
      }
    };

    const clock = new THREE.Clock();
    let elapsed = 0;
    let smoothScroll = 0;

    // Pre-allocated matrix/vector helpers for zero-GC animation loop
    const animDummy = new THREE.Object3D();

    const renderFrame = (dt: number) => {
      elapsed += dt;

      smoothMouse.x = THREE.MathUtils.damp(smoothMouse.x, targetMouse.x, 3.8, dt);
      smoothMouse.y = THREE.MathUtils.damp(smoothMouse.y, targetMouse.y, 3.8, dt);

      const rawScroll = scrollProgressRef?.current ?? 0;
      smoothScroll = THREE.MathUtils.damp(smoothScroll, rawScroll, 4.2, dt);

      // Rotate digital globe and orbital systems
      globeGroup.rotation.y = elapsed * 0.16 + smoothMouse.x * 0.34 + smoothScroll * 0.65;
      globeGroup.rotation.x = 0.22 + smoothMouse.y * 0.18 + smoothScroll * 0.24;

      worldGroup.rotation.y = THREE.MathUtils.damp(
        worldGroup.rotation.y,
        smoothMouse.x * 0.18,
        3.2,
        dt,
      );
      worldGroup.position.y =
        Math.sin(elapsed * 0.72) * 0.12 - smoothScroll * 0.95 + (compact ? 0 : 0.05);

      orbitalRings.forEach((entry, idx) => {
        entry.mesh.rotation.z += entry.speed * dt;
        entry.mesh.rotation.x += Math.sin(elapsed * 0.4 + idx) * 0.02 * dt;
      });

      streamPoints.rotation.y -= dt * 0.11;
      streamPoints.rotation.z = Math.sin(elapsed * 0.2) * 0.08;
      stars.rotation.y = elapsed * 0.012 + smoothMouse.x * 0.03;

      panelObjects.forEach((panel) => {
        panel.mesh.position.y = panel.baseY + Math.sin(elapsed * 1.15 + panel.phase) * 0.12;
      });

      // Gentle breathing scale on network nodes
      for (let i = 0; i < nodeCount; i += 2) {
        const pulse = 1 + Math.sin(elapsed * 2.2 + nodePhases[i]) * 0.28;
        animDummy.position.copy(nodePositions[i]);
        animDummy.scale.setScalar(nodeScales[i] * pulse);
        animDummy.updateMatrix();
        nodesMesh.setMatrixAt(i, animDummy.matrix);
      }
      nodesMesh.instanceMatrix.needsUpdate = true;

      // Subtle camera parallax & scroll pullback
      camera.position.x = smoothMouse.x * 0.32;
      camera.position.y = 0.3 - smoothMouse.y * 0.24 - smoothScroll * 0.3;
      camera.position.z = (compact ? 9.2 : 8.6) + smoothScroll * 1.4;
      camera.lookAt(0, -smoothScroll * 0.35, 0);

      renderer.render(scene, camera);
    };

    // Update floating cybersecurity DOM icons only when transform visibly changes
    const lastIconTransforms = new Array<string>(FLOATING_ICONS.length).fill('');

    // Track visibility & intersection so WebGL pauses when scrolled out of view or tab is hidden
    let isVisible = true;
    let isInViewport = true;
    let tickFn: (() => void) | null = null;

    const resumeIfActive = () => {
      if (!alive || reducedMotion || !tickFn || rafId !== 0) return;
      if (isVisible && isInViewport) {
        clock.getDelta();
        rafId = requestAnimationFrame(tickFn);
      }
    };

    const handleVisibilityChange = () => {
      isVisible = document.visibilityState === 'visible';
      if (!isVisible && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (isVisible) {
        resumeIfActive();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInViewport = entries.some((entry) => entry.isIntersecting);
        if (!isInViewport && rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (isInViewport) {
          resumeIfActive();
        }
      },
      { threshold: 0.02 },
    );
    intersectionObserver.observe(container);

    const renderFrameWithIcons = (dt: number) => {
      renderFrame(dt);
    };

    // Patch icon loop cleanly
    const origIconUpdate = () => {
      FLOATING_ICONS.forEach((item, idx) => {
        const el = iconRefs.current[idx];
        if (!el) return;
        const dx = (smoothMouse.x * item.depth).toFixed(1);
        const dy = (smoothMouse.y * item.depth * 0.75 - smoothScroll * item.depth * 1.4).toFixed(1);
        const nextTransform = `translate3d(${dx}px, ${dy}px, 0)`;
        if (lastIconTransforms[idx] !== nextTransform) {
          lastIconTransforms[idx] = nextTransform;
          el.style.transform = nextTransform;
        }
      });
    };

    if (reducedMotion) {
      renderFrameWithIcons(0.016);
      origIconUpdate();
    } else {
      tickFn = () => {
        rafId = 0;
        if (!alive || !isVisible || !isInViewport) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        renderFrameWithIcons(dt);
        origIconUpdate();
        if (isSoftwareGl) {
          afterDraw(tickFn!);
        } else {
          rafId = requestAnimationFrame(tickFn!);
        }
      };
      rafId = requestAnimationFrame(tickFn);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (glFence && gl2 && typeof gl2.deleteSync === 'function') {
        gl2.deleteSync(glFence);
      }
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);

      coreGeo.dispose();
      coreMat.dispose();
      globeTex.dispose();
      wireEdges.dispose();
      wireMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      ringGeoDispose.forEach((g) => g.dispose());
      ringMatDispose.forEach((m) => m.dispose());
      nodeGeo.dispose();
      nodeMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
      panelGeo.dispose();
      panelTextures.forEach((t) => t.dispose());
      panelMaterials.forEach((m) => m.dispose());
      starGeo.dispose();
      starMat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      floorGrid.geometry.dispose();
      if (Array.isArray(floorGrid.material)) {
        floorGrid.material.forEach((m) => m.dispose());
      } else {
        floorGrid.material.dispose();
      }
      if (envTarget) envTarget.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [compact, scrollProgressRef]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {/* WebGL Three.js mount container */}
      {!fallbackMode ? (
        <div ref={containerRef} className="absolute inset-0 h-full w-full" />
      ) : (
        /* Lightweight CSS 3D fallback globe when WebGL is unavailable */
        <div className="absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[12%]">
          <div className="relative h-72 w-72 sm:h-96 sm:w-96" style={{ perspective: '1000px' }}>
            <div className="absolute inset-8 rounded-full bg-gradient-to-br from-[#1A1A1A] via-[#091830] to-[#111111] border border-[#34D399]/45 shadow-[0_0_90px_-10px_rgba(52, 211, 153,0.55),inset_0_0_50px_rgba(52, 211, 153,0.25)]" />
            <div className="cyber-orbit-ring-1 absolute inset-0 rounded-full border-2 border-[#34D399]/55 shadow-[0_0_24px_rgba(52, 211, 153,0.4)]" />
            <div className="cyber-orbit-ring-2 absolute inset-4 rounded-full border border-[#34D399]/50 shadow-[0_0_20px_rgba(129,140,248,0.35)]" />
            <div className="arena-grid-bg absolute inset-8 rounded-full opacity-70" />
          </div>
        </div>
      )}

      {/* Floating cybersecurity icon nodes — no backdrop-blur over WebGL */}
      {!compact &&
        FLOATING_ICONS.map(({ id, Icon, positionClass, delay, duration, tint }, idx) => (
          <div
            key={id}
            ref={(el) => {
              iconRefs.current[idx] = el;
            }}
            className={`absolute ${positionClass} will-change-transform`}
          >
            <div
              className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border bg-[#111111]/82 ${tint}`}
              style={{
                animation: `cyber-float ${duration} ease-in-out ${delay} infinite`,
              }}
            >
              <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" />
            </div>
          </div>
        ))}
    </div>
  );
}
