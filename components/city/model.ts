import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { avenue, bridges, edge, quay, rear, stopIndex, type Stop } from "./route";

const asphalt = 0x43536b,
  ivory = 0xfff4df,
  navy = 0x24364b,
  orange = 0xff5622;

type Block = { matrix: THREE.Matrix4; day: number; night?: number; stop?: number };

// Batch boxes by moving part, so the skyline costs one draw call.
class Blocks {
  items: Block[] = [];
  stop?: number;
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    day: number,
    night?: number,
    tilt = 0,
  ) {
    const matrix = new THREE.Matrix4().makeRotationX(tilt).scale(new THREE.Vector3(w, d, h));
    matrix.setPosition(x, y, z);
    this.items.push({ matrix, day, night, stop: this.stop });
  }
}

// Queue each corner as a real bend. Both circuits share the far road behind
// the towers, and position and heading match at the end of each lap.
function trafficLoop(south: number) {
  const half = edge + 0.23;
  const north = rear + 0.23;
  const route = new THREE.CurvePath<THREE.Vector2>();
  const corners = [
    [half, north],
    [-half, north],
    [-half, south],
    [half, south],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const inset = (a: THREE.Vector2, b: THREE.Vector2) => a.clone().lerp(b, 0.48 / a.distanceTo(b));
  corners.forEach((point, i) => {
    const next = corners[(i + 1) % 4];
    const start = inset(point, corners[(i + 3) % 4]);
    const end = inset(point, next);
    route.add(new THREE.QuadraticBezierCurve(start, point, end));
    route.add(new THREE.LineCurve(end, inset(next, point)));
  });
  return route;
}

export function cityModel(scene: THREE.Scene) {
  const geometry = new THREE.BoxGeometry();
  const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.069);
  const material = new THREE.MeshLambertMaterial();
  const litMaterial = new THREE.MeshBasicMaterial();
  const batches: { mesh: THREE.InstancedMesh; items: Block[]; light: boolean }[] = [];
  const targets: THREE.InstancedMesh[] = [];
  const stopByMesh = new Map<THREE.InstancedMesh, Block[]>();
  const windows = new Set<Block>();
  function make(blocks: Blocks, parent: THREE.Object3D = scene, light = false) {
    const items = blocks.items;
    const mesh = new THREE.InstancedMesh(
      parent === scene ? geometry : rounded,
      light ? litMaterial : material,
      items.length,
    );
    items.forEach((item, i) => mesh.setMatrixAt(i, item.matrix));
    mesh.castShadow = !light && parent === scene;
    mesh.receiveShadow = !light;
    batches.push({ mesh, items, light });
    if (items.some((i) => i.stop !== undefined)) {
      targets.push(mesh);
      stopByMesh.set(mesh, items);
    }
    parent.add(mesh);
    return mesh;
  }
  let seed = 144;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const pick = (colors: number[]) => colors[Math.floor(random() * colors.length)];
  const base = new Blocks(),
    lamps = new Blocks(),
    front = new Blocks();
  const box = base.box.bind(base);
  const grass = 0x90c856;
  box(0, 0.47, -0.55, 11.52, 9.54, 0.97, 0xb97759);
  box(0, 0.47, -0.15, 11.56, 9.56, 0.36, 0xf2b679);
  box(0, -2.12, 0.039, 11.58, 1.8, 0.26, 0x1bbacf);
  box(0, 1.96, 0.14, 11.58, 6.56, 0.36, grass);
  box(0, -3.62, 0.14, 11.58, 1.36, 0.36, grass);
  for (const y of [-3, -1.285]) box(0, y, 0.251, 11.58, 0.13, 0.19, ivory);
  const ripples = new Blocks();
  for (let i = 0; i < 100; i++) {
    ripples.box(
      random() * 9.78 - 4.89,
      random() * 1.46 - 2.88,
      0.177,
      0.04 + random() * 0.27,
      0.043,
      0.014,
      pick([0x6de6e6, 0x45d7e4, 0x99f9f1]),
    );
  }
  const water = make(ripples);
  water.castShadow = false;
  for (const y of [avenue, quay, rear]) {
    box(0, y, 0.337, 11.36, 1.04, 0.044, asphalt);
    for (let i = -10; i <= 10; i++) {
      if (bridges.every((x) => Math.abs(i * 0.48 - x) > 0.43))
        box(i * 0.48, y, 0.37, 0.22, 0.036, 0.012, ivory);
    }
  }
  // A red arch connects the two banks. The outer bridges close the loop.
  for (const x of bridges) {
    const main = x === bridges[1],
      w = 1.04;
    box(x, (rear + quay) / 2, 0.338, w, rear - quay, 0.047, asphalt);
    for (let i = 0; i < 17; i++) {
      const y = quay + 0.59 + i * 0.46;
      if (Math.abs(y - avenue) > 0.58 && y < rear - 0.44) box(x, y, 0.373, 0.035, 0.21, 0.012, ivory);
    }
    box(x, -2.14, 0.23, w + 0.045, 1.8, 0.218, ivory);
    for (const side of [-1, 1]) {
      const edge = x + (side * w) / 2;
      box(edge, -2.14, 0.438, 0.063, 1.81, 0.163, main ? orange : ivory);
      if (main) {
        for (let i = 0; i < 9; i++) {
          const height = 0.59 - 0.031 * (i - 4) ** 2;
          const y = -3.02 + i * 0.22;
          box(edge, y, 0.5 + height / 2, 0.055, 0.063, height, orange);
          if (i) {
            const delta = 0.031 * (9 - 2 * i);
            box(
              edge,
              y - 0.11,
              0.5 + height - delta / 2,
              0.078,
              Math.hypot(0.22, delta) + 0.026,
              0.078,
              orange,
              undefined,
              Math.atan2(delta, 0.22),
            );
          }
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      box(x - w * 0.38 + i * w * 0.151, 0.04, 0.374, 0.057, 0.226, 0.015, ivory);
      if (main) box(x - w * 0.38 + i * w * 0.151, 1.256, 0.374, 0.057, 0.205, 0.015, ivory);
    }
  }

  const beacons: THREE.Sprite[] = [];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(40, 40, 0, 40, 40, 40);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.18, "#ffefa2cf");
  gradient.addColorStop(0.45, "#ff861761");
  gradient.addColorStop(1, "#ff300000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 80, 80);
  const halo = new THREE.CanvasTexture(canvas);
  const nightLights = new THREE.Group();
  const headlamps: THREE.Sprite[] = [];
  scene.add(nightLights);
  const glowMaterial = new THREE.SpriteMaterial({
    map: halo,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beaconMaterial = new THREE.SpriteMaterial({ map: halo, depthWrite: false, color: 0xff5325 });
  function glow(x: number, y: number, z: number, size: number, beacon = false) {
    const sprite = new THREE.Sprite(beacon ? beaconMaterial : glowMaterial);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    if (beacon) {
      scene.add(sprite);
      beacons.push(sprite);
    } else nightLights.add(sprite);
  }

  function tower(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
    glass: number,
    style: number,
    stop?: number,
  ) {
    const block = y < 0 ? front : base;
    block.stop = stop;
    const add = block.box.bind(block);
    function pane(px: number, py: number, pz: number, width: number, depth: number, height: number) {
      const lit = random() < 0.52;
      add(
        px,
        py,
        pz,
        width,
        depth,
        height,
        glass,
        lit ? pick([0xffd58a, 0xffebae, 0x9fddff]) : 0x143665,
      );
      windows.add(block.items[block.items.length - 1]);
    }
    add(x, y, 0.384, w + 0.12, d + 0.115, 0.109, ivory);
    add(x, y, 0.43 + h / 2, w, d, h, color);
    add(x, y, 0.43 + h, w + 0.09, d + 0.09, 0.084, ivory);
    add(x, y, 0.49 + h, w - 0.13, d - 0.13, 0.041, 0x93aebe);
    add(x + 0.09, y, 0.58 + h, w * 0.51, d * 0.4, 0.204, color);
    if (h > 3) {
      add(x - 0.18, y, h + 0.98, 0.053, 0.053, 0.968, navy);
      lamps.box(x - 0.18, y, h + 1.47, 0.103, 0.103, 0.148, 0xff3517);
      glow(x - 0.18, y, h + 1.47, 0.51, true);
    }
    if (style === 3) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 6; j++) {
          const z = 0.43 + (h * (j + 0.5)) / 6;
          pane(x - w / 2 + (w * (i + 0.5)) / 6, y - d / 2 - 0.018, z, w * 0.125, 0.052, h / 6 - 0.02);
          pane(x + w / 2 + 0.018, y - d / 2 + (d * (i + 0.5)) / 6, z, 0.052, d * 0.125, h / 6 - 0.02);
        }
      }
      for (let j = 1; j <= 3; j++) add(x, y, 0.42 + (h * j) / 3, w + 0.132, d + 0.13, 0.07, ivory);
    } else {
      const floors = Math.round(h / 0.398);
      for (let j = 0; j < floors; j++) {
        const z = 0.42 + ((j + 0.5) * h) / floors;
        if (style === 1) {
          pane(x, y, z, w + 0.039, d + 0.039, 0.28);
          for (let k = 0; k < 4; k++)
            add(x - w * 0.4 + w * 0.267 * k, y - d / 2 - 0.023, z, 0.034, 0.04, 0.317, ivory);
        } else {
          const cols = Math.floor(w / 0.33),
            rows = Math.floor(d / 0.33);
          for (let k = 0; k < cols; k++)
            pane(x - w / 2 + ((k + 0.5) * w) / cols, y - d / 2 - 0.018, z, 0.194, 0.048, 0.214);
          for (let k = 0; k < rows; k++)
            pane(x + w / 2 + 0.018, y - d / 2 + ((k + 0.5) * d) / rows, z, 0.048, 0.194, 0.214);
        }
      }
    }
    add(x, y - d / 2 - 0.04, 0.728, 0.376, 0.099, 0.58, navy);
    add(x, y - d / 2 - 0.105, 1.04, 0.586, 0.265, 0.067, color);
    block.stop = undefined;
  }
  tower(-3.68, 3.08, 1.39, 1.55, 2.91, 0xffa454, 0x334e70, 2, stopIndex("about"));
  tower(-1.36, 3.1, 1.49, 1.7, 5.71, 0xf3f3e9, 0x2479b5, 3, stopIndex("truviz"));
  tower(-2.75, 1.91, 1.15, 1.13, 2.04, 0xfbf4e6, 0x3da5c0, 1, stopIndex("pinchforth"));

  // Each sign is made of small illuminated blocks. Its pixels share the building's hit target.
  const signs = new Map<Stop["id"], { mesh: THREE.InstancedMesh; blocks: Blocks }>();
  function sign(
    id: Stop["id"],
    x: number,
    y: number,
    z: number,
    rows: string[],
    color: number,
    unit = 0.09,
  ) {
    const blocks = new Blocks();
    blocks.stop = stopIndex(id);
    rows.forEach((row, j) =>
      [...row].forEach((pixel, i) => {
        if (pixel !== ".")
          blocks.box(
            (i - (row.length - 1) / 2) * unit,
            0,
            (rows.length - 1 - j) * unit,
            unit,
            0.095,
            unit,
            pixel === "#" ? color : navy,
          );
      }),
    );
    const mesh = make(blocks, scene, true);
    mesh.position.set(x, y, z);
    signs.set(id, { mesh, blocks });
  }
  function updateSign(id: Stop["id"], selection: number | null) {
    const sign = signs.get(id);
    if (!sign) return;
    const { mesh, blocks } = sign;
    const tint = new THREE.Color();
    mesh.scale.x = id === "harungtan" && selection === 2 ? 1.32 : 1;
    blocks.items.forEach(({ matrix, day }, i) => {
      const [x, , z] = new THREE.Vector3().setFromMatrixPosition(matrix).toArray();
      let color = day;
      if (selection !== null && day !== navy) {
        if (id === "gglobby") color = x < (selection - 2.5) * 0.23 ? 0x64ffb9 : 0xab73ef;
        if (id === "saedi") color = [0xffde55, 0x76ddff, 0x64ffb9][selection];
        if (id === "zentrix") color = z < selection * 0.105 ? 0x56ffe2 : 0x176a78;
        if (id === "harungtan") color = [0xfff6d7, 0x60dfff, 0xff8267][selection];
      }
      mesh.setColorAt(i, tint.set(color));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // Zentrix Studio occupies three low buildings around a small courtyard.
  const studio = stopIndex("zentrix");
  tower(1.27, 3.32, 0.95, 1.17, 1.67, 0x0e9389, 0x16395a, 1, studio);
  tower(2.24, 3.05, 0.78, 1.32, 1.16, 0x36b7b4, 0x193e6b, 2, studio);
  tower(1.72, 1.88, 0.96, 0.72, 0.95, 0xff894a, 0x193e6b, 1, studio);
  sign(
    "zentrix",
    1.27,
    3.02,
    2.23,
    ["......##.", "...##.##.", "...##.##.", "##.##.##.", "##.##.##."],
    0x56ffe2,
  );

  const shop = stopIndex("harungtan");
  tower(3.56, 3.11, 1.49, 1.36, 2.05, 0xffbb43, 0x204a68, 1, shop);
  tower(3.43, 1.81, 1.58, 0.908, 1.08, 0xffce78, 0x3c668b, 2, shop);
  base.stop = shop;
  for (let i = 0; i < 11; i++)
    base.box(2.68 + i * 0.15, 1.24, 1.22, 0.15, 0.32, 0.16, i % 2 ? ivory : 0xe7492b, undefined, 0.3);
  base.stop = undefined;
  sign(
    "harungtan",
    3.56,
    2.76,
    2.63,
    [".##...##.", "#########", "#########", "..#####..", "..#####..", "..#####..", "..#####.."],
    0xfff6d7,
    0.108,
  );

  tower(2.1, -0.59, 1.32, 0.88, 1.77, 0x6542ab, 0x33216c, 1, stopIndex("gglobby"));
  sign(
    "gglobby",
    2.1,
    -0.85,
    2.33,
    [".#########.", "##o#####o##", "#ooo###o###", "##o########", "###.....###"],
    0xe892ff,
    0.104,
  );
  tower(-1.58, -0.59, 1.54, 1, 1.26, 0xf35934, 0x623f54, 2, stopIndex("saedi"));
  sign(
    "saedi",
    -1.58,
    -0.9,
    1.84,
    ["....###....", "..#######..", "###########", "..#######.#", "..#######.#", "...#####..."],
    0xffde55,
    0.102,
  );
  function tree(x: number, y: number, k: number, season = false) {
    const block = y < 0 ? front : base;
    block.box(x, y, 0.35 + 0.36 * k, 0.1 * k, 0.1 * k, 0.74 * k, 0x83513b);
    const colors = season
      ? random() < 0.52
        ? [0xfe7b79, 0xff9594, 0xffc092]
        : [0xf49b27, 0xffc629, 0xffdc3a]
      : random() < 0.57
        ? [0x167854, 0x41a543, 0x94cd3f]
        : [0x046453, 0x019874, 0x49bb69];
    for (let i = 0; i < 7; i++) {
      const q = (i === 6 ? 0.016 : 0.194) * k;
      block.box(
        x + q * Math.cos(i * 2.4),
        y + q * Math.sin(i * 2.4),
        0.32 + (0.68 + 0.065 * i) * k,
        0.415 * k,
        0.413 * k,
        0.474 * k,
        colors[Math.floor(i / 3)],
      );
    }
  }
  const trees = [
    [-4.31, 1.66],
    [-4.57, 3.77],
    [-2.62, 3.65],
    [-1.72, 1.69],
    [-0.78, 1.65],
    [0.91, 1.71],
    [4.48, 1.56],
    [4.54, 2.71],
    [2.62, 3.76],
    [-4, -0.55],
    [-3.41, -0.81],
    [-2.86, -0.38],
    [3.38, -0.65],
    [4, -0.44],
  ];
  trees.forEach(([x, y], i) => tree(x, y, 0.72 + random() * 0.39, [0, 3, 4, 6, 9, 12].includes(i)));
  [-3.97, -3.31, -2.54, -1.52, -0.79, 1.32, 2.77, 3.62, 4.06].forEach((x, i) =>
    tree(x, -3.12, 0.55 + random() * 0.31, i % 3 === 0),
  );
  for (const x of [-4.14, -2.49, -0.58, 1.03, 3.68]) {
    box(x, 0.037, 0.821, 0.047, 0.047, 0.935, navy);
    box(x, 0.151, 1.29, 0.065, 0.265, 0.073, navy);
    lamps.box(x, 0.28, 1.261, 0.133, 0.168, 0.081, 0xffdf86);
    glow(x, 0.27, 1.258, 0.87);
  }
  const island = make(base);
  const lowRise = make(front);
  const lighting = make(lamps, scene, true);
  const clouds = [
    [-5, 2.1, 4.65, 1],
    [4.13, 2.61, 5.78, 1.11],
    [-4.23, -2.48, 3.74, 0.63],
    [5.47, -1.44, 3.4, 0.66],
  ].map(([x, y, z, k]) => {
    const blocks = new Blocks();
    for (let i = 0; i < 11; i++)
      blocks.box(
        (random() - 0.5) * 1.84 * k,
        (random() - 0.5) * 0.9 * k,
        (random() - 0.4) * 0.45 * k,
        (0.57 + random() * 0.34) * k,
        0.66 * k,
        (0.31 + random() * 0.34) * k,
        0xfffcf8,
      );
    const mesh = make(blocks);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    return { mesh, x };
  });
  const ferry = new Blocks();
  ferry.box(0, 0, 0.27, 1.12, 0.46, 0.21, ivory);
  ferry.box(0, 0, 0.43, 0.72, 0.37, 0.15, 0x265169);
  ferry.box(0, 0, 0.53, 0.82, 0.436, 0.08, orange);
  for (let i = 0; i < 6; i++) ferry.box(-0.29 + 0.113 * i, -0.19, 0.428, 0.035, 0.016, 0.159, ivory);
  const boat = make(ferry);
  boat.castShadow = false;

  function vehicle(color: number, driver = false) {
    const group = new THREE.Group(),
      body = new Blocks(),
      lights = new Blocks();
    const headlights = new THREE.Sprite(glowMaterial);
    headlights.position.set(0.41, 0, 0.156);
    headlights.scale.set(0.41, 0.26, 1);
    group.add(headlights);
    headlamps.push(headlights);
    const add = body.box.bind(body);
    add(0, 0, 0.136, 0.68, 0.335, 0.166, color);
    add(0, 0, 0.087, 0.705, 0.32, 0.047, navy);
    for (const side of [-1, 1]) {
      lights.box(0.344, 0.102 * side, 0.155, 0.019, 0.077, 0.058, 0xfff5bf);
      lights.box(-0.344, 0.102 * side, 0.155, 0.019, 0.081, 0.052, 0xff4028);
      for (const x of [-0.213, 0.213]) {
        add(x, 0.166 * side, 0.088, 0.153, 0.059, 0.153, 0x1a2032);
        add(x, 0.2 * side, 0.088, 0.075, 0.018, 0.075, ivory);
      }
    }
    if (driver) {
      add(-0.093, 0, 0.219, 0.36, 0.304, 0.038, navy);
      add(-0.238, 0, 0.28, 0.082, 0.302, 0.144, navy);
      add(0.14, 0, 0.283, 0.045, 0.322, 0.144, 0x8bdff9);
      add(-0.076, 0, 0.342, 0.193, 0.237, 0.214, 0x1676d0);
      add(-0.068, 0, 0.516, 0.237, 0.245, 0.245, 0xd68b5a);
      add(-0.069, 0, 0.635, 0.26, 0.269, 0.083, 0x2d1f20);
      add(0.016, -0.04, 0.675, 0.109, 0.189, 0.057, 0x432c24);
      add(0.018, 0.076, 0.656, 0.112, 0.081, 0.063, 0x392720);
      add(-0.175, 0, 0.55, 0.07, 0.268, 0.15, 0x2d1f20);
      add(0.032, 0, 0.453, 0.056, 0.241, 0.052, 0x4b2c22);
      for (const side of [-1, 1]) {
        add(0.056, 0.067 * side, 0.545, 0.022, 0.035, 0.05, 0x171830);
        add(-0.04, 0.121 * side, 0.543, 0.163, 0.031, 0.046, 0x212432);
        add(0.04, 0.118 * side, 0.354, 0.155, 0.069, 0.073, 0xe8a269);
        add(0, 0.174 * side, 0.172, 0.566, 0.008, 0.05, ivory);
      }
    } else {
      add(-0.013, 0, 0.265, 0.397, 0.294, 0.139, 0x254365);
      add(-0.019, 0, 0.341, 0.345, 0.301, 0.038, color);
      add(0, 0, 0.267, 0.03, 0.306, 0.136, color);
    }
    make(body, group);
    make(lights, group, true);
    scene.add(group);
    return group;
  }
  const player = vehicle(0xff4a0f, true);
  player.scale.setScalar(1.22);
  const outer = trafficLoop(quay - 0.23);
  const inner = trafficLoop(avenue - 0.23);
  // Alternate long and short laps. Half a headway separates the streams
  // where the avenue rejoins the perimeter.
  const fullLength = outer.getLength() + inner.getLength();
  const traffic = [0xff4414, 0xffc623, 0xf9ffff, 0x0db3ac, 0xffda37, 0xf45f28, 0xf56c97, 0x1aa5ea].map(
    (color) => vehicle(color),
  );
  const ambient = new THREE.HemisphereLight(0xfffaff, 0xf6d7cd, 1.97);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.15);
  sun.position.set(-4, -7, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 35 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00012;
  scene.add(sun);

  function setNight(night: boolean) {
    ambient.color.set(night ? 0x9ebeff : 0xfffaff);
    ambient.groundColor.set(night ? 0x817add : 0xf6d7cd);
    ambient.intensity = night ? 1.16 : 1.97;
    sun.color.set(night ? 0x819dff : 0xfff0d0);
    sun.intensity = night ? 1.24 : 2.15;
    nightLights.visible = night;
    for (const lamp of headlamps) lamp.visible = night;
    const tint = new THREE.Color();
    for (const { mesh, items, light } of batches) {
      items.forEach((item, i) => {
        tint.set(night ? (item.night ?? item.day) : item.day);
        if (night && windows.has(item) && item.night !== 0x143665) {
          tint.r *= 13;
          tint.g *= 5.2;
          tint.b *= 1.72;
        }
        mesh.setColorAt(i, tint);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.material = light ? litMaterial : material;
    }
  }
  // Grow walls and their windows about the same foundation. Always transform
  // the original matrices, so skipping restores the exact final geometry.
  const current = new THREE.Matrix4();
  const layers = [
    { mesh: island, items: base.items },
    { mesh: lowRise, items: front.items },
  ];
  for (const { mesh } of layers) mesh.computeBoundingSphere();
  const towerStop = stopIndex("truviz");
  function assemble(progress: number) {
    const ramp = (start: number, end: number) => THREE.MathUtils.smoothstep(progress, start, end);
    for (const { mesh, items } of layers) {
      items.forEach(({ matrix, stop }, i) => {
        const x = matrix.elements[12],
          z = matrix.elements[14];
        if (z <= 0.37 && stop === undefined) return;
        const start = stop === undefined ? 0.18 + (x + 6) * 0.02 : 0.24 + stop * 0.043;
        const end = stop === undefined ? start + 0.29 : stop === towerStop ? 0.95 : start + 0.43;
        const growth = ramp(start, end);
        if (growth === 1) mesh.setMatrixAt(i, matrix);
        else {
          current.copy(matrix);
          current.elements[2] *= growth;
          current.elements[6] *= growth;
          current.elements[10] *= growth;
          current.elements[14] = growth === 0 ? -200 : 0.32 + (z - 0.32) * growth;
          mesh.setMatrixAt(i, current);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const [id, { mesh }] of signs) {
      const start = 0.67 + stopIndex(id) * 0.043;
      mesh.scale.setScalar(ramp(start, start + 0.11));
    }
    for (const { mesh } of clouds) mesh.scale.setScalar(ramp(0.59, 0.95));
    for (const car of traffic) car.scale.setScalar(ramp(0.64, 0.84));
    boat.scale.setScalar(ramp(0.48, 0.72));
    for (const sprite of nightLights.children) sprite.visible = progress >= 0.78;
    for (const sprite of beacons) sprite.visible = progress >= 0.94;
    lighting.visible = progress >= 0.94;
  }
  function animate(time: number, zoom: number, cutaway: number) {
    beaconMaterial.opacity = 0.49 + 0.51 * Math.cos(time * 4.25);
    for (const beacon of beacons) beacon.scale.setScalar(0.36 + beaconMaterial.opacity * 0.33);
    clouds.forEach(({ mesh, x }, i) => {
      mesh.position.x = x + Math.sin(time * 0.27 + i) * 0.31;
      mesh.visible = zoom < 0.25;
    });
    boat.position.set(-2.23 + Math.sin(time * 0.41) * 1.39, -2.12, Math.sin(time * 2) * 0.016);
    water.position.x = Math.sin(time * 0.54) * 0.07;
    lowRise.scale.z = 1 - cutaway * 0.52;
    lowRise.position.z = 0.32 * (1 - lowRise.scale.z);
    for (const id of ["saedi", "gglobby"] as const) {
      const mesh = signs.get(id)!.mesh;
      mesh.position.z = (id === "saedi" ? 1.84 : 2.33) * lowRise.scale.z + lowRise.position.z;
      mesh.scale.z = lowRise.scale.z;
    }
    traffic.forEach((car, i) => {
      const distance = (time * 0.93 + (fullLength * (i + 0.21)) / traffic.length) % fullLength;
      const path = distance < outer.getLength() ? outer : inner;
      const t =
        path === outer
          ? distance / outer.getLength()
          : (distance - outer.getLength()) / inner.getLength();
      const point = path.getPoint(t);
      const next = path.getPoint((t + 0.002) % 1);
      car.position.set(point.x, point.y, 0.37);
      car.rotation.z = Math.atan2(next.y - point.y, next.x - point.x);
    });
  }
  return {
    player,
    targets,
    animate,
    assemble,
    updateSign,
    setNight,
    getStop(hit: THREE.Intersection<THREE.InstancedMesh>) {
      return stopByMesh.get(hit.object)?.[hit.instanceId ?? -1]?.stop;
    },
    dispose() {
      for (const { mesh } of batches) mesh.dispose();
      geometry.dispose();
      rounded.dispose();
      material.dispose();
      litMaterial.dispose();
      glowMaterial.dispose();
      beaconMaterial.dispose();
      halo.dispose();
      sun.shadow.dispose();
    },
  };
}
