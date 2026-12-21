import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createRoot } from "react-dom/client";
import IMG from "./images.js";

/* =====================================================================
   NetRescue: web version of the slide deck.
   Every <Slide> is one 16:9 slide, in the same order as the PowerPoint.
   One extra slide ("Try it") holds the interactive routing demo.
   ===================================================================== */

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const u = (n) => `calc(var(--u) * ${n})`;

/* ---------- decoration ---------- */
const Snow = ({ at }) =>
  at.map(([x, y, s], i) => (
    <i key={i} className="snow" aria-hidden="true" style={{ left: x + "%", top: y + "%", width: u(s), height: u(s) }} />
  ));

const Ico = ({ name, className = "ico", style }) => <img className={className} src={IMG[name]} alt="" style={style} />;

/* ---------- one standard content slide ---------- */
function Slide({ id, title, icon, snow = [], cls = "", children }) {
  return (
    <section className="slide" id={id} aria-labelledby={id + "-t"}>
      <div className="frame">
        <div className={"stage " + cls}>
          <Snow at={snow} />
          <div className="cloud">
            <header className="hd">
              <h2 id={id + "-t"}>{title}</h2>
              {icon && <Ico name={icon} />}
            </header>
            <div className="bd">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

const Fig = ({ src, alt, cap, className = "" }) => (
  <figure className={"fig " + className}>
    <div className="fig-img"><img src={src} alt={alt} loading="lazy" /></div>
    {cap && <figcaption>{cap}</figcaption>}
  </figure>
);

/* ---------- count-up "a → b" ---------- */
function Arrow({ a, b, au = "", bu = "", dec = 0 }) {
  const ref = useRef(null);
  const [v, setV] = useState(+a);
  useEffect(() => {
    if (reduced()) return setV(+b);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now(), A = +a, B = +b;
        const f = (t) => {
          const k = Math.min(1, (t - t0) / 1400), ease = 1 - Math.pow(1 - k, 3);
          setV(A + (B - A) * ease);
          if (k < 1) requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      },
      { threshold: 0.6 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref}>
      {a}{au} <i>→</i> {v.toFixed(dec)}{bu}
    </span>
  );
}

/* ---------- live Dijkstra demo (the 11-switch backbone) ---------- */
const P = { 1: [70, 60], 2: [60, 170], 3: [110, 300], 4: [200, 130], 5: [330, 150], 6: [300, 330], 7: [440, 150], 8: [500, 70], 9: [510, 290], 10: [560, 215], 11: [590, 110] };
const NAME = { 1: "Seattle", 2: "Sunnyvale", 3: "Los Angeles", 4: "Denver", 5: "Kansas City", 6: "Houston", 7: "Indianapolis", 8: "Chicago", 9: "Atlanta", 10: "Washington", 11: "New York" };
const EDGES = [[1, 2], [1, 4], [2, 4], [2, 3], [3, 6], [4, 5], [5, 7], [5, 6], [6, 9], [7, 8], [7, 9], [8, 11], [11, 10], [10, 9]];
const key = (a, b) => Math.min(a, b) + "-" + Math.max(a, b);
const dist = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
function dijkstra(src, dst, down, hops) {
  const D = {}, prev = {}, Q = new Set(Object.keys(P).map(Number));
  Q.forEach((n) => (D[n] = Infinity));
  D[src] = 0;
  while (Q.size) {
    let x = null;
    Q.forEach((n) => { if (x === null || D[n] < D[x]) x = n; });
    Q.delete(x);
    if (x === dst || D[x] === Infinity) break;
    EDGES.forEach(([a, b]) => {
      const v = a === x ? b : b === x ? a : 0;
      if (!v || key(x, v) === down) return;
      const c = D[x] + (hops ? 1 : dist(x, v));
      if (c < D[v]) { D[v] = c; prev[v] = x; }
    });
  }
  const path = [dst];
  while (path[0] !== src && prev[path[0]]) path.unshift(prev[path[0]]);
  return path;
}

function Demo() {
  const [down, setDown] = useState(null);
  const [router, setRouter] = useState("adaptive");
  const [lost, setLost] = useState(0);
  const adaptive = router === "adaptive";
  const path = useMemo(() => (adaptive ? dijkstra(1, 11, down) : dijkstra(1, 11, null, true)), [down, adaptive]);
  const cut = path.findIndex((n, i) => i && down && key(path[i - 1], n) === down);
  const broken = cut > 0;
  const live = broken ? path.slice(0, cut) : path;
  const onPath = new Set(path.slice(1).map((n, i) => key(path[i], n)));
  const d = "M" + live.map((n) => P[n].join(",")).join(" L");
  useEffect(() => {
    setLost(0);
    const target = !down ? 0 : adaptive ? 11 : 589, ms = adaptive ? 1000 : 5000, t0 = performance.now();
    if (!target) return;
    const t = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      setLost(Math.round(target * k));
      if (k >= 1) clearInterval(t);
    }, 50);
    return () => clearInterval(t);
  }, [down, adaptive]);
  const mx = (P[4][0] + P[5][0]) / 2, my = (P[4][1] + P[5][1]) / 2;
  return (
    <div className="demo">
      <div className="card demo-map">
        <svg viewBox="0 0 640 380" role="img" aria-label="Routing demo on the 11-switch backbone">
          {EDGES.map(([a, b]) => {
            const k = key(a, b), isDown = k === down;
            return (
              <line key={k} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]}
                className={"edge" + (onPath.has(k) && !isDown ? " act" : "") + (isDown ? " dn" : "")} />
            );
          })}
          {live.length > 1 && [0, 0.8, 1.6].map((o) => (
            <circle key={d + o} r="6" className="pkt">
              <animateMotion dur="2.4s" begin={o + "s"} repeatCount="indefinite" path={d} />
            </circle>
          ))}
          {broken && <g><circle cx={mx} cy={my} r="11" className="xmark" /><text x={mx} y={my + 5} className="xt">×</text></g>}
          {Object.keys(P).map((n) => (
            <g key={n}>
              <circle cx={P[n][0]} cy={P[n][1]} r="13" className="node" />
              <text x={P[n][0]} y={P[n][1] + 4} className="nid">{n}</text>
              <text x={P[n][0]} y={P[n][1] + (n == 3 || n == 6 ? 31 : -20)} className="nlab">{NAME[n]}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="demo-side">
        <div className="seg" role="group" aria-label="Router">
          {[["hopcount", "Hop count"], ["adaptive", "Adaptive"]].map(([k, n]) => (
            <button key={k} className={router === k ? "on" : ""} aria-pressed={router === k} onClick={() => setRouter(k)}>{n}</button>
          ))}
        </div>
        <div className={"readout" + (broken ? " bad" : "")} aria-live="polite">
          <b>{lost}</b>
          <span>{!down ? "pings lost" : broken ? "pings lost, still sending into the dead link" : "pings lost, then rerouted"}</span>
        </div>
        <p className="route">
          <b>{broken ? "Route unchanged" : down ? "Rerouted" : "Route"}</b>
          {path.map((n) => NAME[n]).join(" → ")}
        </p>
        <button className="btn" onClick={() => setDown(down ? null : "4-5")}>
          {down ? "Restore link s4–s5" : "Cut link s4–s5"}
        </button>
      </div>
    </div>
  );
}

/* ---------- closed control loop (slide 4) ---------- */
const STEPS = [
  ["Monitor", "Probes and port counters measure all 14 links."],
  ["Snapshot", "Latency, loss, utilization and status per link."],
  ["Route", "Dijkstra on link cost, with hysteresis, per flow."],
  ["Install", "Only the changed OpenFlow 1.3 rules are sent."],
  ["Observe", "A REST API feeds the dashboard and experiments."],
];
function Loop() {
  const [i, setI] = useState(0);
  const hold = useRef(false);
  useEffect(() => {
    if (reduced()) return;
    const t = setInterval(() => !hold.current && setI((x) => (x + 1) % 5), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="steps" role="list">
      {STEPS.map(([h, p], k) => (
        <button key={h} role="listitem" className={"card step" + (k === i ? " on" : "")}
          onClick={() => setI(k)} onMouseEnter={() => { hold.current = true; setI(k); }} onMouseLeave={() => (hold.current = false)}>
          <span className="dot">{k + 1}</span>
          <h3>{h}</h3>
          <p>{p}</p>
        </button>
      ))}
    </div>
  );
}

/* ---------- cost formula + calculator (slide 7) ---------- */
function Cost() {
  const [lat, setLat] = useState(30), [loss, setLoss] = useState(1), [util, setUtil] = useState(40);
  const L = lat / 100, Pn = loss >= 100 ? 0 : -Math.log(1 - loss / 100) / -Math.log(1 - 0.05), U = (util / 100) ** 2;
  const parts = [["Latency", 0.4 * L], ["Loss", 0.4 * Pn], ["Utilization", 0.2 * U]];
  const total = parts.reduce((s, p) => s + p[1], 0);
  const Row = ({ label, v, set, max, unit }) => (
    <label className="sl">
      <span>{label}</span>
      <input type="range" min={0} max={max} step="1" value={v} onChange={(e) => set(+e.target.value)} />
      <em>{v} {unit}</em>
    </label>
  );
  return (
    <div className="costcol">
      <pre className="card formula">
        cost = <i>0.4</i>·L + <i>0.4</i>·P + <i>0.2</i>·U{"\n\n"}L = latency_ms / 100{"\n"}P = −ln(1 − loss) / −ln(1 − 0.05){"\n"}U = utilization²{"\n"}down link: cost = ∞
      </pre>
      <div className="card tool">
        <div className="tool-in">
          <Row label="Latency" v={lat} set={setLat} max={200} unit="ms" />
          <Row label="Loss" v={loss} set={setLoss} max={20} unit="%" />
          <Row label="Utilization" v={util} set={setUtil} max={100} unit="%" />
        </div>
        <div className="tool-out">
          <div className="cost-total"><b>{total.toFixed(3)}</b><span>link cost</span></div>
          <div className="split" aria-hidden="true">
            {parts.map(([n, v], k) => <i key={n} className={"s" + k} style={{ width: (total ? (v / total) * 100 : 0) + "%" }} />)}
          </div>
          <div className="legend">
            {parts.map(([n, v], k) => <span key={n}><i className={"s" + k} />{n} {v.toFixed(3)}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- navigation chrome ---------- */
const Chevron = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
    <path d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const GROUPS = [
  ["Overview", 0], ["Problem", 2], ["Design", 3], ["Network", 4], ["Routing", 6],
  ["Dashboard", 8], ["Verification", 9], ["Experiments", 10], ["Results", 11], ["Conclusions", 14],
];
const groupOf = (i) => GROUPS.reduce((g, [, s], k) => (i >= s ? k : g), 0);

function Chrome({ titles, cur, go }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const f = () => setP(window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  return (
    <>
      <div className="bar" style={{ transform: `scaleX(${p})` }} />
      <header className="topnav">
        <nav aria-label="Sections">
          <button className="brand" onClick={() => go(0)}>NetRescue</button>
          {GROUPS.map(([name, s], k) => (
            <button key={name} className={k === groupOf(cur) ? "cur" : ""} aria-current={k === groupOf(cur) ? "true" : undefined} onClick={() => go(s)}>{name}</button>
          ))}
        </nav>
      </header>
      <nav className="dots" aria-label="Slides">
        {titles.map((t, i) => (
          <button key={i} className={i === cur ? "on" : ""} aria-label={`Slide ${i + 1}: ${t}`} aria-current={i === cur ? "true" : undefined} title={`${i + 1}. ${t}`} onClick={() => go(i)} />
        ))}
      </nav>
      <div className="ctl" role="group" aria-label="Slide controls">
        <button onClick={() => go(cur - 1)} disabled={cur === 0} aria-label="Previous slide"><Chevron dir={-1} /></button>
        <span aria-live="polite">{cur + 1} / {titles.length}</span>
        <button onClick={() => go(cur + 1)} disabled={cur === titles.length - 1} aria-label="Next slide"><Chevron dir={1} /></button>
      </div>
    </>
  );
}

/* ---------- the deck ---------- */
const TITLES = [
  "NetRescue",
  "Results at a glance",
  "Static routing cannot see a slow, lossy or congested link",
  "A closed control loop",
  "An 11-switch ISP backbone",
  "Every link measured on its own",
  "One additive cost per link",
  "Hysteresis prevents flapping",
  "Incremental updates and a live view",
  "The algorithm is verified",
  "100 controlled runs",
  "Reactive routing when a link fails",
  "Try it: cut the link",
  "Load-aware routing under congestion",
  "What we learned",
  "Thank you",
];

function App() {
  const [cur, setCur] = useState(0);
  const total = TITLES.length;

  const go = useCallback((i) => {
    const n = Math.max(0, Math.min(total - 1, i));
    document.getElementById("s" + (n + 1))?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }, []);

  useEffect(() => {
    const els = TITLES.map((_, i) => document.getElementById("s" + (i + 1)));
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        const n = els.indexOf(e.target);
        setCur(n);
        history.replaceState(null, "", n ? "#s" + (n + 1) : location.pathname + location.search);
      }),
      { threshold: 0.55 }
    );
    els.forEach((el) => el && io.observe(el));
    const io2 = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.classList.toggle("on", e.isIntersecting)),
      { rootMargin: "-30% 0px -30% 0px" }
    );
    els.forEach((el) => el && io2.observe(el));
    if (/^#s\d+$/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => { io.disconnect(); io2.disconnect(); };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const k = e.key;
      const btn = e.target.tagName === "BUTTON";
      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || (k === " " && !btn && !e.shiftKey)) { e.preventDefault(); go(cur + 1); }
      else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || (k === " " && !btn && e.shiftKey)) { e.preventDefault(); go(cur - 1); }
      else if (k === "Home") { e.preventDefault(); go(0); }
      else if (k === "End") { e.preventDefault(); go(total - 1); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [cur, go]);

  return (
    <>
      <Chrome titles={TITLES} cur={cur} go={go} />
      <main>
        {/* 1 · Title */}
        <section className="slide" id="s1" aria-label="NetRescue">
          <div className="frame">
            <div className="stage title">
              <Snow at={[[94.5, 6.5, 3.2], [77.5, 33, 3.2], [56.2, 48.4, 3.4], [75.2, 52.5, 2.6], [91.8, 79.5, 4], [56.8, 87, 3.2]]} />
              <div className="cloud c1">
                <h1>NetRescue</h1>
                <p className="sub">Performance-aware adaptive routing under dynamic network conditions</p>
              </div>
              <div className="cloud c2">
                <p className="course">Computer Networks, NUST SEECS</p>
                <p className="names">Simrah Ahmad, Zainab Fatima, Bilquees, Zainab Saghir, Aima Naqvi</p>
              </div>
              <Ico name="globe" className="tico" style={{ left: "57.5%", top: "9%", width: "20%" }} />
              <Ico name="bug" className="tico" style={{ left: "79%", top: "5%", width: "14%" }} />
              <Ico name="phone" className="tico" style={{ left: "81.5%", top: "35%", width: "16%" }} />
              <Ico name="people" className="tico" style={{ left: "58%", top: "46%", width: "17.5%" }} />
              <Ico name="envelope" className="tico" style={{ left: "75%", top: "69%", width: "16.5%" }} />
            </div>
          </div>
        </section>

        {/* 2 · Results at a glance */}
        <Slide id="s2" title="Results at a glance" icon="monitor" snow={[[1.4, 1.2, 2.6], [96.2, 94, 3]]}>
          <div className="glance">
            {[
              ["589 → 11", "pings lost on link failure"],
              ["336 → 248 ms", "mean latency under congestion"],
              ["0.48 → 0.91", "Jain fairness index"],
              ["0", "mismatches against NetworkX"],
            ].map(([n, l]) => (
              <div className="card big" key={l}><b>{n}</b><span>{l}</span></div>
            ))}
          </div>
        </Slide>

        {/* 3 · Problem */}
        <Slide id="s3" title="Static routing cannot see a link that is slow, lossy or congested" icon="people" snow={[[1.2, 94, 2.8], [96.4, 3, 2.6]]}>
          <div className="problem">
            <div className="card"><h3>Static weights (OSPF, IS-IS)</h3><p>An operator sets the weights once. Paths change only when a link fails outright.</p></div>
            <div className="card"><h3>Software-defined networking</h3><p>A controller sees the whole network, reads live measurements and installs a new path in one step.</p></div>
            <p className="banner">Can routing on live latency, loss and congestion outperform static shortest-path routing, and is our Dijkstra implementation correct?</p>
          </div>
        </Slide>

        {/* 4 · Control loop */}
        <Slide id="s4" title="A closed control loop, every 1.5 seconds" icon="antenna" snow={[[1.2, 2, 2.6], [96.5, 93, 3]]}>
          <div className="loopwrap">
            <Loop />
            <p className="foot">Mininet and Open vSwitch, Ryu controller, Flask dashboard.</p>
          </div>
        </Slide>

        {/* 5 · Network */}
        <Slide id="s5" title="An 11-switch, Abilene-style ISP backbone" icon="globe" snow={[[1.2, 93, 2.8], [96.4, 2.5, 2.6]]}>
          <div className="network">
            <Fig src={IMG.topo} alt="Abilene-style 11-switch topology" cap="Faults are injected on link s4–s5." />
            <div className="kv">
              <div><b>11</b><span>switches and 11 hosts</span></div>
              <div><b>14</b><span>core links, 10 or 20 Mbit/s, 2 to 12 ms</span></div>
              <div><b>3</b><span>simultaneous TCP flows. F1 and F3 share s4–s5. F2 never touches it and is the control.</span></div>
            </div>
          </div>
        </Slide>

        {/* 6 · Probing */}
        <Slide id="s6" title="Every link measured on its own, even unused ones" icon="search" snow={[[1.3, 3, 2.6], [96.3, 94, 3]]}>
          <div className="probing">
            <div className="trio">
              <div className="card big"><b>1.5 s</b><span>between readings</span></div>
              <div className="card big"><b>14</b><span>links probed individually</span></div>
              <div className="card big"><b>0.10%</b><span>probe load on the slowest link</span></div>
            </div>
            <ul className="bul">
              <li>Each probe carries its own DSCP mark and is pinned to one link, so alternative paths are known before they are needed.</li>
              <li>A link is down after 3 missed readings, and congested at 80% utilization or 2% loss.</li>
            </ul>
          </div>
        </Slide>

        {/* 7 · Cost */}
        <Slide id="s7" title="One additive cost per link" icon="globelaptop" snow={[[1.3, 93, 2.8], [96.3, 2.4, 2.6]]}>
          <div className="costrow">
            <Cost />
            <ul className="bul">
              <li><b>Additive,</b> so Dijkstra stays correct.</li>
              <li>Loss as −ln(1 − p): the path term equals the exact path loss.</li>
              <li>Squared utilization is cheap at low load and costly near saturation.</li>
              <li>The loss constant was chosen by a sensitivity sweep.</li>
            </ul>
          </div>
        </Slide>

        {/* 8 · Hysteresis */}
        <Slide id="s8" title="Hysteresis prevents flapping; failures bypass it" icon="phone" snow={[[1.2, 3, 2.6], [96.4, 94, 3]]}>
          <div className="split2">
            <ul className="bul">
              <li>A flow moves only when a path is at least <b>20%</b> cheaper for <b>3</b> readings in a row.</li>
              <li>A path with a failed link is replaced at once.</li>
              <li>Soft faults are handled in about 3 to 4.5 s.</li>
            </ul>
            <table>
              <thead><tr><th>Router</th><th>Reacts to</th></tr></thead>
              <tbody>
                <tr><td>hopcount</td><td>nothing</td></tr>
                <tr><td>ospf_static</td><td>link failure only</td></tr>
                <tr><td>latency_only</td><td>latency, failures</td></tr>
                <tr className="hl"><td>adaptive</td><td>latency, loss, utilization, failures</td></tr>
              </tbody>
            </table>
          </div>
        </Slide>

        {/* 9 · Incremental updates */}
        <Slide id="s9" title="Incremental updates and a live view" icon="monitor" snow={[[1.3, 93, 2.8], [96.4, 2.6, 2.6]]}>
          <div className="split2 pic-r">
            <ul className="bul">
              <li>Decision logic is separate from Ryu, so it is unit-tested without Mininet.</li>
              <li>Only changed rules are sent, downstream first; other flows are untouched.</li>
              <li>The router can be switched at run time.</li>
              <li>A replay mode keeps the demo independent of the VM.</li>
            </ul>
            <Fig src={IMG.dash} alt="NetRescue live dashboard" cap="Live dashboard (simulated data)." className="tall" />
          </div>
        </Slide>

        {/* 10 · Verified */}
        <Slide id="s10" title="The algorithm is verified, not only tested" icon="bug" snow={[[1.2, 3, 2.6], [96.4, 94, 3]]}>
          <div className="split2 pic-r">
            <div className="kv">
              <div><b>0</b><span>mismatches against NetworkX in 106,214 source and target pairs</span></div>
              <div><b>10 of 10</b><span>deliberately broken versions caught by the tests</span></div>
              <div><b>350+</b><span>automated tests, run in CI on every pull request</span></div>
            </div>
            <Fig src={IMG.dij} alt="Dijkstra runtime from 10 to 1,000 nodes" cap="Run time grows as O(E log V)." />
          </div>
        </Slide>

        {/* 11 · Experiments */}
        <Slide id="s11" title="100 controlled runs: 4 routers × 5 faults × 5 repeats" icon="folder" snow={[[1.3, 93, 2.8], [96.4, 2.6, 2.6]]}>
          <div className="exper">
            <div className="trio">
              <div className="card"><h3>Faults on s4–s5</h3><p>Delay +100 ms, 5% loss, 2 Mbit/s limit, link failure, double failure.</p></div>
              <div className="card"><h3>Each run, 90 s</h3><p>Warm-up 0 to 15 s, fault 15 to 75 s, recovery 75 to 90 s.</p></div>
              <div className="card"><h3>Metrics</h3><p>Packets lost, latency, throughput, Jain fairness, route changes, ping recovery.</p></div>
            </div>
            <div className="timeline" aria-label="Run timeline: warm-up, fault, recovery">
              <i style={{ flex: 15 }}>Warm-up</i>
              <i className="f" style={{ flex: 60 }}>Fault</i>
              <i style={{ flex: 15 }}>Recovery</i>
            </div>
            <p className="foot">Randomised order, 95% confidence intervals, Welch and Mann-Whitney tests with Holm correction.</p>
          </div>
        </Slide>

        {/* 12 · Failure results */}
        <Slide id="s12" title="Reactive routing is decisive when a link fails" icon="spy" snow={[[1.2, 3, 2.6], [96.4, 94, 3]]}>
          <div className="split2 pic-r results">
            <div className="shifts">
              <div className="shift"><b><Arrow a={589} b={11} /></b><span>pings lost, hop count vs adaptive</span></div>
              <div className="shift"><b><Arrow a={60} b={1} au=" s" bu=" s" /></b><span>ping recovery, hop count vs adaptive</span></div>
              <p className="note">Against OSPF-style static routing (19 pings, about 2 s) the gap is not significant at n = 5.</p>
            </div>
            <Fig src={IMG.lost} alt="Pings lost in the fault window" />
          </div>
        </Slide>

        {/* 13 · Extra: interactive demo */}
        <Slide id="s13" title="Try it: cut link s4–s5" icon="globe" snow={[[1.3, 93, 2.8], [96.4, 2.6, 2.6]]}>
          <Demo />
        </Slide>

        {/* 14 · Congestion results */}
        <Slide id="s14" title="Load-aware routing cuts latency and shares capacity fairly" icon="play" snow={[[1.2, 3, 2.6], [96.4, 94, 3]]}>
          <div className="split2 pic-r results">
            <div className="shifts">
              <div className="shift"><b><Arrow a={336} b={248} bu=" ms" /></b><span>mean latency, static vs adaptive</span></div>
              <div className="shift"><b><Arrow a={0.48} b={0.91} dec={2} /></b><span>Jain fairness index</span></div>
              <p className="note">Cost: aggregate throughput falls from 11.6 to 7.0 Mbit/s.</p>
            </div>
            <Fig src={IMG.fair} alt="Jain fairness across three flows" />
          </div>
        </Slide>

        {/* 15 · Conclusions */}
        <Slide id="s15" title="What we learned" icon="cloud" snow={[[1.3, 93, 2.8], [96.4, 94, 3]]}>
          <div className="trio tall3">
            <div className="card"><h3>What worked</h3>
              <ul className="bul sm"><li>Reactive routing recovers from a failure in about 1 s, against about 60 s for hop count.</li><li>Load-aware routing cuts latency and raises fairness under congestion.</li></ul></div>
            <div className="card"><h3>What did not</h3>
              <ul className="bul sm"><li>Adaptive never significantly beat the simpler latency-only router.</li><li>No significant gain over OSPF-style routing on hard failures at n = 5.</li></ul></div>
            <div className="card"><h3>Next steps</h3>
              <ul className="bul sm"><li>Adaptive hysteresis and multipath splitting.</li><li>One-way measurements and more topologies.</li></ul></div>
          </div>
        </Slide>

        {/* 16 · Thank you */}
        <section className="slide" id="s16" aria-label="Thank you">
          <div className="frame">
            <div className="stage title end">
              <Snow at={[[94.5, 6.5, 3.2], [60, 40, 3], [90.5, 54, 3.4], [56.8, 87, 3.2], [95, 80, 3]]} />
              <div className="cloud c3">
                <h2 className="thanks">Thank you!</h2>
                <p className="q">Questions?</p>
                <p className="course">Computer Networks, NUST SEECS</p>
                <p className="names">Simrah Ahmad<br />Zainab Fatima<br />Bilquees<br />Zainab Saghir<br />Aima Naqvi</p>
              </div>
              <Ico name="globe" className="tico" style={{ left: "62%", top: "6%", width: "19%" }} />
              <Ico name="antenna" className="tico" style={{ left: "80%", top: "22%", width: "15%" }} />
              <Ico name="people" className="tico" style={{ left: "59%", top: "47%", width: "16%" }} />
              <Ico name="envelope" className="tico" style={{ left: "77%", top: "66%", width: "16.5%" }} />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
