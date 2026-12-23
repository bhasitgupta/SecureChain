import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const RADIUS = 2;
const PALE = new THREE.Color('#DCE8EC');
const SLATE = new THREE.Color('#0F172A');
const RED = new THREE.Color('#FF0000');

// Turns every face of an icosahedron into its own solid tile so the shell can open.
function buildShell() {
  const source = new THREE.IcosahedronGeometry(RADIUS, 1).toNonIndexed();
  const src = source.attributes.position;
  const tiles = [];
  const positions = [];
  const colors = [];

  for (let i = 0; i < src.count; i += 3) {
    const corners = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(src, i + k));
    const centre = new THREE.Vector3().add(corners[0]).add(corners[1]).add(corners[2]).divideScalar(3);
    const outer = corners.map(c => centre.clone().add(c.clone().sub(centre).multiplyScalar(0.9)));
    const inner = outer.map(c => c.clone().multiplyScalar(0.92));
    const faces = [
      outer[0], outer[1], outer[2],
      inner[2], inner[1], inner[0],
    ];
    for (let k = 0; k < 3; k++) {
      const n = (k + 1) % 3;
      faces.push(outer[k], inner[k], outer[n], outer[n], inner[k], inner[n]);
    }

    const index = i / 3;
    const color = index % 27 === 4 ? RED : index % 6 === 1 ? SLATE : PALE;
    faces.forEach(v => {
      positions.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
    });
    tiles.push({ centre, normal: centre.clone().normalize(), lift: 0, phase: index * 0.73 });
  }

  source.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return { geometry, tiles, base: new Float32Array(positions), vertsPerTile: positions.length / 3 / tiles.length };
}

const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * The hero object: a tiled shell around a red core, with a chain of blocks in orbit.
 * Tiles rise towards the pointer, and the shell opens as the page scrolls.
 */
export default function HeroVault({ progress }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.75;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0, 11.5);

    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(4, 6, 6);
    const rim = new THREE.DirectionalLight('#BBD5DA', 1.4);
    rim.position.set(-6, -2, 3);
    const glow = new THREE.PointLight('#FF0000', 14, 7);
    scene.add(key, rim, glow);

    const vault = new THREE.Group();
    scene.add(vault);

    const { geometry, tiles, base, vertsPerTile } = buildShell();
    const shellMaterial = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.2,
    });
    const shell = new THREE.Mesh(geometry, shellMaterial);
    vault.add(shell);

    const coreGeometry = new THREE.OctahedronGeometry(1.02, 0);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: '#FF0000',
      emissive: '#B00000',
      emissiveIntensity: 0.55,
      roughness: 0.18,
      clearcoat: 1,
      flatShading: true,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    core.scale.y = 1.25;
    vault.add(core);

    // Orbiting chain of blocks
    const orbit = new THREE.Group();
    orbit.rotation.set(1.18, 0.32, 0);
    scene.add(orbit);
    const ringGeometry = new THREE.TorusGeometry(3.02, 0.008, 8, 160);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#94A3B8' });
    orbit.add(new THREE.Mesh(ringGeometry, ringMaterial));
    const BLOCKS = 9;
    const blockGeometry = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const blockMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 });
    const blocks = new THREE.InstancedMesh(blockGeometry, blockMaterial, BLOCKS);
    for (let i = 0; i < BLOCKS; i++) blocks.setColorAt(i, i === 0 ? RED : i % 3 === 1 ? PALE : SLATE);
    orbit.add(blocks);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: 0, tInside: 0 };
    const onMove = e => {
      const box = host.getBoundingClientRect();
      pointer.tx = ((e.clientX - box.left) / box.width) * 2 - 1;
      pointer.ty = -(((e.clientY - box.top) / box.height) * 2 - 1);
      pointer.tInside = Math.hypot(pointer.tx, pointer.ty) < 1.1 ? 1 : 0;
    };
    if (!calm) window.addEventListener('pointermove', onMove, { passive: true });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (calm) draw(0);
    };

    const position = geometry.attributes.position;
    const world = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
    const spin = new THREE.Quaternion();
    const spot = new THREE.Vector3();
    const unit = new THREE.Vector3(1, 1, 1);
    const axis = new THREE.Vector3(0.4, 1, 0.2).normalize();
    const started = performance.now();

    function draw(now) {
      const t = calm ? 0 : now / 1000;
      const intro = calm ? 1 : easeOutExpo(Math.min(1, Math.max(0, (now - started) / 2000)));
      const open = progress ? progress.get() : 0;

      pointer.x += (Math.max(-1.5, Math.min(1.5, pointer.tx)) - pointer.x) * 0.06;
      pointer.y += (Math.max(-1.5, Math.min(1.5, pointer.ty)) - pointer.y) * 0.06;
      pointer.inside += (pointer.tInside - pointer.inside) * 0.06;

      vault.rotation.y = t * 0.16 + pointer.x * 0.28 + open * 1.4 + (1 - intro) * -1.6;
      vault.rotation.x = 0.28 - pointer.y * 0.2 + open * 0.3;
      vault.position.y = calm ? 0 : Math.sin(t * 0.8) * 0.06;
      vault.updateMatrixWorld();

      const spread = (1 - intro) * 2.6 + open * 1.7;
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        world.copy(tile.centre).applyMatrix4(vault.matrixWorld);
        const facing = world.z > 0 ? 1 : 0;
        world.project(camera);
        const d = Math.hypot(world.x - pointer.x, world.y - pointer.y);
        const target = facing * pointer.inside * Math.exp(-d * d * 14) * 0.62;
        tile.lift += (target - tile.lift) * 0.12;
        const breathe = calm ? 0.03 : (Math.sin(t * 1.1 + tile.phase) + 1) * 0.028;
        const offset = tile.lift + breathe + spread * (0.7 + ((i * 7) % 10) / 16);
        const start = i * vertsPerTile;
        for (let v = start; v < start + vertsPerTile; v++) {
          const p = v * 3;
          position.array[p] = base[p] + tile.normal.x * offset;
          position.array[p + 1] = base[p + 1] + tile.normal.y * offset;
          position.array[p + 2] = base[p + 2] + tile.normal.z * offset;
        }
      }
      position.needsUpdate = true;

      camera.position.z = 11.5 + open * 4.5;
      core.rotation.y = -t * 0.5;
      core.scale.set(1 + open * 0.25, 1.25 + open * 0.3, 1 + open * 0.25).multiplyScalar(0.4 + intro * 0.6);

      orbit.scale.setScalar(0.7 + intro * 0.3 + open * 0.25);
      orbit.rotation.y = 0.32 + pointer.x * 0.12;
      for (let i = 0; i < BLOCKS; i++) {
        const a = (i / BLOCKS) * Math.PI * 2 + t * 0.12 + (1 - intro) * 2;
        spot.set(Math.cos(a) * 3.02, Math.sin(a) * 3.02, 0);
        spin.setFromAxisAngle(axis, t * 0.4 + i);
        matrix.compose(spot, spin, unit);
        blocks.setMatrixAt(i, matrix);
      }
      blocks.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    }

    let frame = 0;
    let visible = true;
    const loop = now => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!calm && visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(host);
    const viewWatch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    viewWatch.observe(host);
    document.addEventListener('visibilitychange', update);
    resize();
    update();

    return () => {
      cancelAnimationFrame(frame);
      sizeWatch.disconnect();
      viewWatch.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', update);
      [geometry, shellMaterial, coreGeometry, coreMaterial, ringGeometry, ringMaterial, blockGeometry, blockMaterial,
        environment, pmrem, room, blocks, renderer].forEach(item => item.dispose());
      renderer.domElement.remove();
    };
  }, [progress]);

  return <div className="vault-canvas" ref={hostRef} aria-hidden="true" />;
}
