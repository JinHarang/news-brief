import { useEffect, useRef, useState } from "react";
import { audio, tone, win } from "../sound";
import { Layout, Verdict, load, save, useTick } from "../ui";

type Beat = { at: number; word: number; hit?: "good" | "ok" | "miss" };
const SPEEDS = [100, 112, 126, 140];
const TEXT = { good: "딱!", ok: "좋아요", miss: "놓쳤어요" } as const;

export const BeatTap: React.FC = () => {
  const [text, setText] = useState("오늘의 핵심은 자막 입니다");
  const [beats, setBeats] = useState<Beat[]>([]);
  const [now, setNow] = useState(0);
  const [on, setOn] = useState(false);
  const [note, setNote] = useState<{ word: string; id: number } | null>(null);
  const [best, setBest] = useState(() => load("beat", 0));
  const live = useRef<Beat[]>([]);
  const sounds = useRef<OscillatorNode[]>([]);
  const words = text.split(/\s+/).filter(Boolean).slice(0, 6);

  const stop = () => {
    sounds.current.forEach((o) => {
      try {
        o.stop();
      } catch {
        // 이미 끝난 소리
      }
    });
    sounds.current = [];
  };
  useEffect(() => stop, []);

  // 스피커로 나오기까지 걸리는 시간을 빼야 귀에 들리는 박자와 맞는다
  const heard = () => {
    const c = audio();
    return c.currentTime - (c.outputLatency || c.baseLatency || 0);
  };

  const start = () => {
    stop();
    const c = audio();
    let t = c.currentTime + 0.35;
    const list: Beat[] = [];
    SPEEDS.forEach((bpm, r) => {
      const beat = 60 / bpm;
      const ready = r === 0 ? 4 : 2;
      for (let i = 0; i < ready; i++) {
        sounds.current.push(
          tone(880, { at: t, length: 0.07, type: "square", gain: 0.06 }),
        );
        t += beat;
      }
      words.forEach((_, w) => {
        sounds.current.push(
          tone(150, { at: t, to: 48, length: 0.22, type: "sine", gain: 0.5 }),
          tone([523, 587, 659, 784, 880, 988][w], {
            at: t,
            length: 0.2,
            gain: 0.13,
          }),
        );
        list.push({ at: t, word: w });
        t += beat;
      });
    });
    live.current = list;
    setBeats(list);
    setNote(null);
    setNow(heard());
    setOn(true);
  };

  const mark = (i: number, hit: Beat["hit"]) => {
    live.current = live.current.map((b, k) => (k === i ? { ...b, hit } : b));
    setBeats(live.current);
    if (hit) {
      setNote({ word: TEXT[hit], id: i });
    }
  };

  const tap = () => {
    if (!on) {
      return;
    }
    const t = heard();
    const i = live.current.findIndex(
      (b) => !b.hit && Math.abs(b.at - t) < 0.17,
    );
    if (i >= 0) {
      mark(i, Math.abs(live.current[i].at - t) < 0.075 ? "good" : "ok");
    }
  };

  useTick(() => {
    const t = heard();
    setNow(t);
    const late = live.current.findIndex((b) => !b.hit && t - b.at > 0.17);
    if (late >= 0) {
      mark(late, "miss");
    }
    if (live.current.every((b) => b.hit)) {
      setOn(false);
      const s = score(live.current);
      if (s >= 70) {
        win();
      }
      if (s > best) {
        setBest(s);
        save("beat", s);
      }
    }
  }, on);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" && on) {
        e.preventDefault();
        if (!e.repeat) {
          tap();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const n = words.length;
  const current = beats.findIndex((b) => b.at > now - 0.2);
  const upcoming = current < 0 ? beats.length - 1 : current;
  const round = on ? Math.floor(upcoming / n) : 0;
  const active = on
    ? beats.findIndex((b) => now >= b.at - 0.03 && now < b.at + 0.3)
    : -1;
  const ended = !on && beats.length > 0 && beats.every((b) => b.hit);
  const points = score(beats);

  return (
    <Layout
      stage={
        <button
          type="button"
          className="fill night tap"
          onPointerDown={tap}
          aria-label="박자에 맞춰 누르기"
        >
          <span className="words">
            {words.map((w, i) => {
              const b = beats[round * n + i];
              const wait = on && b ? b.at - now : 9;
              return (
                <span
                  key={i}
                  className={
                    active >= 0 && beats[active].word === i
                      ? "word lit"
                      : "word"
                  }
                  data-hit={on ? b?.hit : undefined}
                >
                  {w}
                  {wait > -0.03 && wait < 0.55 ? (
                    <i
                      style={{
                        inset: `${-8 - wait * 90}px`,
                        opacity: 1 - wait / 0.6,
                      }}
                    />
                  ) : null}
                </span>
              );
            })}
          </span>
          {on && note ? <em key={note.id}>{note.word}</em> : null}
          {ended && points >= 70 ? (
            <Verdict word="박자 천재" sub={`${points}점`} />
          ) : null}
        </button>
      }
    >
      <h2>박자 맞추기</h2>
      <p>
        테두리가 단어에 딱 붙는 순간 화면을 누르세요. 스페이스바도 돼요. 갈수록
        빨라져요.
      </p>
      <label className="field">
        <span>내 문장 (단어 2~6개)</span>
        <input
          type="text"
          maxLength={30}
          value={text}
          disabled={on}
          onChange={(e) => {
            setText(e.target.value);
            setBeats([]);
          }}
        />
      </label>
      <p className="say" aria-live="polite">
        {on
          ? `${round + 1}번째 판, 1분에 ${SPEEDS[round]}박`
          : ended
            ? `${points}점! 딱 맞은 박자 ${beats.filter((b) => b.hit === "good").length}번, 놓친 박자 ${beats.filter((b) => b.hit === "miss").length}번`
            : n < 2
              ? "단어를 두 개 이상 써 주세요."
              : "소리를 켜고 시작하세요."}
      </p>
      <div className="row">
        <button
          type="button"
          className="main"
          disabled={n < 2 || on}
          onClick={start}
        >
          {ended ? "다시 하기" : "시작"}
        </button>
        <span>최고 점수 {best}점</span>
      </div>
    </Layout>
  );
};

const score = (beats: Beat[]) =>
  beats.length
    ? Math.round(
        (beats.reduce(
          (s, b) => s + (b.hit === "good" ? 1 : b.hit === "ok" ? 0.6 : 0),
          0,
        ) /
          beats.length) *
          100,
      )
    : 0;
