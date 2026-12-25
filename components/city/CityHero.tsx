"use client";

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import Image from "next/image";
import localFont from "next/font/local";
import { profile } from "@/data/profile";
import type { Engine, View } from "./engine";
import { stops, stopIndex, type Direction, type Group } from "./route";
import { StopDetails } from "./StopDetails";
import { Opening, Headline, useOpening, buildMs } from "./Opening";
import { ContactDialog } from "./ContactDialog";
import "./city.css";
import "./opening.css";

const brand = localFont({
  src: "../../node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--city-brand",
  display: "swap",
});
const lettering = localFont({
  src: "../../node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff2",
  weight: "400",
  variable: "--city-script",
  display: "swap",
});

const headingFont = localFont({
  src: "../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2",
  weight: "200 800",
  variable: "--city-heading",
  display: "swap",
});
const copyFont = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-standard-normal.woff2",
  weight: "100 1000",
  variable: "--city-body",
  display: "swap",
});

const paths = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  exit: "M5 19 19 5M6 5h13v13",
  download: "M12 2v13m-5-5 5 5 5-5 M4 16v4h16v-4",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  github:
    "M9 22v-3c-5 1-4-3-6-3m12 6v-3.5c0-1-.2-1.7-.8-2.2 3.7-.4 6.5-1.9 6.5-7a5.8 5.8 0 0 0-1.6-4c.1-.6.5-2-.2-3.8-1.7 0-3.1 1-4 1.5-2-.5-4-.5-6 0-.9-.5-2.3-1.5-4-1.5a6 6 0 0 0-.2 3.8 5.8 5.8 0 0 0-1.6 4c0 5.1 2.8 6.6 6.5 7-.6.5-.8 1.2-.8 2.2",
  linkedin: "M3 9h4v12H3z M5 3a2 2 0 1 1 0 4 2 2 0 1 1 0-4M11 9h3v2c1-3 7-3 7 2v8h-4v-7q-1-3-3 0v7h-3z",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  moon: "M21 14A10 10 0 0 1 10 2a10 10 0 1 0 11 12Z",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4",
  pin: "M12 22Q3 13 4 9a8 8 0 0 1 16 0q1 4-8 13M12 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
  close: "M5 5l14 14M19 5 5 19",
  map: "m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17",
  clock: "M12 2a10 10 0 1 0 .01 0M12 6v6l4 2",
  pause: "M8 5v14m8-14v14",
  play: "M6 4l13 8-13 8z",
};
function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Logo() {
  return (
    <a href="#top" className="city-logo">
      {profile.name}
      <span className="city-origin" aria-hidden />
    </a>
  );
}
const directionKeys: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowRight: "right",
  ArrowLeft: "left",
  w: "up",
  a: "left",
  s: "down",
  d: "right",
};
const localTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Kolkata",
});
const fallbackPins = [
  [38, 42],
  [50, 22],
  [67, 40],
  [34, 51],
  [57, 60],
  [82, 47],
  [38, 33],
];
const lights = { auto: "clock", day: "sun", night: "moon" } as const;
type Light = keyof typeof lights;

type Filter = Exclude<Group, "about"> | "all";
export function CityHero({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const exitButton = useRef<HTMLButtonElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const contactDialog = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLElement>(null);
  const engine = useRef<Engine | null>(null);
  const [view, setView] = useState<View>("intro");
  const [active, setActive] = useState<number | null>(null);
  const [destination, setDestination] = useState<number | null>(null);
  const [load, setLoad] = useState<"loading" | "ready" | "poster">("loading");
  const [message, setMessage] = useState("");
  const [visited, setVisited] = useState<number[]>([]);
  const [light, setLight] = useState<Light>("auto");
  const [clock, setClock] = useState("");
  const [paused, setPaused] = useState(false);
  const hour = Number(clock.slice(0, 2));
  const night = light === "auto" ? Boolean(clock) && (hour < 6 || hour >= 18) : light === "night";
  const touring = view !== "intro";
  const { phase, skip } = useOpening(engine, stage, load, touring);
  const stop = active === null ? null : stops[active];

  function openMap(group: Filter) {
    setActive(null);
    setDestination(null);
    setFilter(group);
    setView("map");
  }
  useEffect(() => {
    const section = window.location.hash.slice(1);
    if (section === "work") openMap("project");
    if (section === "project" || section === "experience") openMap(section);
    if (section === "about") visit(stopIndex("about"));
  }, []);

  function arrive(index: number) {
    setDestination(null);
    setActive(index);
    setVisited((prev) => (prev.includes(index) ? prev : [...prev, index]));
  }
  function visit(index: number) {
    setView("drive");
    setActive(null);
    setDestination(index);
  }
  function leave() {
    setActive(null);
    setDestination(null);
    setView("intro");
    setFilter("all");
    if (["#project", "#work", "#experience", "#about"].includes(location.hash))
      history.replaceState(history.state, "", location.pathname + location.search);
    setMessage("");
  }
  function resume() {
    setActive(null);
    exitButton.current?.focus();
  }

  useEffect(() => {
    let live = true;
    const display = canvas.current!;
    const update = () => setClock(localTime.format(new Date()));
    update();
    const interval = setInterval(update, 15000);
    const fallback = () => {
      engine.current?.dispose();
      engine.current = null;
      if (live) setLoad("poster");
    };
    display.addEventListener("webglcontextlost", fallback);
    import("./engine")
      .then(({ createCity }) => {
        if (!live) return;
        engine.current = createCity(display, markers.current!, arrive, setMessage);
        setLoad("ready");
      })
      .catch(fallback);
    return () => {
      live = false;
      clearInterval(interval);
      display.removeEventListener("webglcontextlost", fallback);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setLight(night);
    engine.current?.pause(paused);
  }, [night, load, paused]);

  useEffect(() => {
    engine.current?.setView(view, active);
    if (destination !== null && view === "drive") {
      if (load === "poster") arrive(destination);
      else engine.current?.go(destination);
    }
    if (active !== null) {
      detail.current?.focus({ preventScroll: true });
    }
  }, [view, active, destination, load]);

  useEffect(() => {
    if (!touring) return;
    const root = stage.current!;
    const siblings = Array.from(root.parentElement!.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== root,
    );
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    siblings.forEach((el) => (el.inert = true));
    exitButton.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = original;
      siblings.forEach((el) => (el.inert = false));
      startButton.current?.focus({ preventScroll: true });
    };
  }, [touring]);

  useEffect(() => {
    if (!touring) return;
    const release = () => engine.current?.release();
    function down(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (active !== null) resume();
        else if (view === "map") setView("drive");
        else leave();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || active !== null || view !== "drive") return;
      const key = directionKeys[event.key] ?? directionKeys[event.key.toLowerCase()];
      if (key) {
        event.preventDefault();
        if (!event.repeat) {
          setDestination(null);
          engine.current?.press(key);
        }
      }
    }
    const up = (e: KeyboardEvent) => {
      if (directionKeys[e.key] || directionKeys[e.key.toLowerCase()]) release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
      release();
    };
  }, [view, active, touring]);

  const themeControl = (
    <div className="city-switch" role="group" aria-label="City lighting">
      {(Object.keys(lights) as Light[]).map((mode) => {
        const label = mode === "auto" ? "Automatic lighting, Jharkhand local time" : mode + " lighting";
        return (
          <button
            type="button"
            key={mode}
            onClick={() => setLight(mode)}
            title={label}
            aria-label={label}
            aria-pressed={light === mode}
          >
            <Icon name={lights[mode]} size={18} />
            {light === mode && (
              <span>
                {mode === "auto" ? (clock ? clock + " IST" : "Auto") : mode === "day" ? "Day" : "Night"}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <section
      ref={stage}
      className={`city ${headingFont.variable} ${copyFont.variable} ${brand.variable} ${lettering.variable}`}
      data-opening={phase}
      style={{ "--build-ms": buildMs + "ms" } as CSSProperties}
      data-paused={paused}
      data-night={night}
      data-view={view}
      data-load={load}
      aria-label={touring ? "City tour" : "Voxel city portfolio"}
      role={touring ? "dialog" : undefined}
      aria-modal={touring || undefined}
    >
      {!touring && (
        <>
          {phase !== "done" && <Opening skip={skip} />}
          <header className="city-header">
            <Logo />
            <nav aria-label="Main navigation">
              <button onClick={() => openMap("project")}>Project</button>
              <button onClick={() => openMap("experience")}>Experience</button>
              <button onClick={() => visit(stopIndex("about"))}>About</button>
              <button
                aria-haspopup="dialog"
                aria-controls="city-contact"
                onClick={() => contactDialog.current?.showModal()}
              >
                Contact
              </button>
            </nav>
            <a
              className="city-cv"
              download="Anuj_Kumar_Frontend_Developer.pdf"
              href={profile.links.resume}
            >
              Download CV{" "}
              <span aria-hidden>
                <Icon name="download" size={19} />
              </span>
            </a>
          </header>
          <ContactDialog dialogRef={contactDialog} />
          <div className="city-copy">
            <div className="city-location">
              <Icon name="pin" size={18} /> Jharkhand, India
            </div>
            <Headline typing={phase === "typing"} />
            <p>
              I’m Anuj, a frontend developer. Explore my projects and the decisions behind them, one
              building at a time.
            </p>
            <div className="city-actions">
              <button ref={startButton} className="city-primary" onClick={() => visit(0)}>
                Start the tour <Icon name="arrow" />
              </button>
            </div>
          </div>
          <div className="city-footer">
            <div className="city-socials">
              <a href={profile.links.github} aria-label="GitHub">
                <Icon name="github" size={23} />
              </a>
              <a href={profile.links.linkedin} aria-label="LinkedIn">
                <Icon name="linkedin" size={23} />
              </a>
              <a href={"mailto:" + profile.email} aria-label="Email Anuj">
                <Icon name="mail" size={23} />
              </a>
            </div>
            {themeControl}
            <div className="city-hint">
              <Icon name="mouse" /> Select a building
              {load === "ready" && (
                <button
                  aria-label={paused ? "Resume city motion" : "Pause city motion"}
                  onClick={() => setPaused(!paused)}
                >
                  <Icon name={paused ? "play" : "pause"} size={17} />
                </button>
              )}
            </div>
          </div>
        </>
      )}
      <div className="island-shadow" aria-hidden />
      <div className="city-stage">
        {load !== "ready" && <Image priority fill unoptimized alt="" src="/city.webp" />}
        <canvas
          ref={canvas}
          role="button"
          aria-label={touring ? "Choose a building" : "Enter the city and drive"}
          tabIndex={touring ? -1 : 0}
          onKeyDown={(e) => {
            if (!touring && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setView("drive");
            }
          }}
          onClick={(event) => {
            if (active !== null) {
              resume();
              return;
            }
            const index = engine.current?.pick(event.clientX, event.clientY);
            if (
              index !== undefined &&
              (view !== "map" || filter === "all" || stops[index].group === filter)
            )
              visit(index);
            else if (view === "intro") setView("drive");
          }}
        />
        <div ref={markers} className="city-markers" data-filter={filter}>
          {stops.map((item, i) => (
            <button
              key={item.pin}
              data-stop={item.id}
              data-group={item.group}
              hidden={view === "map" && filter !== "all" && item.group !== filter}
              aria-label={"Drive to " + item.pin}
              onClick={() => visit(i)}
              style={{ left: fallbackPins[i][0] + "%", top: fallbackPins[i][1] + "%" }}
            >
              <span>{item.pin}</span>
            </button>
          ))}
        </div>
      </div>
      {touring && (
        <>
          <div className="tour-toolbar">
            <button className="tour-control" ref={exitButton} onClick={leave}>
              <Icon name="close" /> Exit city
            </button>
            {themeControl}
            <button
              className="tour-control"
              onClick={() => {
                if (view === "map") setView("drive");
                else openMap("all");
              }}
            >
              <Icon name="map" />{" "}
              {view === "map" ? (load === "poster" ? "Stop list" : "Back to car") : "City map"}
            </button>
          </div>
          {stop && active !== null ? (
            <article ref={detail} className="tour-story" tabIndex={-1} aria-label={stop.pin}>
              <button className="tour-dismiss" onClick={resume} aria-label="Close stop">
                <Icon name="close" />
              </button>
              <div className="tour-content" key={stop.id}>
                <div className="tour-kicker">
                  Stop {active + 1} / {stops.length} · {stop.group === "about" ? "Profile" : stop.group}
                </div>
                <div className="story-title">
                  <h2>{stop.pin}</h2>
                  {stop.url && (
                    <a href={stop.url} aria-label={"Visit " + stop.pin} target="_blank" rel="noreferrer">
                      Visit site <Icon name="exit" size={15} />
                    </a>
                  )}
                </div>
                <strong>{stop.category}</strong>
                <p>{stop.summary}</p>
                <StopDetails stop={stop} preview={(value) => engine.current?.preview(value)}>
                  {children}
                </StopDetails>
              </div>
              <div className="story-actions">
                <button
                  className="city-primary"
                  onClick={() => (active === stops.length - 1 ? leave() : visit(active + 1))}
                >
                  {active === stops.length - 1 ? "Finish tour" : "Next stop"}{" "}
                  <Icon name="arrow" size={18} />
                </button>
                <button onClick={resume}>{load === "poster" ? "All stops" : "Keep driving"}</button>
              </div>
            </article>
          ) : (
            <>
              {view === "drive" && load === "ready" && (
                <div className="drive-pad" aria-label="Drive the car" role="group">
                  {(["up", "left", "down", "right"] as Direction[]).map((dir) => (
                    <button
                      key={dir}
                      className={"drive-" + dir}
                      aria-label={"Drive " + dir}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDestination(null);
                        engine.current?.press(dir);
                      }}
                      onLostPointerCapture={() => engine.current?.release()}
                      onClick={(e) => {
                        if (e.detail === 0) {
                          setDestination(null);
                          engine.current?.press(dir);
                          engine.current?.release();
                        }
                      }}
                    >
                      <Icon name="arrow" />
                    </button>
                  ))}
                </div>
              )}
              <div className="destinations">
                {view === "map" ? (
                  <div className="city-options map-filters" role="group" aria-label="Show destinations">
                    {(["all", "project", "experience"] as const).map((group) => (
                      <button
                        key={group}
                        aria-pressed={filter === group}
                        onClick={() => setFilter(group)}
                      >
                        {group === "all" ? "All stops" : group === "project" ? "Project" : "Experience"}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div role="status">
                    {load === "poster"
                      ? "Select a stop to explore the city"
                      : message || (
                          <>
                            <span className="hint-desktop">
                              Drive with WASD or arrow keys, or select a stop
                            </span>
                            <span className="hint-touch">
                              Use the arrows or tap a stop to drive there
                            </span>
                          </>
                        )}
                  </div>
                )}
                <div className="stop-list">
                  {stops.map((item, i) =>
                    view === "map" && filter !== "all" && item.group !== filter ? null : (
                      <button
                        key={item.pin}
                        onClick={() => visit(i)}
                        className={destination === i ? "en-route" : ""}
                      >
                        <span>{visited.includes(i) ? "✓" : i + 1}</span>
                        {item.pin}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
