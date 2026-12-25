import { useCallback, useEffect, useState, type RefObject } from "react";
import type { Engine } from "./engine";

// The Three.js build and the CSS entrance share the same start and duration.
export const buildMs = 3200;
const first = "Five years.";
const second = "One city.";
const letterMs = 59;
const pauseMs = 155;
const typeMs = (first.length + second.length) * letterMs + pauseMs + 100;
type Phase = "waiting" | "building" | "typing" | "reveal" | "done";

export function useOpening(
  engine: RefObject<Engine | null>,
  stage: RefObject<HTMLElement | null>,
  load: "loading" | "ready" | "poster",
  touring: boolean,
) {
  const [phase, setPhase] = useState<Phase>("waiting");
  const skip = useCallback(() => {
    engine.current?.finishBuild();
    setPhase("done");
  }, [engine]);

  useEffect(() => {
    if (touring) {
      skip();
      return;
    }
    if (phase === "done") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      skip();
      return;
    }
    function key(event: KeyboardEvent) {
      if (["Escape", "Tab", "Enter", " "].includes(event.key)) skip();
    }
    window.addEventListener("keydown", key);
    reduced.addEventListener("change", skip);
    return () => {
      window.removeEventListener("keydown", key);
      reduced.removeEventListener("change", skip);
    };
  }, [phase, touring, skip]);

  useEffect(() => {
    if (touring || phase === "done") return;
    if (phase === "waiting") {
      if (load === "loading") {
        // Keep navigation usable even if the WebGL chunk is slow to arrive.
        const timeout = window.setTimeout(skip, 4000);
        return () => window.clearTimeout(timeout);
      }
      // Measure after the name font settles. Both the canvas and the contact
      // shadow grow from the same point, even when the mobile layout stacks.
      let pending = true;
      const begin = () => {
        const root = stage.current;
        if (!pending || !root) return;
        pending = false;
        const seed = root.querySelector(".city-origin")?.getBoundingClientRect();
        const island = root.querySelector(".city-stage")?.getBoundingClientRect();
        const shadow = root.querySelector(".island-shadow")?.getBoundingClientRect();
        if (!seed || !island?.width || !shadow) {
          skip();
          return;
        }
        const x = seed.left + seed.width / 2,
          y = seed.top + seed.height / 2;
        root.style.setProperty("--from-x", x - island.left - island.width / 2 + "px");
        root.style.setProperty("--from-y", y - island.top - island.height / 2 + "px");
        root.style.setProperty("--from-scale", String(seed.width / (island.width * 0.78)));
        root.style.setProperty("--shadow-x", x - shadow.left - shadow.width / 2 + "px");
        root.style.setProperty("--shadow-y", y - shadow.top - shadow.height / 2 + "px");
        engine.current?.startBuild(buildMs);
        setPhase("building");
      };
      const timeout = window.setTimeout(begin, 350);
      document.fonts.ready.then(() => {
        window.clearTimeout(timeout);
        begin();
      });
      return () => {
        pending = false;
        window.clearTimeout(timeout);
      };
    }
    const [next, delay] =
      phase === "building"
        ? (["typing", buildMs] as const)
        : phase === "typing"
          ? (["reveal", typeMs] as const)
          : (["done", 700] as const);
    const timer = window.setTimeout(() => setPhase(next), delay);
    return () => window.clearTimeout(timer);
  }, [engine, stage, load, touring, phase, skip]);
  return { phase, skip };
}

export function Opening({ skip }: { skip: () => void }) {
  return <button type="button" className="opening" onClick={skip} aria-label="Skip introduction" />;
}

function Typewriter() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let frame: number;
    function type(now: number) {
      const elapsed = now - start;
      const next =
        elapsed < first.length * letterMs + pauseMs
          ? Math.min(first.length, Math.floor(elapsed / letterMs) + 1)
          : Math.floor((elapsed - pauseMs) / letterMs) + 1;
      setCount(next);
      if (next < first.length + second.length) frame = requestAnimationFrame(type);
    }
    frame = requestAnimationFrame(type);
    return () => cancelAnimationFrame(frame);
  }, []);
  const secondCount = Math.max(0, count - first.length);
  return (
    <span aria-hidden>
      {first.slice(0, count)}
      {!secondCount && <i className="type-caret" />}
      <span className="untyped">{first.slice(count)}</span>
      <br />
      <em>
        {second.slice(0, secondCount)}
        {secondCount > 0 && <i className="type-caret" />}
        <span className="untyped">{second.slice(secondCount)}</span>
      </em>
    </span>
  );
}
export function Headline({ typing }: { typing: boolean }) {
  return (
    <h1 aria-label={first + " " + second}>
      {typing ? (
        <Typewriter />
      ) : (
        <>
          {first}
          <br />
          <em>{second}</em>
        </>
      )}
    </h1>
  );
}
