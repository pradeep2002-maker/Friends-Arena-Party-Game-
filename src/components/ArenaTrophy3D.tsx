import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface ArenaTrophy3DProps {
  variant?: 'splash' | 'winner';
  className?: string;
}

/**
 * Composite procedural 3D trophy & arena centerpiece using Three.js.
 * Follows studio PBR lighting, RoomEnvironment reflections, composite Lathe/Tube parts,
 * and software-WebGL pacing (isSoftwareGl + afterDraw) for universal smooth performance.
 */
export function ArenaTrophy3D({ variant = 'splash', className = '' }: ArenaTrophy3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(180, container.clientWidth || 320);
    const height = Math.max(180, container.clientHeight || 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.55, 6.2);
    camera.lookAt(0, 0.9, 0);

    // Warm/cool studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x3b0764, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(4, 6, 4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x22d3ee, 1.4);
    rimCyan.position.set(-4, 3, -3);
    scene.add(rimCyan);

    const rimPink = new THREE.DirectionalLight(0xec4899, 1.2);
    rimPink.position.set(3, -1, -3);
    scene.add(rimPink);

    // Shared materials with varied roughness / metalness
    const goldMat = new THREE.MeshStandardMaterial({
      color: variant === 'winner' ? 0xfbbf24 : 0xf59e0b,
      metalness: 0.9,
      roughness: 0.2,
    });
    const trimGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      metalness: 0.85,
      roughness: 0.14,
    });
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x1e1638,
      metalness: 0.25,
      roughness: 0.58,
    });
    const neonCyanMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      metalness: 0.35,
      roughness: 0.28,
    });
    const neonPinkMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xbe185d,
      emissiveIntensity: 0.45,
      metalness: 0.4,
      roughness: 0.26,
    });
    const violetAccentMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      metalness: 0.35,
      roughness: 0.38,
    });

    // Composite multi-part trophy assembly pivoted at bottom-center (y = 0)
    const trophyGroup = new THREE.Group();
    scene.add(trophyGroup);

    const disposables: Array<{ dispose: () => void }> = [
      goldMat,
      trimGoldMat,
      pedestalMat,
      neonCyanMat,
      neonPinkMat,
      violetAccentMat,
    ];

    // 1. Stepped octagonal pedestal base
    const baseGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.24, 8);
    const baseMesh = new THREE.Mesh(baseGeo, pedestalMat);
    baseMesh.position.y = 0.12;
    trophyGroup.add(baseMesh);
    disposables.push(baseGeo);

    // 2. Pedestal glowing ring
    const baseRingGeo = new THREE.TorusGeometry(0.92, 0.04, 12, 32);
    const baseRing = new THREE.Mesh(baseRingGeo, neonCyanMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.25;
    trophyGroup.add(baseRing);
    disposables.push(baseRingGeo);

    // 3. Upper plinth block
    const plinthGeo = new THREE.CylinderGeometry(0.62, 0.82, 0.28, 8);
    const plinth = new THREE.Mesh(plinthGeo, pedestalMat);
    plinth.position.y = 0.38;
    trophyGroup.add(plinth);
    disposables.push(plinthGeo);

    // 4. Sculpted LatheGeometry trophy stem & goblet cup
    const cupProfile = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.36, 0.1),
      new THREE.Vector2(0.14, 0.26),
      new THREE.Vector2(0.12, 0.56),
      new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.58, 1.02),
      new THREE.Vector2(0.76, 1.56),
      new THREE.Vector2(0.84, 1.82),
      new THREE.Vector2(0.76, 1.84),
      new THREE.Vector2(0.64, 1.48),
      new THREE.Vector2(0.42, 1.06),
      new THREE.Vector2(0.01, 0.96),
    ];
    const cupGeo = new THREE.LatheGeometry(cupProfile, 32);
    const cup = new THREE.Mesh(cupGeo, goldMat);
    cup.position.y = 0.52;
    trophyGroup.add(cup);
    disposables.push(cupGeo);

    // 5. Lip rim collar
    const lipGeo = new THREE.TorusGeometry(0.8, 0.055, 14, 36);
    const lip = new THREE.Mesh(lipGeo, trimGoldMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 2.34;
    trophyGroup.add(lip);
    disposables.push(lipGeo);

    // 6 & 7. Left and Right curved TubeGeometry handles
    const handleCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.72, 2.18, 0),
      new THREE.Vector3(-1.18, 2.12, 0),
      new THREE.Vector3(-1.12, 1.62, 0),
      new THREE.Vector3(-0.56, 1.38, 0),
    ]);
    const handleGeoL = new THREE.TubeGeometry(handleCurveL, 20, 0.065, 10, false);
    const handleL = new THREE.Mesh(handleGeoL, trimGoldMat);
    trophyGroup.add(handleL);
    disposables.push(handleGeoL);

    const handleCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.72, 2.18, 0),
      new THREE.Vector3(1.18, 2.12, 0),
      new THREE.Vector3(1.12, 1.62, 0),
      new THREE.Vector3(0.56, 1.38, 0),
    ]);
    const handleGeoR = new THREE.TubeGeometry(handleCurveR, 20, 0.065, 10, false);
    const handleR = new THREE.Mesh(handleGeoR, trimGoldMat);
    trophyGroup.add(handleR);
    disposables.push(handleGeoR);

    // 8. Center floating star emblem above cup (ExtrudeGeometry)
    const starShape = new THREE.Shape();
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const radius = i % 2 === 0 ? 0.34 : 0.15;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    starGeo.center();
    const starMesh = new THREE.Mesh(starGeo, variant === 'winner' ? trimGoldMat : neonPinkMat);
    starMesh.position.y = 2.75;
    trophyGroup.add(starMesh);
    disposables.push(starGeo);

    // 9. Angled orbital ring accent around trophy
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 1.65;
    orbitGroup.rotation.z = 0.28;
    orbitGroup.rotation.x = 0.18;
    const orbitGeo = new THREE.TorusGeometry(1.55, 0.024, 10, 48);
    const orbitMesh = new THREE.Mesh(orbitGeo, violetAccentMat);
    orbitMesh.rotation.x = Math.PI / 2;
    orbitGroup.add(orbitMesh);
    disposables.push(orbitGeo);

    const gemGeo = new THREE.OctahedronGeometry(0.11, 0);
    const gemA = new THREE.Mesh(gemGeo, neonCyanMat);
    gemA.position.set(1.55, 0, 0);
    const gemB = new THREE.Mesh(gemGeo, neonPinkMat);
    gemB.position.set(-1.55, 0, 0);
    orbitGroup.add(gemA, gemB);
    scene.add(orbitGroup);
    disposables.push(gemGeo);

    // Subtle grounding shadow disc
    const shadowGeo = new THREE.CircleGeometry(1.25, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x05030b,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.01;
    scene.add(shadowDisc);
    disposables.push(shadowGeo, shadowMat);

    // Tilt assembly nicely to showcase depth immediately
    trophyGroup.position.y = -0.35;
    orbitGroup.position.y = 1.3;

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();
    let pointerX = 0;
    let pointerY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync?.(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync?.(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const rotSpeed = variant === 'winner' ? 0.9 : 0.45;
      trophyGroup.rotation.y += dt * rotSpeed;
      trophyGroup.rotation.x += (pointerY - trophyGroup.rotation.x) * Math.min(1, dt * 4);
      trophyGroup.rotation.z += (-pointerX * 0.25 - trophyGroup.rotation.z) * Math.min(1, dt * 4);
      starMesh.rotation.y = elapsed * 1.4;
      starMesh.position.y = 2.75 + Math.sin(elapsed * 2.2) * 0.08;
      orbitGroup.rotation.y = -elapsed * 0.65;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    renderer.compile?.(scene, camera);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      for (const item of disposables) item.dispose();
      renderer.dispose();
    };
  }, [variant]);

  return (
    <div
      ref={mountRef}
      data-testid="arena-trophy-3d"
      className={`w-full h-full relative pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
