import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as THREE from "three";
import { ZoomIn, ZoomOut, RotateCw } from "lucide-react";

const STAGE_IDS = [1, 2, 3, 4, 5];

export default function Growth3DPage() {
  const { t } = useTranslation();
  const mountRef = useRef(null);
  const [stage, setStage] = useState(5);
  const [zoom, setZoom] = useState(4.8);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F8FAF5");

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 1.8, zoom);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x22c55e, 0.45);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const group = new THREE.Group();

    // Nursery pot + rich brown soil (matching uploaded potted broccoli reference)
    const potGeo = new THREE.CylinderGeometry(1.45, 1.15, 1.15, 36);
    const potMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = -0.6;
    group.add(pot);

    const soilGeo = new THREE.CylinderGeometry(1.38, 1.38, 0.12, 36);
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 });
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = -0.02;
    group.add(soil);

    // Central stem
    const stemHeight = 0.25 + stage * 0.22;
    const stemGeo = new THREE.CylinderGeometry(0.07 + stage * 0.025, 0.11 + stage * 0.03, stemHeight, 20);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = stemHeight / 2;
    group.add(stem);

    // Broad bluish-green radiating leaves (3 tiers like reference image)
    const leafCount = stage * 2 + 2;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6f56, roughness: 0.5, side: THREE.DoubleSide });
    for (let i = 0; i < leafCount; i++) {
      const leafGeo = new THREE.SphereGeometry(0.28 + stage * 0.055, 14, 10);
      leafGeo.scale(0.65, 1.45, 0.15);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      const angle = (i / leafCount) * Math.PI * 2;
      const tierY = stemHeight * (0.25 + (i % 3) * 0.25);
      const radius = 0.34 + stage * 0.07;
      leaf.position.set(Math.cos(angle) * radius, tierY, Math.sin(angle) * radius);
      leaf.rotation.y = -angle;
      leaf.rotation.z = -0.75;
      group.add(leaf);
    }

    // Realistic multi-floret Broccoli Crown (Stages 3-5)
    if (stage >= 3) {
      const crownScale = (stage - 2) * 0.34;
      const floretColors = [0x14532d, 0x15803d, 0x166534];
      const floretPositions = [
        [0, 0.18, 0, 1.0],
        [0.24, 0.08, 0, 0.72],
        [-0.24, 0.08, 0, 0.72],
        [0, 0.08, 0.24, 0.72],
        [0, 0.08, -0.24, 0.72],
        [0.17, 0.14, 0.17, 0.65],
        [-0.17, 0.14, 0.17, 0.65],
        [0.17, 0.14, -0.17, 0.65],
        [-0.17, 0.14, -0.17, 0.65],
      ];
      floretPositions.forEach(([fx, fy, fz, sc], idx) => {
        const fGeo = new THREE.IcosahedronGeometry(0.26 * crownScale * sc, 2);
        const fMat = new THREE.MeshStandardMaterial({
          color: floretColors[idx % floretColors.length],
          roughness: 0.75,
        });
        const floret = new THREE.Mesh(fGeo, fMat);
        floret.position.set(fx * crownScale, stemHeight + fy * crownScale, fz * crownScale);
        group.add(floret);
      });
    }

    scene.add(group);

    let isDragging = false;
    let prevX = 0;
    const onDown = (e) => { isDragging = true; prevX = e.clientX; };
    const onUp = () => { isDragging = false; };
    const onMove = (e) => {
      if (!isDragging) return;
      group.rotation.y += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointermove", onMove);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isDragging) group.rotation.y += 0.005;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointermove", onMove);
      renderer.dispose();
    };
  }, [stage, zoom]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14532D]">{t("growth3dPage.title")}</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom((z) => Math.max(2.8, z - 0.6))} className="p-2 bg-white border rounded-lg" aria-label="Zoom in">
            <ZoomIn className="w-4 h-4 text-[#14532D]" />
          </button>
          <button onClick={() => setZoom((z) => Math.min(8, z + 0.6))} className="p-2 bg-white border rounded-lg" aria-label="Zoom out">
            <ZoomOut className="w-4 h-4 text-[#14532D]" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STAGE_IDS.map((id) => (
          <button
            key={id}
            onClick={() => setStage(id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              stage === id ? "bg-[#14532D] text-white border-[#14532D]" : "bg-white text-gray-700 border-gray-300"
            }`}
          >
            {t(`growth3dPage.stages.${id}.name`)}
          </button>
        ))}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div ref={mountRef} className="w-full h-96 rounded-xl overflow-hidden cursor-grab active:cursor-grabbing" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div>
            <p className="font-bold text-[#14532D]">{t(`growth3dPage.stages.${stage}.name`)}</p>
            <p className="text-gray-600">{t(`growth3dPage.stages.${stage}.desc`)}</p>
          </div>
          <span className="text-xs text-gray-500 inline-flex items-center gap-1">
            <RotateCw className="w-3.5 h-3.5" /> {t("growth3dPage.dragHint")}
          </span>
        </div>
      </div>
    </div>
  );
}
