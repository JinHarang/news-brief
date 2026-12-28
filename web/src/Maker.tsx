import { Player } from "@remotion/player";
import { useDeferredValue, useMemo, useState } from "react";
import { CardNews } from "../../src/CardNews";
import { DataChart } from "../../src/DataChart";
import { MapStory } from "../../src/MapStory";
import { NewsBrief } from "../../src/NewsBrief";
import { ProductPromo } from "../../src/ProductPromo";
import { ReelsCaption } from "../../src/ReelsCaption";
import {
  fit,
  FORMS,
  RANGE,
  pack,
  sale,
  toProps,
  type Forms,
  type Id,
} from "./forms";
import { Swatches } from "./games/JarStudio";
import { Layout, clamp } from "./ui";

const VIDEO = {
  news: { component: NewsBrief, frames: 720, w: 1920, h: 1080, poster: 165 },
  chart: { component: DataChart, frames: 480, w: 1920, h: 1080, poster: 170 },
  reel: { component: ReelsCaption, frames: 450, w: 1080, h: 1920, poster: 45 },
  cardnews: { component: CardNews, frames: 450, w: 1080, h: 1080, poster: 60 },
  promo: {
    component: ProductPromo,
    frames: 450,
    w: 1920,
    h: 1080,
    poster: 215,
  },
  map: { component: MapStory, frames: 540, w: 1920, h: 1080, poster: 295 },
};

type Row = [key: string, label: string, max?: number];
const ROWS: Partial<Record<Id, Row[]>> = {
  news: [
    ["line1", "제목 첫 줄", 12],
    ["line2", "제목 둘째 줄 (빨간 글씨)", 10],
    ["label", "숫자 이름", 10],
    ["value", "숫자"],
    ["unit", "단위", 5],
    ["growth", "지난해보다 늘어난 비율 (%)"],
    ["days", "며칠 동안의 숫자인가요"],
  ],
  chart: [
    ["title", "제목", 14],
    ["unit", "단위", 3],
    ["v1", "1월"],
    ["v2", "2월"],
    ["v3", "3월"],
    ["v4", "4월"],
    ["v5", "5월"],
  ],
  reel: [
    ["hook1", "첫 문구 윗줄", 10],
    ["hook2", "첫 문구 아랫줄", 10],
    ["mark", "노란 박스를 씌울 말", 8],
    ["body", "본문 (3~5단어)", 26],
    ["cta", "마지막 버튼", 10],
  ],
  promo: [
    ["product", "크림 이름", 14],
    ["p1", "좋은 점 1", 11],
    ["p2", "좋은 점 2", 11],
    ["p3", "좋은 점 3", 11],
    ["price", "원래 가격 (원)"],
  ],
};

/** 입력하는 동안에는 빈칸을 허용하고, 벗어날 때 범위에 맞춘다 */
const Num: React.FC<{
  id: string;
  value: number;
  onChange: (v: number) => void;
}> = ({ id, value, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const [a, b] = RANGE[id];
  return (
    <input
      type="number"
      inputMode="numeric"
      min={a}
      max={b}
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = Math.round(Number(e.target.value));
        if (e.target.value && v >= a && v <= b) {
          onChange(v);
        }
      }}
      onBlur={() => {
        if (draft) {
          onChange(clamp(Math.round(Number(draft)) || a, a, b));
        }
        setDraft(null);
      }}
    />
  );
};

export const Maker: React.FC<{
  id: Id;
  form: Forms[Id];
  onChange: (form: Forms[Id]) => void;
}> = ({ id, form, onChange }) => {
  const v = VIDEO[id];
  const [card, setCard] = useState(0);
  const [copied, setCopied] = useState("");
  // 글자를 빠르게 칠 때 영상이 입력을 막지 않게 한다
  const settled = useDeferredValue(form);
  const props = useMemo(() => toProps(id, settled), [id, settled]);
  const values = form as Record<string, string | number>;
  const set = (key: string, value: string | number) =>
    onChange({ ...form, [key]: value } as Forms[Id]);
  const cut = (key: string) => {
    const text = String(values[key]);
    const shown = fit(key, text);
    return shown ===
      text
        .split("\n")
        .map((l) => l.trimEnd())
        .join("\n") ? null : (
      <small>영상에는 “{shown.replace("\n", " ")}”까지만 나와요.</small>
    );
  };
  const field = ([key, label, max]: Row) => (
    <label className="field" key={key}>
      <span>{label}</span>
      {typeof values[key] === "number" ? (
        <Num id={key} value={values[key]} onChange={(n) => set(key, n)} />
      ) : (
        <input
          type="text"
          maxLength={max}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      )}
      {typeof values[key] === "string" ? cut(key) : null}
    </label>
  );
  const share = async () => {
    const url = `${window.location.href.split("#")[0]}#${id}/make?d=${pack(form)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("링크를 복사했어요. 열면 이 영상이 그대로 나와요.");
    } catch {
      window.history.replaceState(null, "", url);
      setCopied("주소창의 주소를 복사하세요. 열면 이 영상이 그대로 나와요.");
    }
  };
  return (
    <Layout
      stage={
        <Player
          key={id}
          component={
            v.component as React.ComponentType<Record<string, unknown>>
          }
          inputProps={props}
          durationInFrames={v.frames}
          compositionWidth={v.w}
          compositionHeight={v.h}
          fps={30}
          initialFrame={v.poster}
          controls
          clickToPlay
          acknowledgeRemotionLicense
          style={{ width: "100%", height: "100%", background: "#25224d" }}
          errorFallback={() => (
            <p className="oops">
              이 내용으로는 영상을 그릴 수 없어요. 글자를 줄여 보세요.
            </p>
          )}
        />
      }
    >
      <h2>내 영상 만들기</h2>
      <p>내용을 바꾸면 영상에 바로 나와요. 다 바꿨으면 재생해 보세요.</p>
      {id === "cardnews" ? (
        <>
          <div className="cards" role="group" aria-label="고칠 카드">
            {["표지", "2장", "3장", "4장", "5장"].map((n, i) => (
              <button
                key={n}
                type="button"
                aria-pressed={card === i}
                onClick={() => setCard(i)}
              >
                {n}
              </button>
            ))}
          </div>
          {card === 0 ? (
            <label className="field">
              <span>표지 제목 (두 줄까지)</span>
              <textarea
                rows={2}
                maxLength={18}
                value={values.cover}
                onChange={(e) =>
                  set(
                    "cover",
                    e.target.value.split("\n").slice(0, 2).join("\n"),
                  )
                }
              />
              {cut("cover")}
            </label>
          ) : (
            [
              [`t${card}`, "제목", 11] as Row,
              [`a${card}`, "첫째 줄", 17] as Row,
              [`b${card}`, "둘째 줄", 17] as Row,
            ].map(field)
          )}
        </>
      ) : id === "map" ? (
        <>
          <fieldset className="choice">
            <legend>방향</legend>
            {["강남역에서 한강공원으로", "한강공원에서 강남역으로"].map(
              (n, i) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="way"
                    checked={values.reverse === i}
                    onChange={() => set("reverse", i)}
                  />{" "}
                  {n}
                </label>
              ),
            )}
          </fieldset>
          <label className="field">
            <span>
              걷는 빠르기{" "}
              <b>
                1분에 {values.pace}m, 모두{" "}
                {Math.round(4200 / Number(values.pace))}분
              </b>
            </span>
            <input
              type="range"
              min={60}
              max={110}
              value={values.pace}
              onChange={(e) => set("pace", Number(e.target.value))}
            />
          </label>
        </>
      ) : (
        <div className="grid">{ROWS[id]?.map(field)}</div>
      )}
      {id === "promo" ? (
        <>
          <label className="field">
            <span>
              할인{" "}
              <b>
                {values.discount}%,{" "}
                {sale(
                  Number(values.price),
                  Number(values.discount),
                ).toLocaleString("ko-KR")}
                원
              </b>
            </span>
            <input
              type="range"
              min={5}
              max={90}
              step={5}
              value={values.discount}
              onChange={(e) => set("discount", Number(e.target.value))}
            />
          </label>
          <Swatches
            value={String(values.color)}
            onChange={(c) => set("color", c)}
          />
        </>
      ) : null}
      <div className="row">
        <button type="button" className="main" onClick={share}>
          링크 복사
        </button>
        <button
          type="button"
          onClick={() => {
            onChange({ ...FORMS[id] });
            setCopied("");
          }}
        >
          처음 내용으로
        </button>
      </div>
      <p className="say" aria-live="polite">
        {copied}
      </p>
    </Layout>
  );
};
