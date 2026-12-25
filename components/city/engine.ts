import * as THREE from "three";
import { cityModel } from "./model";
import {
  avenue,
  driverLane,
  distance,
  driveStep,
  routeTo,
  start,
  stops,
  type Direction,
  type Point,
} from "./route";

export type View = "intro" | "drive" | "map";
export type Engine = ReturnType<typeof createCity>;

export function createCity(
  canvas: HTMLCanvasElement,
  markers: HTMLDivElement,
  arrive: (i: number) => void,
  report: (text: string) => void,
) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7, 7, 7, -7, 0.1, 100);
  camera.up.set(0, 0, 1);
  const webgl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!webgl) throw new Error("WebGL unavailable");
  const renderer = new THREE.WebGLRenderer({ canvas, context: webgl, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const city = cityModel(scene);
  city.setNight(false);
  const car = city.player;
  const pos = { ...start };
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const aim = new THREE.Vector2(),
    tilt = new THREE.Vector2();
  function followPointer(e: PointerEvent) {
    if (view !== "intro" || e.pointerType !== "mouse") return;
    aim.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
  }
  window.addEventListener("pointermove", followPointer);
  const target = new THREE.Vector3(0, 0, 1.67);
  const center = new THREE.Vector3();
  const markerPoint = new THREE.Vector3();
  const buttons = Array.from(markers.querySelectorAll("button"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let view: View = "intro",
    zoom = 0,
    selected: number | null = null,
    signValue: number | null = null,
    closeUp = 0,
    cutaway = 0,
    shotHeight = 0,
    time = 0,
    path: Point[] = [],
    goal = -1;
  let width = 0,
    height = 0,
    frame = 0,
    last = 0,
    dirty = true;
  let heading = Math.PI / 2,
    hold: Direction | null = null;
  let paused = false;
  let pixelLimit = 1920;
  let slowFrames = 0;
  let shadowZoom = 0;
  let build: { start: number; duration: number } | null = null;
  function finishBuild() {
    if (!build) return;
    build = null;
    city.assemble(1);
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8, pixelLimit / Math.max(width, height)));
    renderer.setSize(width, height, false);
    dirty = true;
  }
  function reset() {
    Object.assign(pos, start);
    heading = car.rotation.z = Math.PI / 2;
    goal = -1;
    path = [];
    hold = null;
    selected = null;
    report("");
  }
  function go(index: number) {
    goal = index;
    hold = null;
    path = routeTo(pos, stops[index].position);
    report("Driving to " + stops[index].pin);
    dirty = true;
  }
  function step(direction: Direction) {
    goal = -1;
    path = driveStep(pos, direction);
    report(path.length ? "" : "End of road · Choose another direction");
    dirty = true;
  }
  function drive(dt: number) {
    let remaining = reduce.matches && goal >= 0 ? Infinity : dt * (goal >= 0 ? 3.8 : 2.1);
    while (path.length) {
      const next = path[0];
      const length = distance(pos, next);
      if (length > 0.0001) heading = Math.atan2(next.y - pos.y, next.x - pos.x);
      if (length > remaining) {
        pos.x += ((next.x - pos.x) * remaining) / length;
        pos.y += ((next.y - pos.y) * remaining) / length;
        break;
      }
      Object.assign(pos, path.shift());
      remaining -= length;
      if (!path.length) {
        const stop = goal >= 0 ? goal : stops.findIndex((s) => distance(s.position, pos) < 0.01);
        goal = -1;
        report("");
        if (hold) step(hold);
        else if (stop >= 0) arrive(stop);
      }
    }
    const diff = heading - car.rotation.z;
    car.rotation.z += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 16));
  }
  function positionCamera(dt: number, progress: number) {
    const isDriving = view === "drive";
    const smooth = reduce.matches ? 1 : 1 - Math.exp(-dt * 6);
    zoom = THREE.MathUtils.lerp(zoom, Number(isDriving), smooth);
    if (Math.abs(zoom - Number(isDriving)) < 0.002) zoom = Number(isDriving);
    const aspect = width / height;
    const overview = (view === "intro" ? 14.95 : aspect < 1 ? 15.95 : 17.1) / Math.min(1, aspect);
    const focus = selected === null ? null : stops[selected];
    closeUp = THREE.MathUtils.lerp(closeUp, Number(!!focus), smooth);
    cutaway = THREE.MathUtils.lerp(
      cutaway,
      Number(isDriving && (!focus || focus.anchor[1] > 0)),
      smooth,
    );
    const mobile = width <= 760 && (height > 550 || width <= height);
    const driveHeight = Math.min(8.6, 5.45 / Math.min(1, aspect));
    const buildingHeight =
      focus?.id === "truviz" ? 7.65 : focus ? Math.max(3.6, focus.anchor[2] + 1.55) : driveHeight;
    shotHeight = THREE.MathUtils.lerp(
      shotHeight || driveHeight,
      focus ? buildingHeight * (mobile ? 3.15 : 1.22) : driveHeight,
      smooth,
    );
    const span = THREE.MathUtils.lerp(overview, shotHeight, zoom);
    const hover = view === "intro" && !reduce.matches;
    const backRoad = THREE.MathUtils.smoothstep(pos.y, avenue, 4.5) * zoom;
    if (hover && !paused) tilt.lerp(aim, 1 - Math.exp(-dt * 3));
    const turn = 1 - THREE.MathUtils.smoothstep(progress, 0.12, 0.96);
    const sway = hover ? 0.63 * Math.sin(time * 0.55) + tilt.x * 2.1 : 0;
    const pitch = hover ? 0.32 * Math.cos(time * 0.72) + tilt.y * 1.7 : 0;
    if (focus) {
      center.set(
        focus.anchor[0],
        focus.anchor[1],
        focus.id === "truviz" ? 3.68 : focus.anchor[2] * 0.54 + 0.26,
      );
    } else if (isDriving) {
      center.set(car.position.x * 0.92, car.position.y + 0.63, 0.77);
    } else center.set(0, 0.39, view === "intro" ? 1.56 - turn * 1.5 : 1.75);
    target.lerp(center, smooth);
    camera.position
      .set(
        11 - zoom * 7 + sway - backRoad * 3.85 - turn * 12,
        -16 + backRoad * 14.9,
        10.33 + zoom * 7.2 + pitch - closeUp * 9.5 + turn * 8,
      )
      .add(target);
    camera.lookAt(target);
    // Shift the orthographic frame so the selected facade stays clear of the story panel.
    const horizontal = !mobile ? (closeUp * Math.min(width * 0.23, 260) * span) / height : 0;
    const vertical = mobile ? -closeUp * span * 0.255 : 0;
    camera.top = span / 2 + vertical;
    camera.bottom = -span / 2 + vertical;
    camera.right = (span * aspect) / 2 + horizontal;
    camera.left = -(span * aspect) / 2 + horizontal;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (!isDriving) {
      buttons.forEach((pin, i) => {
        markerPoint.set(...stops[i].anchor).project(camera);
        pin.style.left = (markerPoint.x + 1) * 50 + "%";
        pin.style.top = (1 - markerPoint.y) * 50 + "%";
      });
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    if (!width || !height || elapsed < (view === "intro" ? 1 / 32 : 1 / 62)) return;
    if (!dirty && view === "intro" && (paused || reduce.matches)) return;
    if (elapsed > 0.075 && elapsed < 0.65 && ++slowFrames === 8 && pixelLimit > 1050) {
      pixelLimit = 1050;
      resize();
    }
    const dt = Math.min(elapsed, 0.24);
    last = now;
    if (!paused && !reduce.matches) time += dt;
    if (view === "drive") drive(dt);
    car.visible = view !== "intro";
    const lane = driverLane(pos.x, pos.y);
    car.position.set(lane.x, lane.y, 0.37);
    const progress = build ? THREE.MathUtils.clamp((now - build.start) / build.duration, 0, 1) : 1;
    positionCamera(dt, progress);
    city.animate(time, zoom, cutaway);
    if (build) {
      if (progress === 1) finishBuild();
      else {
        city.assemble(progress);
        renderer.shadowMap.needsUpdate = true;
      }
    }
    if (
      Math.abs(cutaway - shadowZoom) > 0.15 ||
      (cutaway !== shadowZoom && (cutaway === 0 || cutaway === 1))
    ) {
      renderer.shadowMap.needsUpdate = true;
      shadowZoom = cutaway;
    }
    renderer.render(scene, camera);
    dirty = false;
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });
  observer.observe(canvas);
  resize();
  return {
    go,
    startBuild(duration: number) {
      if (view !== "intro" || reduce.matches) return;
      build = { start: performance.now(), duration };
      dirty = true;
    },
    finishBuild,
    preview(value: number) {
      if (selected === null) return;
      signValue = value;
      city.updateSign(stops[selected].id, value);
    },
    setView(next: View, index: number | null) {
      if (next !== "intro") finishBuild();
      if (selected !== null && index !== selected) {
        city.updateSign(stops[selected].id, null);
        signValue = null;
      }
      if (next === "intro") reset();
      if (next === "map") {
        path = [];
        goal = -1;
        report("");
      }
      view = next;
      selected = index;
      if (next !== "drive" || index !== null) hold = null;
      if (next === "intro") zoom = closeUp = cutaway = 0;
      if (next === "intro") target.set(0, 0.39, 1.56);
      resize();
    },
    press(direction: Direction) {
      if (view !== "drive" || selected !== null) return;
      hold = direction;
      step(direction);
    },
    release() {
      hold = null;
    },
    setLight(night: boolean) {
      city.setNight(night);
      if (selected !== null) city.updateSign(stops[selected].id, signValue);
      dirty = true;
    },
    pause(value: boolean) {
      paused = value;
      dirty = true;
    },
    pick(clientX: number, clientY: number) {
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2,
      );
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects<THREE.InstancedMesh>(city.targets, false)[0];
      if (hit) return city.getStop(hit);
    },
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", followPointer);
      observer.disconnect();
      resizeObserver.disconnect();
      city.dispose();
      renderer.dispose();
    },
  };
}
