import { useState, type ReactNode } from "react";
import { profile } from "@/data/profile";
import type { Stop } from "./route";

type Preview = (value: number) => void;

function Options({ labels, value, onSelect }: { labels: string[]; value: number; onSelect: Preview }) {
  return (
    <div className="city-options">
      {labels.map((label, i) => (
        <button key={label} aria-pressed={i === value} onClick={() => onSelect(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function StudentTeam({ preview }: { preview: Preview }) {
  const [stage, setStage] = useState(0);
  const [joining, setJoining] = useState(false);
  const steps = joining
    ? ["Offer a skill", "Pick a task", "Verify work"]
    : ["Post an idea", "Build a team", "Verify work"];
  return (
    <div className="city-activity">
      <Options
        labels={["I have an idea", "I want to join"]}
        value={Number(joining)}
        onSelect={(v) => {
          setJoining(!!v);
          setStage(0);
          preview(0);
        }}
      />
      <div aria-live="polite">
        <h3>
          {stage + 1} / 3 · {steps[stage]}
        </h3>
        <p>
          {stage === 2
            ? "Your teammates verify your contribution. Share that record with recruiters alongside the finished project."
            : joining
              ? [
                  "Find an idea you’d like to build and tell the team what you can contribute.",
                  "Take on your first task. SAEDI Labs tracks your GitHub contributions as you build.",
                ][stage]
              : [
                  "Describe what you want to build and the skills you need to get started.",
                  "Invite students who offered their skills. Choose a first task together and start building.",
                ][stage]}
        </p>
      </div>
      <button
        className="activity-next"
        onClick={() => {
          const next = (stage + 1) % 3;
          setStage(next);
          preview(next);
        }}
      >
        {steps[stage + 1] ? steps[stage + 1] + " →" : "Start again ↻"}
      </button>
    </div>
  );
}

function Squad({ preview }: { preview: Preview }) {
  const [squad, setSquad] = useState([true, false, false, false, false]);
  const players = squad.filter(Boolean).length;
  return (
    <div className="city-activity">
      <h3>Build a five-player squad</h3>
      <p aria-live="polite">
        {players === 5 ? "Full squad. Ready to play!" : players + " / 5 ready · Tap + to fill a spot"}
      </p>
      <div className="squad">
        {squad.map((filled, i) => (
          <button
            key={i}
            disabled={i === 0}
            aria-label={i === 0 ? "You" : filled ? "Remove teammate " + i : "Add teammate " + i}
            onClick={() => {
              const count = players + (filled ? -1 : 1);
              setSquad(squad.map((member, index) => (index === i ? !member : member)));
              preview(count);
            }}
            data-filled={filled}
          >
            {filled ? (
              <svg viewBox="0 0 20 20" width="24" fill="currentColor" aria-hidden>
                <path d="M6 1h8v9H6zM4 12h12v2h2v5H2v-5h2z" />
              </svg>
            ) : (
              "+"
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Storefront({ preview, url }: { preview: Preview; url: string }) {
  const [cut, setCut] = useState(0);
  const slug = ["round-neck", "polo", "oversized"][cut];
  return (
    <div className="city-activity">
      <Options
        labels={["Round neck", "Polo", "Oversized"]}
        value={cut}
        onSelect={(i) => {
          setCut(i);
          preview(i);
        }}
      />
      <div className="city-shirt">
        <svg viewBox="0 0 110 90" width="86" aria-hidden>
          <path
            fill={["#fff6d7", "#60dfff", "#ff8267"][cut]}
            stroke="#143452"
            strokeWidth="2"
            strokeLinejoin="round"
            d={
              cut === 2
                ? "M42 5Q55 18 68 5L94 12L108 43L89 49L86 43V86H24V43L21 49L2 43L16 12Z"
                : "M42 5Q55 23 68 5L87 13L99 34L83 41L79 32V83H31V32L27 41L11 34L23 13Z"
            }
          />
          {cut === 1 && (
            <path fill="#143452" d="M42 3L55 14L44 21L36 9ZM68 3L55 14L66 21L74 9ZM54 14H56V34H54Z" />
          )}
        </svg>
        <a href={url + "products?category=" + slug} target="_blank" rel="noreferrer">
          Browse {["round necks", "polos", "oversized tees"][cut]} ↗
        </a>
      </div>
    </div>
  );
}

const sample = [0, 1, 3, 1, 0, 0, 2, 2, 4, 3, 1, 1, 0, 1, 2, 0, 4, 4, 3, 0, 0, 3, 2, 4, 3, 1, 0, 1];
function Studio({ preview }: { preview: Preview }) {
  const [day, setDay] = useState(8);
  return (
    <>
      <details className="city-reading">
        <summary>How I work with clients</summary>
        <p>{profile.experience[2].points[0]}</p>
      </details>
      <div className="city-activity">
        <h3>Explore a calendar heatmap</h3>
        <div className="city-heatmap">
          {sample.map((amount, i) => (
            <button
              key={i}
              aria-pressed={i === day}
              aria-label={`Day ${i + 1}, ${amount} ${amount === 1 ? "event" : "events"}`}
              style={{ background: ["#aebdc9", "#8bddd5", "#3fbdaf", "#07897f", "#04534e"][amount] }}
              onClick={() => {
                setDay(i);
                preview(amount);
              }}
            />
          ))}
        </div>
        <p aria-live="polite">
          Sample data · Day {day + 1} · {sample[day]} {sample[day] === 1 ? "event" : "events"}
        </p>
      </div>
    </>
  );
}

function Career({ truviz, children }: { truviz: boolean; children: ReactNode }) {
  const [tab, setTab] = useState(0);
  const job = profile.experience[truviz ? 0 : 1];
  return (
    <>
      <div className="city-activity">
        <Options
          labels={truviz ? ["Design", "Performance", "Delivery"] : ["Storefronts", "Analytics"]}
          value={tab}
          onSelect={setTab}
        />
        <p aria-live="polite">
          {truviz
            ? [
                "Which settings should a report author control? I worked with clients to identify what varied between reports and exposed those choices in Power BI’s formatting pane.",
                job.points[1],
                job.points[2],
              ][tab]
            : [
                "I customized Shopify themes and built and maintained WordPress pages and forms for clients.",
                "What happens after a visitor submits a form? I connected Google Tag Manager, GA4 and Google Sheets so clients could follow those interactions.",
              ][tab]}
        </p>
      </div>
      {truviz && children}
    </>
  );
}

function About() {
  const [tab, setTab] = useState(0);
  return (
    <div className="city-activity">
      <Options labels={["Skills", "Education"]} value={tab} onSelect={setTab} />
      <div aria-live="polite">
        {tab
          ? profile.education.map((item) => (
              <p key={item.school}>
                <b>{item.degree}</b>
                <br />
                {item.school} · {item.dates}
              </p>
            ))
          : profile.skills.map((item) => (
              <p key={item.group}>
                <b>{item.group}</b>
                <br />
                {item.items.join(" · ")}
              </p>
            ))}
      </div>
    </div>
  );
}

export function StopDetails({
  stop,
  preview,
  children,
}: {
  stop: Stop;
  preview: Preview;
  children: ReactNode;
}) {
  switch (stop.id) {
    case "saedi":
      return <StudentTeam preview={preview} />;
    case "gglobby":
      return <Squad preview={preview} />;
    case "harungtan":
      return <Storefront preview={preview} url={stop.url!} />;
    case "zentrix":
      return <Studio preview={preview} />;
    case "about":
      return <About />;
    default:
      return <Career truviz={stop.id === "truviz"}>{children}</Career>;
  }
}
