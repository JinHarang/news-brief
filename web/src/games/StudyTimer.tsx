import { useEffect, useRef, useState } from "react";
import { audio, tone, win } from "../sound";
import { Layout, load, save } from "../ui";

type Stamp = { date: string; note: string };
type Clock = { total: number; left: number; end: number | null };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const show = (date: string) => date.split("-").slice(1).join("/");
const FULL = 20 * 60;

/** 남은 시간만큼 노란 부채꼴을 그린다. 한 바퀴가 60분이다 */
const pie = (minutes: number) => {
  const a = (Math.min(59.99, minutes) / 60) * Math.PI * 2;
  return `M0 0 V-150 A150 150 0 ${a > Math.PI ? 1 : 0} 1 ${150 * Math.sin(a)} ${-150 * Math.cos(a)}Z`;
};

export const StudyTimer: React.FC = () => {
  const [clock, setClock] = useState<Clock>(() =>
    load("clock", { total: FULL, left: FULL, end: null }),
  );
  const [now, setNow] = useState(() => Date.now());
  const [stamps, setStamps] = useState<Stamp[]>(() => load("stamps", []));
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const rang = useRef(false);

  const left = clock.end ? Math.max(0, (clock.end - now) / 1000) : clock.left;
  const running = clock.end !== null && left > 0;
  const finished = left <= 0;
  const stamped = stamps.some((s) => s.date === today());
  const mm = Math.floor(Math.ceil(left) / 60);
  const ss = String(Math.ceil(left) % 60).padStart(2, "0");

  const put = (c: Clock) => {
    setClock(c);
    save("clock", c);
    setNow(Date.now());
  };
  useEffect(() => {
    if (!running) {
      return;
    }
    // 끝나는 시각을 기억하므로 탭을 옮기거나 새로고침해도 정확하다
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    document.title = running ? `${mm}:${ss} 공부 중` : "영상 놀이방";
    return () => {
      document.title = "영상 놀이방";
    };
  }, [running, mm, ss]);
  useEffect(() => {
    if (!finished) {
      rang.current = false;
    } else if (clock.end && !rang.current) {
      rang.current = true;
      win();
      setTimeout(win, 700);
    }
  }, [finished, clock.end]);

  const pick = (total: number) => put({ total, left: total, end: null });

  return (
    <Layout
      stage={
        <div className="fill paper study">
          <svg
            viewBox="-190 -190 380 380"
            className="dial"
            role="timer"
            aria-label={`${mm}분 ${ss}초 남음`}
          >
            <circle r={176} fill="#fff" stroke="#25224d" strokeWidth={10} />
            <path d={pie(left / 60)} fill="#FFD23F" />
            {Array.from({ length: 12 }, (_, i) => (
              <line
                key={i}
                y1={-164}
                y2={i % 3 ? -152 : -142}
                stroke="#25224d"
                strokeWidth={6}
                strokeLinecap="round"
                transform={`rotate(${i * 30})`}
              />
            ))}
            <line
              y2={-140}
              stroke="#25224d"
              strokeWidth={9}
              strokeLinecap="round"
              transform={`rotate(${left / 10})`}
            />
            <circle r={13} fill="#25224d" />
          </svg>
          <div className="calendar">
            <h3>30일 도장판</h3>
            <ol>
              {Array.from({ length: 30 }, (_, i) => {
                const s = stamps[i];
                return (
                  <li
                    key={i}
                    className={s ? "done" : ""}
                    title={s?.note || undefined}
                  >
                    <span className="sr">
                      {s ? `${i + 1}일째 완료` : `${i + 1}일째`}
                    </span>
                    <span aria-hidden="true">{s ? show(s.date) : i + 1}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      }
    >
      <h2>진짜 20분</h2>
      <p>영상 속 공부법을 바로 해 보는 타이머예요. 끝내면 도장을 찍어요.</p>
      <p className="time" aria-hidden="true">
        {mm}:{ss}
      </p>
      {finished ? (
        stamped ? (
          <p className="say">오늘 도장은 이미 찍었어요. 내일 또 만나요.</p>
        ) : (
          <form
            className="field"
            onSubmit={(e) => {
              e.preventDefault();
              const list = [
                ...(stamps.length >= 30 ? [] : stamps),
                { date: today(), note: note.trim() },
              ];
              setStamps(list);
              save("stamps", list);
              tone(180, { to: 70, length: 0.18, type: "sine", gain: 0.5 });
            }}
          >
            <label>
              <span>오늘 배운 것 한 줄</span>
              <input
                type="text"
                maxLength={40}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button type="submit" className="main">
              오늘 도장 찍기
            </button>
          </form>
        )
      ) : null}
      <div className="row">
        {finished ? null : (
          <button
            type="button"
            className="main"
            onClick={() => {
              audio();
              put(
                running
                  ? { ...clock, left, end: null }
                  : { ...clock, end: Date.now() + left * 1000 },
              );
            }}
          >
            {running
              ? "잠깐 멈추기"
              : left < clock.total
                ? "이어서 하기"
                : "시작"}
          </button>
        )}
        <button type="button" onClick={() => pick(FULL)}>
          20분으로 맞추기
        </button>
        <button type="button" onClick={() => pick(60)}>
          1분 맛보기
        </button>
      </div>
      {stamps.length ? (
        <div className="notes">
          <p>
            도장 {stamps.length}개
            {stamps[stamps.length - 1].note
              ? `. 마지막 한 줄: “${stamps[stamps.length - 1].note}”`
              : ""}
          </p>
          {asking ? (
            <p className="row">
              도장을 모두 지울까요?
              <button
                type="button"
                onClick={() => {
                  setStamps([]);
                  save("stamps", []);
                  setAsking(false);
                }}
              >
                모두 지우기
              </button>
              <button type="button" onClick={() => setAsking(false)}>
                그대로 두기
              </button>
            </p>
          ) : (
            <button
              type="button"
              className="link"
              onClick={() => setAsking(true)}
            >
              도장판 비우기
            </button>
          )}
        </div>
      ) : null}
      <p className="tiny">도장과 한 줄은 이 브라우저에만 저장돼요.</p>
    </Layout>
  );
};
