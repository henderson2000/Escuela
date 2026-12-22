// Simulador de calibre con nonio de 1/10, 1/20 y 1/50 (Educación Tecnológica, 1er año).
import { useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Field, Readout, Segmented, Slider, Toggle } from "../../components/ui";
import "./t1.css";

type Nonio = 10 | 20 | 50;
const fmt = (n: number, d: number) => n.toFixed(d).replace(".", ",");
const decimals = (n: Nonio) => (n === 10 ? 1 : 2);

/** el valor se redondea a la apreciación para que siempre haya una raya que coincida */
const snap = (v: number, n: Nonio) => Math.round(v * n) / n;

/** longitud del nonio: 1/10 y 1/20 con constante de extensión k = 2 (19 y 39 mm); 1/50 con k = 1 (49 mm) */
export const extension = (n: Nonio) => (n === 50 ? 1 : 2);

/**
 * Calibre completo, dibujado como el instrumento real: regla con mordazas fijas, corredera con nonio,
 * tornillo de freno, ruedita, mordazas móviles y varilla de profundidad. Escala: 10 px por mm.
 * Si recibe onChange, la corredera se puede arrastrar y mover con las flechas del teclado.
 */
export function CalibreSvg({
  value,
  n,
  help,
  onChange,
  lupa = false,
}: {
  value: number;
  n: Nonio;
  help: boolean;
  onChange?: (v: number) => void;
  lupa?: boolean;
}) {
  const gid = `cal-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [lens, setLens] = useState<[number, number] | null>(null);
  const k = 10;
  const K = extension(n);
  const step = K - 1 / n; // separación de las rayas del nonio, en mm
  const whole = Math.floor(value + 1e-9);
  const idx = Math.round((value - whole) * n); // raya del nonio que coincide
  const hitMm = whole + idx * K; // raya de la regla que coincide con ella
  const X0 = 230; // cero de la regla
  const X = (mm: number) => X0 + mm * k;
  const FJ = X0 - 90; // cara de medición de la mordaza fija
  const MJ = FJ + value * k; // cara de la mordaza móvil
  const VZ = X0 + value * k; // cero del nonio
  const UL = FJ - 70; // cara de las mordazas de interiores
  const UR = UL + value * k;
  const span = n * step * k;
  const SL = MJ + 12;
  const bodyW = Math.max(560, span + 150);
  const BE = X(150) + 30; // fin de la regla
  const d = decimals(n);
  const drag = useRef<{ x: number; v: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const toSvgX = (clientX: number) => {
    const m = svgRef.current?.getScreenCTM();
    return m ? (clientX - m.e) / m.a : clientX;
  };
  const toSvgY = (clientY: number) => {
    const m = svgRef.current?.getScreenCTM();
    return m ? (clientY - m.f) / m.d : clientY;
  };
  // la lupa sigue al puntero; si el puntero no está sobre el calibre, se queda sobre la raya que coincide
  const LR = 160;
  const ZOOM = 3;
  const [lx, ly] = lens ?? [VZ + idx * step * k, 352];
  const set = (v: number) =>
    onChange?.(Math.min(140, Math.max(0, Math.round(v * n) / n)));
  const interactive = !!onChange;
  const art = (
    <>
      {/* varilla de profundidad (sale por el extremo de la regla) */}
      <rect
        x={BE - 40}
        y={290}
        width={value * k + 40}
        height={22}
        className="metal"
      />
      {/* regla fija */}
      <rect x={0} y={225} width={BE} height={153} className="beam" />
      <rect x={4} y={240} width={BE - 8} height={122} className="scale" />
      {/* brillo del canto y ranura de la varilla */}
      <line x1={3} x2={BE - 3} y1={229} y2={229} className="glint" />
      <line x1={3} x2={BE - 3} y1={371} y2={371} className="groove" />
      <text x={X0 - 110} y={300} className="brand" textAnchor="middle">
        cm
      </text>
      <text x={X0 - 110} y={326} className="brand" textAnchor="middle">
        nonio 1/{n}
      </text>
      {Array.from({ length: 151 }, (_, mm) => {
        const h = mm % 10 === 0 ? 80 : mm % 5 === 0 ? 62 : 38;
        const cls =
          help && mm === hitMm ? "hit" : help && mm === whole ? "whole" : "";
        return (
          <g key={mm}>
            <line
              x1={X(mm)}
              x2={X(mm)}
              y1={362}
              y2={362 - h}
              className={`tick ${cls}`}
            />
            {mm % 10 === 0 && (
              <text x={X(mm) + 2} y={290} className="num">
                {mm / 10}
              </text>
            )}
          </g>
        );
      })}
      {/* mordazas fijas */}
      <path
        d={`M${UL},225 V12 C${UL + 45},30 ${UL + 65},70 ${UL + 65},130 V225 Z`}
        className="jaw"
      />
      <path
        d={`M0,378 H${FJ - 10} V452 H${FJ} V796 H${FJ - 8} Q${FJ - 52},796 ${FJ - 64},760 L0,400 Z`}
        className="jaw light"
      />
      <rect x={FJ - 52} y={695} width={52} height={98} className="insert" />
      <line x1={FJ - 2} x2={FJ - 2} y1={455} y2={793} className="glint" />
      {/* corredera */}
      <g
        className={interactive ? "grab" : ""}
        onPointerDown={
          interactive
            ? (e) => {
                (
                  e.currentTarget.ownerSVGElement as SVGSVGElement
                ).setPointerCapture?.(e.pointerId);
                drag.current = { x: toSvgX(e.clientX), v: value };
              }
            : undefined
        }
      >
        <path
          d={`M${UR},225 V12 C${UR - 45},30 ${UR - 65},70 ${UR - 65},130 V225 Z`}
          className="jaw"
        />
        <rect
          x={UR - 65}
          y={170}
          width={SL - UR + 65}
          height={55}
          className="jaw"
        />
        {/* sombra que la corredera deja sobre la regla */}
        <rect x={SL - 8} y={250} width={bodyW + 20} height={16} className="cast" />
        <rect x={SL + bodyW} y={226} width={14} height={150} className="cast" />
        <circle cx={SL + bodyW - 75} cy={440} r={62} className="wheel knurled" />
        <circle cx={SL + bodyW - 75} cy={440} r={50} className="wheel in" />
        <circle cx={SL + bodyW - 75} cy={440} r={13} className="wheel hub" />
        <rect x={SL} y={170} width={bodyW} height={80} className="body" />
        <rect x={SL} y={170} width={bodyW} height={9} className="rim" />
        <line x1={SL + 3} x2={SL + bodyW - 3} y1={183} y2={183} className="glint" />
        <rect
          x={SL + bodyW / 2 - 12}
          y={150}
          width={24}
          height={20}
          className="metal"
        />
        <rect
          x={SL + bodyW / 2 - 32}
          y={124}
          width={64}
          height={30}
          rx={8}
          className="metal knob"
        />
        <path
          d={`M${MJ + 12},425 H${MJ + 142} L${MJ + 64},760 Q${MJ + 52},796 ${MJ + 8},796 H${MJ} V452 H${MJ + 12} Z`}
          className="jaw light"
        />
        <rect x={MJ} y={695} width={52} height={98} className="insert" />
        <rect x={MJ + 12} y={416} width={130} height={36} className="shade" />
        <rect
          x={SL - 6}
          y={350}
          width={bodyW + 6}
          height={68}
          className="body"
        />
        <rect x={SL - 6} y={416} width={bodyW + 6} height={9} className="rim" />
        {/* canto biselado donde está grabado el nonio */}
        <line x1={SL - 4} x2={SL + bodyW - 2} y1={352} y2={352} className="glint" />
        {Array.from({ length: n + 1 }, (_, i) => {
          const x = VZ + i * step * k;
          const long = n === 10 || i % 5 === 0 || (n === 20 && i % 2 === 0);
          const lab =
            n === 10
              ? i
              : n === 20
                ? i % 2 === 0
                  ? i / 2
                  : null
                : i % 5 === 0
                  ? i / 5
                  : null;
          return (
            <g key={i}>
              <line
                x1={x}
                x2={x}
                y1={352}
                y2={352 + (long ? 30 : 18)}
                className={`tick nonio ${help && i === idx ? "hit" : ""} ${i === 0 ? "zero" : ""}`}
              />
              {lab !== null && (
                <text x={x + 2} y={410} className="num small">
                  {lab}
                </text>
              )}
            </g>
          );
        })}
        {interactive && (
          <text
            x={SL + bodyW / 2}
            y={222}
            className="drag-t"
            textAnchor="middle"
          >
            arrastrá la corredera o usá las flechas ← →
          </text>
        )}
      </g>
      {/* cota de la medida */}
      {help && (
        <g className="dim">
          <line x1={FJ} x2={FJ} y1={805} y2={885} />
          <line x1={MJ} x2={MJ} y1={805} y2={885} />
          {value > 3 ? (
            <>
              <line x1={FJ} x2={MJ} y1={852} y2={852} />
              <path
                d={`M${FJ},852 l40,-11 v22 Z M${MJ},852 l-40,-11 v22 Z`}
                className="ah"
              />
            </>
          ) : (
            <path
              d={`M${FJ},852 l-40,-11 v22 Z M${MJ},852 l40,-11 v22 Z`}
              className="ah"
            />
          )}
          <text x={MJ + 120} y={830} className="big">
            {fmt(value, d)}
          </text>
        </g>
      )}
    </>
  );
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1840 900"
      className={`t1-cal ${interactive ? "live" : ""}`}
      style={
        Object.fromEntries(
          ["beam", "satin", "body", "jaw", "dark", "wheel", "knurl"].map((x) => [`--cal-${x}`, `url(#${gid}-${x})`]),
        ) as CSSProperties
      }
      role={interactive ? "slider" : "img"}
      aria-label={`Calibre marcando ${fmt(value, d)} mm`}
      aria-valuenow={interactive ? value : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              const st = e.shiftKey ? 1 : 1 / n;
              if (e.key === "ArrowRight" || e.key === "ArrowUp")
                (e.preventDefault(), set(value + st));
              if (e.key === "ArrowLeft" || e.key === "ArrowDown")
                (e.preventDefault(), set(value - st));
            }
          : undefined
      }
      onPointerMove={(e) => {
        if (interactive && drag.current)
          set(drag.current.v + (toSvgX(e.clientX) - drag.current.x) / k);
        if (lupa) setLens([toSvgX(e.clientX), toSvgY(e.clientY)]);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => {
        drag.current = null;
        setLens(null);
      }}
    >
      <defs>
        <clipPath id={`${gid}-clip`} clipPathUnits="userSpaceOnUse">
          <circle cx={lx} cy={ly} r={LR} />
        </clipPath>
        {/* acabados: van una sola vez aunque la lupa repita el dibujo */}
        <linearGradient id={`${gid}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f7f9" />
          <stop offset="0.07" stopColor="#aab0b8" />
          <stop offset="0.5" stopColor="#c9ced4" />
          <stop offset="0.93" stopColor="#9aa1aa" />
          <stop offset="1" stopColor="#6d747d" />
        </linearGradient>
        <linearGradient id={`${gid}-satin`} x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0" stopColor="#e4e7eb" />
          <stop offset="0.22" stopColor="#f5f6f8" />
          <stop offset="0.45" stopColor="#dde1e6" />
          <stop offset="0.7" stopColor="#f3f5f7" />
          <stop offset="1" stopColor="#dadee3" />
        </linearGradient>
        <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfcfd" />
          <stop offset="0.25" stopColor="#dfe3e8" />
          <stop offset="1" stopColor="#c3c9d0" />
        </linearGradient>
        <linearGradient id={`${gid}-jaw`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8d949d" />
          <stop offset="0.35" stopColor="#c6cbd2" />
          <stop offset="0.7" stopColor="#dfe3e7" />
          <stop offset="1" stopColor="#a5acb5" />
        </linearGradient>
        <linearGradient id={`${gid}-dark`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#565d66" />
          <stop offset="0.5" stopColor="#8b929b" />
          <stop offset="1" stopColor="#5d646d" />
        </linearGradient>
        <radialGradient id={`${gid}-wheel`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f4f6f8" />
          <stop offset="0.5" stopColor="#b4bac2" />
          <stop offset="1" stopColor="#6c737c" />
        </radialGradient>
        <pattern id={`${gid}-knurl`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="#aab0b8" />
          <path d="M0 0H7M0 0V7" stroke="#565d66" strokeWidth="2.4" />
          <path d="M2.6 2.6H6M2.6 2.6V6" stroke="#eef1f4" strokeWidth="1" />
        </pattern>
      </defs>
      {art}
      {lupa && (
        <g className="lens" pointerEvents="none">
          <line
            x1={lx + LR * 0.72}
            y1={ly + LR * 0.72}
            x2={lx + LR * 1.25}
            y2={ly + LR * 1.25}
            className="handle"
          />
          <circle cx={lx} cy={ly} r={LR} className="glass" />
          <g clipPath={`url(#${gid}-clip)`}>
            <rect
              x={lx - LR}
              y={ly - LR}
              width={LR * 2}
              height={LR * 2}
              fill="#f7f8fa"
            />
            <g
              transform={`translate(${lx} ${ly}) scale(${ZOOM}) translate(${-lx} ${-ly})`}
            >
              {art}
            </g>
          </g>
          <circle cx={lx} cy={ly} r={LR} className="rim" />
        </g>
      )}
    </svg>
  );
}

function newTarget(n: Nonio) {
  return snap(2 + Math.random() * 120, n);
}

export function CalibrePage() {
  const [n, setN] = useState<Nonio>(10);
  const [mode, setMode] = useState<"libre" | "practica">("libre");
  const [v, setV] = useState(23.7);
  const [help, setHelp] = useState(true);
  const [lupa, setLupa] = useState(false);
  const [target, setTarget] = useState(() => newTarget(10));
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });

  const value = mode === "libre" ? snap(v, n) : target;
  const whole = Math.floor(value + 1e-9);
  const idx = Math.round((value - whole) * n);
  const d = decimals(n);

  const changeN = (x: Nonio) => {
    setN(x);
    setTarget(newTarget(x));
    setAnswer("");
    setChecked(null);
  };
  const check = () => {
    const a = Number(answer.replace(",", "."));
    const ok = Math.abs(a - target) < 1e-6;
    setChecked(ok);
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }));
  };
  const next = () => {
    setTarget(newTarget(n));
    setAnswer("");
    setChecked(null);
  };
  const apreciacion = useMemo(() => fmt(1 / n, d), [n, d]);

  return (
    <div className="page">
      <h1>
        El <span className="accent">calibre</span>
      </h1>
      <p className="lead">
        Mové la corredera y aprendé a leer el nonio. Después, practicá leyendo
        medidas al azar.
      </p>
      <div className="row">
        <Segmented<Nonio>
          value={n}
          onChange={changeN}
          options={[
            { value: 10, label: "Nonio 1/10" },
            { value: 20, label: "Nonio 1/20" },
            { value: 50, label: "Nonio 1/50" },
          ]}
        />
        <Segmented<"libre" | "practica">
          value={mode}
          onChange={(m) => {
            setMode(m);
            setChecked(null);
          }}
          options={[
            { value: "libre", label: "Explorar" },
            { value: "practica", label: "Practicar" },
          ]}
        />
      </div>
      <div className="card t1-cal-wrap">
        <button
          type="button"
          className={`btn t1-lupa ${lupa ? "primary" : ""}`}
          onClick={() => setLupa(!lupa)}
          aria-pressed={lupa}
        >
          🔍 {lupa ? "Sacar la lupa" : "Lupa"}
        </button>
        <CalibreSvg
          value={value}
          n={n}
          help={mode === "libre" ? help : checked !== null}
          onChange={mode === "libre" ? setV : undefined}
          lupa={lupa}
        />
        {lupa && (
          <p className="hint t1-lupa-hint">
            Pasá el mouse (o el dedo) por el calibre para mirar de cerca. Sin el
            puntero encima, la lupa se queda sobre el nonio.
          </p>
        )}
      </div>
      {mode === "libre" ? (
        <div className="card">
          <Slider
            label="Abertura"
            value={v}
            min={0}
            max={140}
            step={1 / n}
            onChange={setV}
            format={(x) => `${fmt(snap(x, n), d)} mm`}
          />
          <Toggle
            label="Mostrar la ayuda (mm enteros y raya que coincide)"
            value={help}
            onChange={setHelp}
          />
          <div className="readouts">
            <Readout
              label="1. mm enteros (antes del cero)"
              value={`${whole} mm`}
            />
            <Readout label="2. Raya del nonio que coincide" value={`${idx}`} />
            <Readout
              label={`3. ${idx} × ${apreciacion}`}
              value={`${fmt(idx / n, d)} mm`}
            />
            <Readout label="Medida" value={`${fmt(value, d)} mm`} />
          </div>
          <p className="hint">
            Apreciación = 1 mm ÷ {n} divisiones = {apreciacion} mm. El nonio
            mide {n * extension(n) - 1} mm y está dividido en {n} partes: cada
            raya está a {fmt(extension(n) - 1 / n, 2)} mm.
          </p>
        </div>
      ) : (
        <div className="card">
          <Field label="¿Cuánto marca el calibre? (en mm)">
            <input
              className="input"
              inputMode="decimal"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && (checked === null ? check() : next())
              }
              placeholder={n === 10 ? "Ej.: 23,7" : "Ej.: 23,45"}
            />
          </Field>
          <div className="row">
            {checked === null ? (
              <button
                type="button"
                className="btn primary"
                onClick={check}
                disabled={!answer.trim()}
              >
                Comprobar
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={next}>
                Otra medida →
              </button>
            )}
            <span className="muted">
              Aciertos: {score.ok} de {score.total}
            </span>
          </div>
          {checked !== null && (
            <p className={`feedback ${checked ? "ok" : "bad"}`}>
              {checked ? "¡Correcto! " : "No. "}
              {whole} mm + {idx} × {apreciacion} = <b>{fmt(target, d)} mm</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
