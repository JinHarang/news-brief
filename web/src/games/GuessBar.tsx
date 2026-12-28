import { useRef, useState } from "react";
import { tone, win } from "../sound";
import { Layout, Verdict, clamp, useTick } from "../ui";

const DATA = [32, 48, 41, 76, 92];
const TOP = 60;
const BOTTOM = 480;
const MAX = 120;
const y = (v: number) => BOTTOM - (v / MAX) * (BOTTOM - TOP);
const x = (i: number) => 150 + i * 162;

export const GuessBar: React.FC<{ onMake: (values: number[]) => void }> = ({
  onMake,
}) => {
  const [mine, setMine] = useState<number[]>([60, 60, 60, 60]);
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(false);
  const [grow, setGrow] = useState(1);
  const svg = useRef<SVGSVGElement>(null);
  const now = round + 1;
  const done = round === 3 && shown;
  const gap = (i: number) => Math.abs(mine[i] - DATA[i + 1]);
  const total = [0, 1, 2, 3].reduce((s, i) => s + gap(i), 0);

  useTick(
    (_, dt) => setGrow((g) => Math.min(1, g + dt * 1.6)),
    shown && grow < 1,
  );

  const set = (v: number) => {
    const value = clamp(Math.round(v), 0, MAX);
    setMine((m) => m.map((old, i) => (i === round ? value : old)));
  };
  const point = (clientY: number) => {
    const box = svg.current?.getBoundingClientRect();
    if (box && !shown) {
      set(
        ((BOTTOM - ((clientY - box.top) / box.height) * 560) / (BOTTOM - TOP)) *
          MAX,
      );
    }
  };
  const open = () => {
    setGrow(0);
    setShown(true);
    if (gap(round) <= 5) {
      win();
    } else {
      tone(330, { to: 262, length: 0.3 });
    }
  };
  const ease = 1 - (1 - grow) ** 3;

  return (
    <Layout
      stage={
        <div className="fill navy">
          <svg
            ref={svg}
            viewBox="0 0 960 560"
            className="chart"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              point(e.clientY);
            }}
            onPointerMove={(e) => (e.buttons ? point(e.clientY) : undefined)}
            role="img"
            aria-label={`월별 신규 구독자 수. ${DATA.slice(
              0,
              shown ? now + 1 : now,
            )
              .map((v, i) => `${i + 1}월 ${v}명`)
              .join(", ")}`}
          >
            {[0, 30, 60, 90, 120].map((v) => (
              <g key={v}>
                <line
                  x1={70}
                  x2={900}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="#fff"
                  strokeOpacity={v ? 0.13 : 0.6}
                  strokeWidth={2}
                />
                <text x={56} y={y(v) + 7} textAnchor="end" className="tick">
                  {v}
                </text>
              </g>
            ))}
            {DATA.map((v, i) => {
              const hidden = i > now || (i === now && !shown);
              const h = i === now ? v * ease : v;
              return (
                <g key={i}>
                  {hidden ? null : (
                    <>
                      <path
                        d={`M${x(i) - 50} ${BOTTOM} V${y(h) + 8} q0 -8 8 -8 h84 q8 0 8 8 V${BOTTOM}z`}
                        fill={i === now ? "#FFD43B" : "#4F7DF7"}
                      />
                      <text
                        x={x(i)}
                        y={y(h) - 14}
                        textAnchor="middle"
                        className="value"
                      >
                        {Math.round(h)}
                      </text>
                    </>
                  )}
                  <text x={x(i)} y={522} textAnchor="middle" className="month">
                    {i + 1}월
                  </text>
                </g>
              );
            })}
            {/* 내가 고른 높이 */}
            <g
              transform={`translate(${x(now)} ${y(mine[round])})`}
              style={{ cursor: shown ? "default" : "ns-resize" }}
            >
              {shown ? null : (
                <rect
                  x={-50}
                  width={100}
                  height={BOTTOM - y(mine[round])}
                  fill="#fff"
                  fillOpacity={0.12}
                />
              )}
              <line
                x1={-62}
                x2={62}
                stroke="#fff"
                strokeWidth={5}
                strokeDasharray="12 8"
              />
              {shown ? null : (
                <>
                  <circle r={20} fill="#fff" />
                  <path
                    d="M-7 -4 L0 -11 L7 -4 M-7 4 L0 11 L7 4"
                    fill="none"
                    stroke="#0E1B2E"
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text y={-32} textAnchor="middle" className="value">
                    {mine[round]}
                  </text>
                </>
              )}
            </g>
          </svg>
          {shown && gap(round) <= 5 && grow >= 1 && !done ? (
            <Verdict word="딱!" />
          ) : null}
        </div>
      }
    >
      <h2>다음 달 맞히기</h2>
      <p>흰 선을 끌어 구독자 수를 예상해 보세요. 네 달을 맞혀요.</p>
      <label className="field">
        <span>
          {now + 1}월 예상 <b>{mine[round]}명</b>
        </span>
        <input
          type="range"
          min={0}
          max={MAX}
          value={mine[round]}
          disabled={shown}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
      <p className="say" aria-live="polite">
        {done
          ? `네 달 동안 모두 ${total}명 차이 났어요. ${total <= 40 ? "감이 아주 좋은데요!" : "한 번 더 해 볼까요?"}`
          : shown
            ? `실제는 ${DATA[now]}명, ${gap(round) ? `${gap(round)}명 차이예요.` : "정확히 맞혔어요!"}`
            : "정했으면 정답을 확인하세요."}
      </p>
      <div className="row">
        {done ? (
          <>
            <button
              type="button"
              className="main"
              onClick={() => onMake([DATA[0], ...mine])}
            >
              내 예상으로 영상 만들기
            </button>
            <button
              type="button"
              onClick={() => {
                setMine([60, 60, 60, 60]);
                setRound(0);
                setShown(false);
              }}
            >
              처음부터
            </button>
          </>
        ) : (
          <button
            type="button"
            className="main"
            onClick={() => {
              if (shown) {
                setRound(round + 1);
                setShown(false);
              } else {
                open();
              }
            }}
          >
            {shown ? "다음 달" : "정답 확인"}
          </button>
        )}
      </div>
      <p className="tiny">예시 숫자예요. 실제 통계가 아니에요.</p>
    </Layout>
  );
};
