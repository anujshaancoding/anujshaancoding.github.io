import { profile } from "@/data/profile";

export const avenue = 0.64;
export const quay = -3.68;
export const rear = 4.68;
export const edge = 5.17;
export const bridges = [-edge, 0.17, edge];
export const streets = [quay, avenue, rear];
export const start = { x: bridges[1], y: quay };
export type Point = { x: number; y: number };
export type Direction = "up" | "down" | "left" | "right";
export type Group = "project" | "experience" | "about";
export type Stop = {
  id: "pinchforth" | "truviz" | "zentrix" | "saedi" | "gglobby" | "harungtan" | "about";
  group: Group;
  pin: string;
  category: string;
  position: Point;
  anchor: [number, number, number];
  summary: string;
  url?: string;
};

const [truviz, pinchforth, studio] = profile.experience;
export const stops: Stop[] = [
  {
    id: "pinchforth",
    group: "experience",
    pin: pinchforth.company,
    category: pinchforth.role + " · " + pinchforth.period,
    position: { x: -2.78, y: avenue },
    anchor: [-2.76, 1.28, 1.68],
    summary: "I built responsive client sites and interactive dashboards with React, Sass and D3.js.",
  },
  {
    id: "truviz",
    group: "experience",
    pin: "Truviz",
    category: truviz.role + " · " + truviz.period,
    position: { x: -1.28, y: avenue },
    anchor: [-1.27, 2.21, 5.05],
    summary:
      "I built configurable React and TypeScript visuals for enterprise Power BI reports. Several earned Editor’s Choice recognition.",
  },
  {
    id: "zentrix",
    group: "experience",
    pin: studio.company,
    category: studio.role + " · " + studio.period,
    position: { x: 1.55, y: avenue },
    anchor: [1.53, 2.54, 2.73],
    summary: studio.summary,
    url: "https://zentrixstudio.in/",
  },
  {
    id: "saedi",
    group: "project",
    pin: "SAEDI",
    category: "Founder / builder",
    position: { x: -1.65, y: quay },
    anchor: [-1.64, -1.13, 1.68],
    summary:
      "SAEDI helps Indian college students build projects together and prove their contributions to recruiters.",
    url: "https://saedi.in/",
  },
  {
    id: "gglobby",
    group: "project",
    pin: "ggLobby",
    category: "Founder / full-stack engineer",
    position: { x: 2.12, y: quay },
    anchor: [2.1, -1.04, 1.76],
    summary:
      "I built a Valorant community for finding teammates, forming squads, messaging and sharing clips and game updates.",
    url: "https://gglobby.in/",
  },
  {
    id: "harungtan",
    group: "project",
    pin: "Harungtan",
    category: "Client delivery · E-commerce",
    position: { x: 3.36, y: avenue },
    anchor: [3.75, 2.65, 2.35],
    summary:
      "I built a responsive storefront for an Indian apparel brand. Shoppers can search or browse cotton T-shirts by cut.",
    url: "https://harungtan-v2.vercel.app/",
  },
  {
    id: "about",
    group: "about",
    pin: "About",
    category: profile.title + " · " + profile.location,
    position: { x: -3.85, y: avenue },
    anchor: [-3.95, 3.12, 3.28],
    summary:
      "I’m Anuj Kumar. I’ve spent five years building web interfaces, from client dashboards to interactive reporting tools.",
  },
];

export function stopIndex(id: Stop["id"]) {
  return stops.findIndex((s) => s.id === id);
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// The driver and passing traffic have separate lanes, including on the back road.
export function driverLane(x: number, y: number) {
  const offset = 0.231;
  return {
    x: x - (offset * x) / edge,
    y: y + (y > avenue ? offset - (2 * offset * (y - avenue)) / (rear - avenue) : offset),
  };
}

export function routeTo(from: Point, to: Point): Point[] {
  if (from.y === to.y) return [to];
  if (!streets.includes(from.y)) return [{ x: from.x, y: to.y }, to];
  const cost = (x: number) => Math.abs(x - from.x) + Math.abs(x - to.x);
  const bridge = bridges.reduce((best, x) => (cost(x) < cost(best) ? x : best));
  return [{ x: bridge, y: from.y }, { x: bridge, y: to.y }, to];
}

export function driveStep(from: Point, direction: Direction) {
  const vertical = direction === "up" || direction === "down";
  const sign = direction === "left" || direction === "down" ? -1 : 1;
  const nearest = (values: number[], value: number) =>
    values.reduce((best, v) => (Math.abs(v - value) < Math.abs(best - value) ? v : best));
  const y = nearest(streets, from.y);
  const nodes = vertical
    ? streets
    : [...bridges, ...stops.filter((s) => s.position.y === y).map((s) => s.position.x)];
  const current = vertical ? from.y : from.x;
  const next = nodes.filter((v) => (v - current) * sign > 0.03).sort((a, b) => sign * (a - b))[0];
  if (next === undefined) return [];
  return routeTo(from, vertical ? { x: nearest(bridges, from.x), y: next } : { x: next, y });
}
