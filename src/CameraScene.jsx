import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// An original procedural camera illustration inspired by the A7 IV silhouette.
// No product model or portfolio photography is bundled with this scene.
export default function CameraScene({ reducedMotion = false }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setReady(false);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.domElement.style.cssText =
      "display:block;width:100%;height:100%;touch-action:pan-y;";
    renderer.domElement.setAttribute("aria-hidden", "true");
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const view = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environmentScene = new RoomEnvironment();
    const environment = pmrem.fromScene(environmentScene, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.58;
    environmentScene.dispose();
    pmrem.dispose();

    const rig = new THREE.Group();
    scene.add(rig);
    const body = new THREE.Group();
    const lens = new THREE.Group();
    rig.add(body, lens);
    lens.position.set(-0.18, -0.04, 0.58);
    const dark = new THREE.MeshStandardMaterial({
      color: 0x17191d,
      roughness: 0.33,
      metalness: 0.83,
    });
    const rubber = new THREE.MeshStandardMaterial({
      color: 0x08090b,
      roughness: 0.87,
      metalness: 0.15,
    });
    const edge = new THREE.MeshStandardMaterial({
      color: 0x383b40,
      roughness: 0.28,
      metalness: 0.94,
    });
    const silver = new THREE.MeshStandardMaterial({
      color: 0x8b9198,
      roughness: 0.22,
      metalness: 0.98,
    });
    const black = new THREE.MeshStandardMaterial({
      color: 0x020305,
      roughness: 0.26,
      metalness: 0.4,
    });
    const red = new THREE.MeshStandardMaterial({
      color: 0xff202a,
      roughness: 0.22,
      metalness: 0.65,
      emissive: 0x290004,
    });

    function box(parent, size, position, material = dark, radius = 0.08) {
      const object = new THREE.Mesh(
        new RoundedBoxGeometry(...size, 3, radius),
        material,
      );
      object.position.set(...position);
      parent.add(object);
      return object;
    }
    function cylinder(
      parent,
      radius,
      depth,
      z,
      material,
      radiusBottom = radius,
      segments = 96,
    ) {
      const object = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radiusBottom, depth, segments),
        material,
      );
      object.rotation.x = Math.PI / 2;
      object.position.z = z;
      parent.add(object);
      return object;
    }
    function ring(parent, radius, thickness, z, material = edge) {
      const object = new THREE.Mesh(
        new THREE.TorusGeometry(radius, thickness, 12, 96),
        material,
      );
      object.position.z = z;
      parent.add(object);
      return object;
    }
    function ribs(parent, radius, z, depth, count = 80) {
      const mesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.024, 0.035, depth),
        rubber,
        count,
      );
      const transform = new THREE.Object3D();
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        transform.position.set(
          Math.sin(angle) * radius,
          Math.cos(angle) * radius,
          z,
        );
        transform.rotation.z = -angle;
        transform.updateMatrix();
        mesh.setMatrixAt(i, transform.matrix);
      }
      parent.add(mesh);
    }
    function label(
      parent,
      text,
      size,
      position,
      { color = "#f3f4f4", font = "700 72px Arial", rotate = 0 } = {},
    ) {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = Math.max(128, Math.round((1024 * size[1]) / size[0]));
      const context = canvas.getContext("2d");
      context.fillStyle = color;
      context.font = font;
      const fontSize = Number(font.match(/(\d+)px/)?.[1] || 72);
      const fit = Math.min(
        900 / context.measureText(text).width,
        (canvas.height * 0.8) / fontSize,
      );
      context.font = font.replace(/\d+px/, `${Math.round(fontSize * fit)}px`);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, 512, canvas.height / 2);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(
        renderer.capabilities.getMaxAnisotropy(),
        4,
      );
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const object = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
      object.position.set(...position);
      object.rotation.x = rotate;
      parent.add(object);
      return object;
    }

    // Magnesium body, sculpted hand grip and viewfinder housing.
    box(body, [3.45, 2.12, 1.03], [0, 0, 0], dark, 0.16);
    box(body, [3.35, 0.12, 0.97], [0, 1.04, -0.01], edge, 0.035);
    box(body, [0.82, 2.1, 1.35], [1.45, -0.03, 0.15], rubber, 0.23);
    box(body, [0.72, 0.17, 0.98], [1.4, 1.06, 0.25], dark, 0.06);
    box(body, [0.95, 0.52, 0.94], [-0.16, 1.21, -0.13], dark, 0.14);
    box(body, [0.77, 0.36, 0.28], [-0.16, 1.2, -0.71], rubber, 0.08);
    box(body, [0.57, 0.2, 0.03], [-0.16, 1.22, -0.86], black, 0.025);
    box(body, [0.57, 0.07, 0.5], [-0.16, 1.5, -0.14], silver, 0.015);
    box(body, [0.43, 0.08, 0.45], [-0.16, 1.52, -0.14], black, 0.012);
    box(body, [2.55, 1.5, 0.06], [-0.2, -0.05, -0.55], edge, 0.055);
    box(body, [2.36, 1.33, 0.025], [-0.2, -0.05, -0.59], black, 0.025);
    label(body, "SONY", [1.04, 0.3], [-0.16, 1.26, 0.355], {
      font: "700 92px Georgia",
    });
    label(body, "α", [0.46, 0.3], [1.02, 0.62, 0.53], {
      font: "500 126px Arial",
    });
    label(body, "7 IV", [0.48, 0.18], [1.03, 0.36, 0.532], {
      font: "500 76px Arial",
    });
    label(body, "4K", [0.4, 0.14], [-1.25, -0.71, 0.525], {
      font: "600 72px Arial",
      color: "#7b7f86",
    });

    // Top-plate dials, shutter and recording controls.
    function dial(x, y, z, radius, height, material = dark) {
      const d = new THREE.Group();
      d.position.set(x, y, z);
      d.rotation.x = -Math.PI / 2;
      body.add(d);
      cylinder(d, radius, height, 0, material);
      ring(d, radius - 0.03, 0.015, height / 2, edge);
      ribs(d, radius, 0, height * 0.8, 40);
      return d;
    }
    dial(0.78, 1.16, -0.23, 0.35, 0.21);
    dial(1.43, 1.18, -0.25, 0.28, 0.18);
    dial(1.42, 1.18, 0.64, 0.19, 0.08, silver);
    const record = dial(0.73, 1.11, 0.55, 0.1, 0.04, red);
    ring(record, 0.1, 0.019, 0.03, edge);
    for (const x of [-1.7, 1.82]) {
      const lug = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.032, 8, 24),
        silver,
      );
      lug.position.set(x, 0.83, 0.06);
      lug.rotation.y = Math.PI / 2;
      body.add(lug);
    }
    for (const point of [
      [-1.5, -0.86, 0.525],
      [1.63, -0.83, 0.83],
      [-1.48, 0.83, 0.525],
    ]) {
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16),
        silver,
      );
      screw.rotation.x = Math.PI / 2;
      screw.position.set(...point);
      body.add(screw);
    }

    // E-mount flange, barrel, zoom and focus rings.
    cylinder(lens, 0.88, 0.12, 0, silver);
    ring(lens, 0.91, 0.025, 0.075, red);
    cylinder(lens, 0.83, 0.32, 0.19, dark);
    cylinder(lens, 0.94, 0.42, 0.52, rubber, 0.85);
    ribs(lens, 0.947, 0.53, 0.34);
    ring(lens, 0.93, 0.02, 0.74, edge);
    cylinder(lens, 0.95, 0.4, 0.94, dark);
    cylinder(lens, 0.99, 0.44, 1.34, rubber);
    ribs(lens, 0.997, 1.35, 0.36, 96);
    ring(lens, 0.99, 0.018, 1.59, edge);
    cylinder(lens, 1.02, 0.19, 1.68, dark);
    cylinder(lens, 0.98, 0.1, 1.81, black);
    ring(lens, 0.99, 0.035, 1.88, edge);
    ring(lens, 0.9, 0.021, 1.895, dark);
    ring(lens, 0.83, 0.014, 1.905, silver);
    label(lens, "FE  24–70mm  F2.8  GM", [1.35, 0.15], [0, -0.54, 1.895], {
      font: "500 54px Arial",
      color: "#abb0b5",
    });
    label(lens, "SONY", [0.58, 0.15], [0, 0.9, 1.898], {
      font: "700 72px Arial",
    });
    const badge = box(lens, [0.15, 0.2, 0.02], [0.94, 0.1, 0.95], red, 0.02);
    badge.rotation.y = Math.PI / 2;

    // Multiple optical surfaces, subtle coatings and deep aperture geometry.
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x102c45,
      roughness: 0.08,
      metalness: 0.83,
      clearcoat: 1,
      clearcoatRoughness: 0.025,
      iridescence: 0.85,
      iridescenceIOR: 1.4,
      iridescenceThicknessRange: [120, 420],
      transparent: true,
      opacity: 0.77,
    });
    cylinder(lens, 0.795, 0.025, 1.895, glass);
    const innerGlass = new THREE.MeshPhysicalMaterial({
      color: 0x062b3d,
      roughness: 0.07,
      metalness: 0.91,
      clearcoat: 1,
      emissive: 0x00121e,
      emissiveIntensity: 0.55,
    });
    cylinder(lens, 0.62, 0.025, 1.862, innerGlass);
    ring(
      lens,
      0.66,
      0.02,
      1.88,
      new THREE.MeshStandardMaterial({
        color: 0x182c4b,
        metalness: 0.85,
        roughness: 0.1,
      }),
    );
    cylinder(lens, 0.27, 0.02, 1.9, black, 0.27, 9);
    ring(
      lens,
      0.35,
      0.008,
      1.915,
      new THREE.MeshBasicMaterial({
        color: 0x346d7b,
        transparent: true,
        opacity: 0.28,
      }),
    );
    const reflection = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 32),
      new THREE.MeshBasicMaterial({
        color: 0x83cae7,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    reflection.position.set(-0.23, 0.3, 1.925);
    reflection.scale.set(1.7, 0.5, 1);
    reflection.rotation.z = -0.6;
    lens.add(reflection);

    const whiteKey = new THREE.DirectionalLight(0xe5edff, 5.8);
    whiteKey.position.set(-3, 6, 6);
    scene.add(whiteKey);
    const rim = new THREE.DirectionalLight(0xff2030, 5.5);
    rim.position.set(5, 1, -3);
    scene.add(rim);
    const cool = new THREE.DirectionalLight(0x8aade4, 2.6);
    cool.position.set(-5, 0.3, -1);
    scene.add(cool, new THREE.AmbientLight(0x8b94a4, 0.7));

    let width = 1;
    let height = 1;
    let frame = 0;
    let visible = true;
    let disposed = false;
    let pointerX = 0;
    let pointerY = 0;
    let scroll = 0;
    let time = 0;
    let previous = 0;
    const target = new THREE.Vector3(0.02, 0.1, 0.75);
    function resize() {
      width = element.clientWidth || 600;
      height = element.clientHeight || 500;
      view.aspect = width / height;
      const distance =
        view.aspect < 1 ? 10.6 / Math.max(view.aspect, 0.65) : 10.6;
      view.position.set(distance * 0.42, distance * 0.22, distance * 0.85);
      view.lookAt(target);
      view.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderOnce();
    }
    function renderOnce() {
      if (!disposed) renderer.render(scene, view);
    }
    function move(event) {
      const rect = element.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      pointerY = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    }
    function leave() {
      pointerX = 0;
      pointerY = 0;
    }
    function onScroll() {
      scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
    }
    function animate(stamp) {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      time += Math.min((stamp - (previous || stamp)) / 1000, 0.05);
      previous = stamp;
      rig.rotation.y = THREE.MathUtils.lerp(
        rig.rotation.y,
        -0.14 + pointerX * 0.24 + scroll * 0.12,
        0.045,
      );
      rig.rotation.x = THREE.MathUtils.lerp(
        rig.rotation.x,
        0.045 + pointerY * 0.13,
        0.045,
      );
      rig.rotation.z = -0.12 + Math.sin(time * 0.45) * 0.012;
      rig.position.y = Math.sin(time * 0.65) * 0.065;
      lens.position.z = THREE.MathUtils.lerp(
        lens.position.z,
        0.58 + scroll * 0.3,
        0.04,
      );
      renderOnce();
      frame = requestAnimationFrame(animate);
    }
    function resume() {
      if (!frame && visible && !document.hidden && !reducedMotion) {
        previous = 0;
        frame = requestAnimationFrame(animate);
      }
    }
    function visibilityChange() {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else resume();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) resume();
        else if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { rootMargin: "80px" },
    );
    observer.observe(element);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(element);
    if (!reducedMotion) {
      element.addEventListener("pointermove", move, { passive: true });
      element.addEventListener("pointerleave", leave);
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", visibilityChange);
    }
    rig.rotation.set(0.045, -0.14, -0.12);
    resize();
    onScroll();
    resume();
    setReady(true);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizeObserver.disconnect();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", visibilityChange);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material]) {
            materials.add(material);
            for (const value of Object.values(material))
              if (value?.isTexture) textures.add(value);
          }
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reducedMotion]);

  return (
    <div
      role="img"
      aria-label="Interactive three-dimensional camera illustration inspired by the Sony A7 IV"
      style={{ position: "relative", width: "100%", height: "100%" }}
    >
      {!ready && (
        <svg
          viewBox="0 0 700 550"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
          }}
        >
          <defs>
            <linearGradient id="cf-body" x2="1" y2="1">
              <stop stopColor="#444952" />
              <stop offset=".4" stopColor="#17191d" />
              <stop offset="1" stopColor="#030406" />
            </linearGradient>
            <radialGradient id="cf-glass">
              <stop stopColor="#03060c" />
              <stop offset=".35" stopColor="#103646" />
              <stop offset=".6" stopColor="#05080e" />
              <stop offset=".8" stopColor="#243441" />
              <stop offset="1" stopColor="#030407" />
            </radialGradient>
          </defs>
          <g transform="translate(20 20) rotate(-9 350 275)">
            <rect
              x="128"
              y="156"
              width="370"
              height="235"
              rx="28"
              fill="url(#cf-body)"
              stroke="#555962"
            />
            <rect
              x="235"
              y="117"
              width="110"
              height="75"
              rx="14"
              fill="url(#cf-body)"
            />
            <rect
              x="444"
              y="160"
              width="67"
              height="236"
              rx="20"
              fill="#111216"
              stroke="#4a2529"
            />
            <text
              x="290"
              y="160"
              fill="white"
              textAnchor="middle"
              fontFamily="Georgia"
              fontWeight="bold"
              fontSize="24"
            >
              SONY
            </text>
            <circle
              cx="318"
              cy="289"
              r="125"
              fill="#101317"
              stroke="#4c4f55"
              strokeWidth="5"
            />
            <circle
              cx="328"
              cy="300"
              r="113"
              fill="#090b0f"
              stroke="#555861"
              strokeWidth="2"
            />
            <circle
              cx="335"
              cy="307"
              r="93"
              fill="url(#cf-glass)"
              stroke="#677381"
              strokeWidth="2"
            />
            <circle cx="335" cy="307" r="34" fill="#010204" />
            <ellipse
              cx="306"
              cy="265"
              rx="21"
              ry="8"
              fill="#9ad4ed"
              opacity=".3"
            />
          </g>
        </svg>
      )}
      <div
        ref={host}
        style={{ width: "100%", height: "100%", position: "relative" }}
      />
    </div>
  );
}
