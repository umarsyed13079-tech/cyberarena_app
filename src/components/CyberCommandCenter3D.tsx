import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Lock } from 'lucide-react';
import { TRAINING_ZONES, type CommandZoneId } from '../data/trainingWorldData';

interface CyberCommandCenter3DProps {
  activeZone: CommandZoneId | null;
  unlockedMap: Record<CommandZoneId, boolean>;
  completedDrills: CommandZoneId[];
  onSelectZone: (zoneId: CommandZoneId) => void;
  className?: string;
}

const OVERVIEW_CAM = new THREE.Vector3(0, 4.9, 13.4);
const OVERVIEW_LOOK = new THREE.Vector3(0, 0.2, -0.5);

function detectSoftwareGl(): boolean {
  const probeCanvas = document.createElement('canvas');
  let isSoftware = false;
  try {
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const name = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }
  } catch {
    isSoftware = true;
  }
  return isSoftware;
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch {
    return false;
  }
}

function createTerminalScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#04111f';
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 312);

    ctx.fillStyle = '#0b223a';
    ctx.fillRect(8, 8, 496, 36);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('cadet@linux-zone: ~/missions', 22, 32);

    const lines: Array<[string, string]> = [
      ['$ whoami', '#22d3ee'],
      ['cadet-sandbox', '#e2e8f0'],
      ['$ ls -la /lab', '#22d3ee'],
      ['-rw-------  .directive', '#34d399'],
      ['-rw-r--r--  readme.txt', '#94a3b8'],
      ['$ chmod 600 .directive', '#22d3ee'],
      ['permissions secured [ok]', '#34d399'],
      ['$ ps aux | head -n 3', '#22d3ee'],
      ['101  sim-shell  active', '#bae6fd'],
      ['_', '#38bdf8'],
    ];

    ctx.font = '18px monospace';
    lines.forEach(([txt, color], idx) => {
      ctx.fillStyle = color;
      ctx.fillText(txt, 26, 78 + idx * 24);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPythonEditorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c0b22';
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 312);

    ctx.fillStyle = '#19153a';
    ctx.fillRect(8, 8, 496, 36);
    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('auth_triage.py', 24, 32);

    const codeRows: Array<[string, string]> = [
      ['def count_alerts(events):', '#a78bfa'],
      ['    hits = 0', '#e2e8f0'],
      ['    for entry in events:', '#38bdf8'],
      ['        if entry == "FAIL":', '#f472b6'],
      ['            hits += 1', '#34d399'],
      ['    return hits', '#a78bfa'],
      ['', '#fff'],
      ['logs = ["OK", "FAIL", "FAIL"]', '#94a3b8'],
      ['print("Alerts:", count_alerts(logs))', '#67e8f9'],
    ];

    ctx.font = '18px monospace';
    codeRows.forEach(([txt, color], idx) => {
      ctx.fillStyle = '#475569';
      ctx.fillText(String(idx + 1), 20, 82 + idx * 25);
      ctx.fillStyle = color;
      ctx.fillText(txt, 54, 82 + idx * 25);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCentralHoloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071429';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 180; i++) {
      const px = rand() * 512;
      const py = 28 + rand() * 200;
      const r = 1 + rand() * 2.2;
      ctx.fillStyle =
        rand() > 0.35
          ? `rgba(34, 211, 238, ${0.4 + rand() * 0.55})`
          : `rgba(167, 139, 250, ${0.4 + rand() * 0.5})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CyberCommandCenter3D({
  activeZone,
  unlockedMap,
  completedDrills,
  onSelectZone,
  className = '',
}: CyberCommandCenter3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<CommandZoneId, HTMLButtonElement | null>>({
    networking: null,
    linux: null,
    python: null,
    'web-security': null,
  });
  const [fallbackMode, setFallbackMode] = useState(false);

  // Refs for callbacks & live state so WebGL scene never tears down on zone changes
  const activeZoneRef = useRef<CommandZoneId | null>(activeZone);
  const unlockedRef = useRef<Record<CommandZoneId, boolean>>(unlockedMap);
  const completedRef = useRef<CommandZoneId[]>(completedDrills);
  const onSelectZoneRef = useRef(onSelectZone);
  const hoveredZoneRef = useRef<CommandZoneId | null>(null);

  useEffect(() => {
    activeZoneRef.current = activeZone;
  }, [activeZone]);

  useEffect(() => {
    unlockedRef.current = unlockedMap;
  }, [unlockedMap]);

  useEffect(() => {
    completedRef.current = completedDrills;
  }, [completedDrills]);

  useEffect(() => {
    onSelectZoneRef.current = onSelectZone;
  }, [onSelectZone]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!canUseWebGL()) {
      setFallbackMode(true);
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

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
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor(0x060b16, 1);

    const canvasEl = renderer.domElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060b16');
    scene.fog = new THREE.FogExp2('#060b16', 0.032);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    // Cinematic entrance starting position (pulls in smoothly on load)
    camera.position.set(0, 9.6, 20.5);
    camera.lookAt(OVERVIEW_LOOK);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Lighting rig — neon cyan, blue, and violet accents
    scene.add(new THREE.HemisphereLight('#38bdf8', '#0a0f26', 0.95));

    const keyLight = new THREE.DirectionalLight('#7dd3fc', 2.0);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimPurple = new THREE.DirectionalLight('#8b5cf6', 1.65);
    rimPurple.position.set(-10, 6, -10);
    scene.add(rimPurple);

    const centerGlow = new THREE.PointLight('#22d3ee', 4.2, 18, 1.8);
    centerGlow.position.set(0, 2.2, 0);
    scene.add(centerGlow);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    // Animated Grid Floor
    const floorGrid = new THREE.GridHelper(48, 48, '#22d3ee', '#152a4a');
    floorGrid.position.y = -1.65;
    if (Array.isArray(floorGrid.material)) {
      floorGrid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.34;
        trackMat(m);
      });
    } else {
      floorGrid.material.transparent = true;
      floorGrid.material.opacity = 0.34;
      trackMat(floorGrid.material);
    }
    trackGeo(floorGrid.geometry);
    scene.add(floorGrid);

    // Dark reflective deck circle under command hub
    const deckGeo = trackGeo(new THREE.CircleGeometry(10.5, 64));
    const deckMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#071224',
        roughness: 0.38,
        metalness: 0.65,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.rotation.x = -Math.PI / 2;
    deckMesh.position.y = -1.62;
    scene.add(deckMesh);

    // Expanding pulse ring on the floor
    const pulseRingGeo = trackGeo(new THREE.RingGeometry(1.9, 2.04, 64));
    const pulseRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = -1.58;
    scene.add(pulseRing);

    // =========================================================================
    // CENTRAL INTERACTIVE HOLOGRAPHIC WORLD
    // =========================================================================
    const centerGroup = new THREE.Group();
    centerGroup.position.set(0, 0.9, -0.4);
    scene.add(centerGroup);

    // Pedestal beneath central hologram
    const pedGeo = trackGeo(new THREE.CylinderGeometry(1.45, 2.1, 0.45, 32));
    const pedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0b1830',
        metalness: 0.72,
        roughness: 0.3,
        emissive: '#072b45',
        emissiveIntensity: 0.65,
      }),
    );
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -2.3;
    centerGroup.add(pedestal);

    const centralTex = trackTex(createCentralHoloTexture());
    centralTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const centralGlobeGeo = trackGeo(new THREE.SphereGeometry(1.68, 40, 32));
    const centralGlobeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: centralTex,
        color: '#ccf4ff',
        metalness: 0.5,
        roughness: 0.25,
        clearcoat: 0.7,
        emissive: '#0a4869',
        emissiveMap: centralTex,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const centralGlobe = new THREE.Mesh(centralGlobeGeo, centralGlobeMat);
    centerGroup.add(centralGlobe);

    const centralWireBase = new THREE.IcosahedronGeometry(1.76, 2);
    const centralWireGeo = trackGeo(new THREE.WireframeGeometry(centralWireBase));
    centralWireBase.dispose();
    const centralWireMat = trackMat(
      new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.38 }),
    );
    const centralWire = new THREE.LineSegments(centralWireGeo, centralWireMat);
    centerGroup.add(centralWire);

    const centralRing1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.35, 0.025, 10, 88)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#22d3ee',
          emissive: '#22d3ee',
          emissiveIntensity: 1.2,
        }),
      ),
    );
    centralRing1.rotation.x = 1.22;
    centerGroup.add(centralRing1);

    const centralRing2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.68, 0.018, 10, 88)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#a78bfa',
          emissive: '#8b5cf6',
          emissiveIntensity: 1.0,
        }),
      ),
    );
    centralRing2.rotation.set(0.85, 0.55, 0.2);
    centerGroup.add(centralRing2);

    // =========================================================================
    // FOUR DISTINCT 3D MISSION ZONES
    // =========================================================================
    const zoneObjects: Record<
      CommandZoneId,
      {
        group: THREE.Group;
        accentRing: THREE.Mesh;
        accentMat: THREE.MeshStandardMaterial;
        hitSphere: THREE.Mesh;
        spinner?: THREE.Object3D;
        anchor: THREE.Vector3;
        pointLight: THREE.PointLight;
      }
    > = {} as never;

    const hitTargets: THREE.Object3D[] = [];
    const dataCurves: Array<{ curve: THREE.QuadraticBezierCurve3; bead: THREE.Mesh; speed: number; offset: number }> = [];

    const padGeo = trackGeo(new THREE.CylinderGeometry(1.55, 1.85, 0.28, 8));
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0b1629',
        metalness: 0.72,
        roughness: 0.28,
      }),
    );

    const beadGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 10));

    TRAINING_ZONES.forEach((zone, idx) => {
      const group = new THREE.Group();
      group.position.set(zone.position[0], zone.position[1], zone.position[2]);
      scene.add(group);

      // Glowing platform pad
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.y = -1.72;
      group.add(pad);

      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: zone.accentHex,
          emissive: zone.accentHex,
          emissiveIntensity: 1.15,
          metalness: 0.45,
          roughness: 0.22,
        }),
      );

      const accentRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.62, 0.045, 10, 48)),
        accentMat,
      );
      accentRing.rotation.x = Math.PI / 2;
      accentRing.position.y = -1.52;
      group.add(accentRing);

      const pointLight = new THREE.PointLight(zone.accentHex, 2.2, 9, 2);
      pointLight.position.set(0, 1.2, 0.5);
      group.add(pointLight);

      let spinner: THREE.Object3D | undefined;

      // Zone-specific 3D Hero Sculpture
      if (zone.id === 'networking') {
        // Mini 3D network globe with connected orbiting computer nodes
        const netHub = new THREE.Group();
        netHub.position.y = 0.25;
        group.add(netHub);

        const miniSphere = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.76, 24, 20)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: '#0b2540',
              emissive: '#22d3ee',
              emissiveIntensity: 0.45,
              metalness: 0.6,
              roughness: 0.28,
            }),
          ),
        );
        netHub.add(miniSphere);

        const miniWireBase = new THREE.IcosahedronGeometry(0.84, 1);
        const miniWire = new THREE.LineSegments(
          trackGeo(new THREE.WireframeGeometry(miniWireBase)),
          trackMat(new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.7 })),
        );
        miniWireBase.dispose();
        netHub.add(miniWire);

        // Orbiting computer workstation nodes + link lines
        const pcBodyGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.14));
        const pcScreenMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#67e8f9',
            emissive: '#22d3ee',
            emissiveIntensity: 0.8,
          }),
        );
        const linkVerts: number[] = [];
        for (let i = 0; i < 4; i++) {
          const angle = (i / 4) * Math.PI * 2;
          const nx = Math.cos(angle) * 1.48;
          const nz = Math.sin(angle) * 1.48;
          const ny = i % 2 === 0 ? 0.25 : -0.2;
          const pc = new THREE.Mesh(pcBodyGeo, pcScreenMat);
          pc.position.set(nx, ny, nz);
          pc.lookAt(0, 0, 0);
          netHub.add(pc);
          linkVerts.push(0, 0, 0, nx, ny, nz);
        }
        const linkGeo = trackGeo(new THREE.BufferGeometry());
        linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(linkVerts, 3));
        const links = new THREE.LineSegments(
          linkGeo,
          trackMat(new THREE.LineBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.75 })),
        );
        netHub.add(links);
        spinner = netHub;
      } else if (zone.id === 'linux') {
        // Futuristic floating Linux terminal screen monolith
        const termGroup = new THREE.Group();
        termGroup.position.y = 0.45;
        group.add(termGroup);

        const frame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.45, 1.56, 0.12)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: '#0b182c',
              metalness: 0.75,
              roughness: 0.25,
            }),
          ),
        );
        termGroup.add(frame);

        const screenTex = trackTex(createTerminalScreenTexture());
        screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const screen = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(2.26, 1.38)),
          trackMat(new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide })),
        );
        screen.position.z = 0.068;
        termGroup.add(screen);

        const backScreen = screen.clone();
        backScreen.position.z = -0.068;
        backScreen.rotation.y = Math.PI;
        termGroup.add(backScreen);

        const hoverBase = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(1.18, 0.025, 8, 48)),
          accentMat,
        );
        hoverBase.rotation.x = Math.PI / 2;
        hoverBase.position.y = -1.05;
        termGroup.add(hoverBase);
        spinner = termGroup;
      } else if (zone.id === 'python') {
        // Floating holographic code editor slab with orbiting cube tokens
        const pyGroup = new THREE.Group();
        pyGroup.position.y = 0.45;
        group.add(pyGroup);

        const editorTex = trackTex(createPythonEditorTexture());
        editorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const slab = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(2.38, 1.48)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: editorTex,
              transparent: true,
              opacity: 0.94,
              side: THREE.DoubleSide,
            }),
          ),
        );
        pyGroup.add(slab);

        const frameEdge = new THREE.LineSegments(
          trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.48, 1.58, 0.14))),
          trackMat(new THREE.LineBasicMaterial({ color: '#a78bfa' })),
        );
        pyGroup.add(frameEdge);

        const blockGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
        const blockMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#c4b5fd',
            emissive: '#8b5cf6',
            emissiveIntensity: 0.95,
          }),
        );
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(blockGeo, blockMat);
          const a = (i / 3) * Math.PI * 2;
          b.position.set(Math.cos(a) * 1.45, Math.sin(a) * 0.72, 0.25);
          pyGroup.add(b);
        }
        spinner = pyGroup;
      } else {
        // Web Security 3D Shield & layered WAF architecture rings
        const secGroup = new THREE.Group();
        secGroup.position.y = 0.35;
        group.add(secGroup);

        const shieldShape = new THREE.Shape();
        shieldShape.moveTo(0, 1.05);
        shieldShape.lineTo(0.82, 0.68);
        shieldShape.quadraticCurveTo(0.85, -0.35, 0, -1.02);
        shieldShape.quadraticCurveTo(-0.85, -0.35, -0.82, 0.68);
        shieldShape.closePath();

        const shieldGeo = trackGeo(
          new THREE.ExtrudeGeometry(shieldShape, {
            depth: 0.16,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.05,
            bevelSegments: 2,
          }),
        );
        shieldGeo.center();

        const shieldMesh = new THREE.Mesh(
          shieldGeo,
          trackMat(
            new THREE.MeshPhysicalMaterial({
              color: '#10b981',
              emissive: '#065f46',
              emissiveIntensity: 0.85,
              metalness: 0.55,
              roughness: 0.2,
              clearcoat: 0.85,
              transparent: true,
              opacity: 0.88,
            }),
          ),
        );
        secGroup.add(shieldMesh);

        // Layered octagonal architecture rings representing WAF -> HTTP -> API
        const layerRadii = [1.05, 1.32, 1.56];
        layerRadii.forEach((r, li) => {
          const ring = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(r, 0.022, 6, 8)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: li === 1 ? '#22d3ee' : '#34d399',
                emissive: li === 1 ? '#22d3ee' : '#10b981',
                emissiveIntensity: 0.9,
              }),
            ),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = -0.85 + li * 0.24;
          secGroup.add(ring);
        });
        spinner = secGroup;
      }

      // Invisible hit sphere for effortless mouse/touch raycasting
      const hitSphere = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.05, 12, 12)),
        trackMat(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hitSphere.position.y = 0.25;
      hitSphere.userData.zoneId = zone.id;
      group.add(hitSphere);
      hitTargets.push(hitSphere);

      // Glowing curved data conduit from central globe to each zone
      const startPt = new THREE.Vector3(0, 0.1, -0.4);
      const endPt = new THREE.Vector3(zone.position[0], zone.position[1] - 0.9, zone.position[2]);
      const midPt = new THREE.Vector3(
        zone.position[0] * 0.5,
        1.45,
        (zone.position[2] - 0.4) * 0.5,
      );
      const curve = new THREE.QuadraticBezierCurve3(startPt, midPt, endPt);
      const curvePts = curve.getPoints(32);
      const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(curvePts));
      const lineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: zone.accentHex,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      scene.add(new THREE.Line(lineGeo, lineMat));

      // Traveling glowing pulse bead along each conduit
      const bead = new THREE.Mesh(
        beadGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: zone.accentHex })),
      );
      scene.add(bead);
      dataCurves.push({ curve, bead, speed: 0.34 + idx * 0.05, offset: idx * 0.25 });

      zoneObjects[zone.id] = {
        group,
        accentRing,
        accentMat,
        hitSphere,
        spinner,
        anchor: new THREE.Vector3(zone.position[0], zone.position[1] + 2.1, zone.position[2]),
        pointLight,
      };
    });

    // Floating digital particles across command deck
    const particleCount = 520;
    const pPos = new Float32Array(particleCount * 3);
    const pCol = new Float32Array(particleCount * 3);
    const c1 = new THREE.Color('#22d3ee');
    const c2 = new THREE.Color('#3b82f6');
    const c3 = new THREE.Color('#a78bfa');
    let pSeed = 5432;
    const pRand = () => {
      pSeed = (pSeed * 48271) % 2147483647;
      return (pSeed - 1) / 2147483646;
    };
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (pRand() - 0.5) * 28;
      pPos[i * 3 + 1] = -1.2 + pRand() * 10;
      pPos[i * 3 + 2] = (pRand() - 0.5) * 24;
      const pick = pRand();
      const c = pick > 0.66 ? c1 : pick > 0.33 ? c2 : c3;
      pCol[i * 3] = c.r;
      pCol[i * 3 + 1] = c.g;
      pCol[i * 3 + 2] = c.b;
    }
    const particleGeo = trackGeo(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const particleMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.085,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Raycasting & Mouse Perspective
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const mouseParallax = { x: 0, y: 0 };
    const smoothParallax = { x: 0, y: 0 };

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvasEl.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      mouseParallax.x = pointerNdc.x;
      mouseParallax.y = pointerNdc.y;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const zId = hits[0].object.userData.zoneId as CommandZoneId;
        hoveredZoneRef.current = zId;
        canvasEl.style.cursor = 'pointer';
      } else {
        hoveredZoneRef.current = null;
        canvasEl.style.cursor = 'default';
      }
    };

    const handleClick = (e: MouseEvent) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const zId = hits[0].object.userData.zoneId as CommandZoneId;
        onSelectZoneRef.current(zId);
      }
    };

    canvasEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvasEl.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Software WebGL fence-synced loop scheduler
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

    // Pre-allocated math helpers (zero GC inside animation loop)
    const desiredCamPos = new THREE.Vector3();
    const desiredLookAt = new THREE.Vector3();
    const currentLookAt = OVERVIEW_LOOK.clone();
    const projVec = new THREE.Vector3();

    const renderFrame = (dt: number) => {
      elapsed += dt;

      smoothParallax.x = THREE.MathUtils.damp(smoothParallax.x, mouseParallax.x, 3.5, dt);
      smoothParallax.y = THREE.MathUtils.damp(smoothParallax.y, mouseParallax.y, 3.5, dt);

      const focusedId = activeZoneRef.current;
      if (focusedId) {
        const zCfg = TRAINING_ZONES.find((z) => z.id === focusedId);
        if (zCfg) {
          desiredCamPos.set(
            zCfg.cameraPos[0] + smoothParallax.x * 0.45,
            zCfg.cameraPos[1] - smoothParallax.y * 0.25,
            zCfg.cameraPos[2],
          );
          desiredLookAt.set(zCfg.cameraLookAt[0], zCfg.cameraLookAt[1], zCfg.cameraLookAt[2]);
        }
      } else {
        // Gentle orbital breathing in overview
        desiredCamPos.set(
          OVERVIEW_CAM.x + smoothParallax.x * 1.15 + Math.sin(elapsed * 0.16) * 0.65,
          OVERVIEW_CAM.y - smoothParallax.y * 0.55,
          OVERVIEW_CAM.z,
        );
        desiredLookAt.copy(OVERVIEW_LOOK);
      }

      const camLambda = reducedMotion ? 100 : elapsed < 1.5 ? 2.4 : 3.2;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, camLambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, camLambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, camLambda, dt);

      currentLookAt.x = THREE.MathUtils.damp(currentLookAt.x, desiredLookAt.x, camLambda, dt);
      currentLookAt.y = THREE.MathUtils.damp(currentLookAt.y, desiredLookAt.y, camLambda, dt);
      currentLookAt.z = THREE.MathUtils.damp(currentLookAt.z, desiredLookAt.z, camLambda, dt);
      camera.lookAt(currentLookAt);

      // Animate central holographic world
      centralGlobe.rotation.y += dt * 0.22;
      centralWire.rotation.y -= dt * 0.12;
      centralRing1.rotation.z += dt * 0.35;
      centralRing2.rotation.z -= dt * 0.24;
      centralGlobe.position.y = Math.sin(elapsed * 1.1) * 0.1;

      // Floor pulse ring expanding cleanly
      const ringCycle = (elapsed * 0.45) % 1;
      const ringScale = 1 + ringCycle * 3.8;
      pulseRing.scale.set(ringScale, ringScale, 1);
      pulseRingMat.opacity = (1 - ringCycle) * 0.42;

      // Particle drift
      particles.rotation.y = elapsed * 0.018;

      // Traveling data stream beads
      dataCurves.forEach((dc) => {
        const t = (elapsed * dc.speed + dc.offset) % 1;
        dc.curve.getPointAt(t, dc.bead.position);
      });

      // Animate each of the 4 mission zones & reflect unlocked / hovered / completed states
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || 560;

      TRAINING_ZONES.forEach((zone, idx) => {
        const obj = zoneObjects[zone.id];
        if (!obj) return;
        const isUnlocked = unlockedRef.current[zone.id] ?? true;
        const isSelected = focusedId === zone.id;
        const isHovered = hoveredZoneRef.current === zone.id;
        const isDone = completedRef.current.includes(zone.id);

        if (obj.spinner) {
          if (zone.id === 'networking' || zone.id === 'web-security') {
            obj.spinner.rotation.y += dt * (isSelected ? 0.55 : 0.32);
          } else {
            obj.spinner.rotation.y = Math.sin(elapsed * 0.55 + idx) * 0.28;
          }
          obj.spinner.position.y =
            (zone.id === 'networking' ? 0.25 : zone.id === 'web-security' ? 0.35 : 0.45) +
            Math.sin(elapsed * 1.25 + idx * 1.3) * 0.1;
        }

        const targetEmissive = isSelected ? 2.0 : isHovered ? 1.65 : isDone ? 1.5 : isUnlocked ? 1.1 : 0.22;
        obj.accentMat.emissiveIntensity = THREE.MathUtils.damp(
          obj.accentMat.emissiveIntensity,
          targetEmissive,
          5,
          dt,
        );
        obj.pointLight.intensity = isSelected ? 3.8 : isHovered ? 3.0 : isUnlocked ? 2.0 : 0.55;

        // Project 3D world anchor to floating HTML label button (zero React re-render!)
        const labelEl = labelRefs.current[zone.id];
        if (labelEl) {
          projVec.copy(obj.anchor).project(camera);
          const visible = projVec.z < 1 && projVec.x > -1.05 && projVec.x < 1.05 && projVec.y > -1 && projVec.y < 1;
          if (!visible) {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          } else {
            const x = ((projVec.x + 1) / 2) * cw;
            const y = ((-projVec.y + 1) / 2) * ch;
            labelEl.style.opacity = isSelected ? '0.96' : '0.9';
            labelEl.style.pointerEvents = 'auto';
            labelEl.style.transform = `translate(-50%, -100%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          }
        }
      });

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      camera.position.copy(OVERVIEW_CAM);
      camera.lookAt(OVERVIEW_LOOK);
      renderFrame(0.016);
    } else {
      const tick = () => {
        if (!alive) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        renderFrame(dt);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      if (glFence && gl2 && typeof gl2.deleteSync === 'function') {
        gl2.deleteSync(glFence);
      }
      resizeObserver.disconnect();
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('click', handleClick);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#060b16] ${className}`}>
      {!fallbackMode ? (
        <>
          <div ref={containerRef} className="absolute inset-0 h-full w-full" />

          {/* Floating 3D-projected zone selector markers — zero backdrop-blur over WebGL */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {TRAINING_ZONES.map((zone) => {
              const isUnlocked = unlockedMap[zone.id] ?? true;
              const isSelected = activeZone === zone.id;
              const isDone = completedDrills.includes(zone.id);

              return (
                <button
                  key={zone.id}
                  ref={(el) => {
                    labelRefs.current[zone.id] = el;
                  }}
                  type="button"
                  onClick={() => onSelectZone(zone.id)}
                  className={`absolute left-0 top-0 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-[border-color,background-color] duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] ${
                    isSelected
                      ? `${zone.accentBorderClass} bg-[#081224]/95 text-white shadow-[0_0_24px_-4px_rgba(34,211,238,0.65)]`
                      : isUnlocked
                        ? 'border-white/20 bg-[#081224]/88 text-slate-100 hover:border-[#22d3ee]/60'
                        : 'border-slate-700 bg-[#0a1220]/86 text-slate-400 hover:border-amber-400/50'
                  }`}
                  style={{ opacity: 0 }}
                >
                  {!isUnlocked && <Lock className="h-3 w-3 text-amber-400" />}
                  <span>{zone.shortName}</span>
                  {isDone && (
                    <span className="font-mono text-[10px] text-emerald-400">OK</span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* Graceful CSS 3D fallback command hub when WebGL is unavailable */
        <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
          <div className="relative h-48 w-48 mb-6">
            <div className="absolute inset-6 rounded-full border border-[#22d3ee]/50 bg-gradient-to-br from-[#0b2545] to-[#080e1b] shadow-[0_0_60px_-10px_rgba(34,211,238,0.6)]" />
            <div className="cyber-orbit-ring-1 absolute inset-0 rounded-full border border-[#22d3ee]/60" />
            <div className="cyber-orbit-ring-2 absolute inset-3 rounded-full border border-violet-400/55" />
          </div>
          <p className="text-sm font-semibold text-[#22d3ee]">
            Interactive 2D Command Mode Active
          </p>
          <p className="mt-1 text-xs text-slate-400 max-w-sm">
            WebGL is unavailable on this device. Select any mission zone below to explore rooms and
            complete challenges.
          </p>
        </div>
      )}
    </div>
  );
}
