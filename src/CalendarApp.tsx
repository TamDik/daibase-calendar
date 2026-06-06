import { type FormEvent, useEffect, useMemo, useState } from "react";

import {
  appendCalendarEvent,
  buildCalendarDays,
  parseCalendarMarkdown,
  type CalendarEvent,
} from "./calendar";
import "./styles.css";

const fallbackContent = `---
daibase.view: calendar
calendar:
  month: 2026-06
---

- 2026-06-04 14:00 Product review
- 2026-06-10 Team planning
- 2026-06-12 Release notes
- [2026-06-21] Retrospective
- 2026-06-28 Archive monthly notes`;

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fallbackMonth = parseCalendarMarkdown(fallbackContent).month;

type DaibaseRenderMessage = {
  type: "daibase:render";
  context?: {
    page?: {
      content?: string;
      isReadOnly?: boolean;
    };
  };
};

export function CalendarApp() {
  const [markdown, setMarkdown] = useState(fallbackContent);
  const [date, setDate] = useState(`${fallbackMonth}-01`);
  const [time, setTime] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [hasLocalChanges, setHasLocalChanges] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [isReadOnly, setIsReadOnly] = useState(false);
  const { events, month } = useMemo(
    () => parseCalendarMarkdown(markdown),
    [markdown],
  );
  const days = useMemo(() => buildCalendarDays(month), [month]);
  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);
  const title = useMemo(() => formatMonthTitle(month), [month]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<DaibaseRenderMessage>) => {
      if (event.data?.type !== "daibase:render") {
        return;
      }

      const content = event.data.context?.page?.content;
      if (typeof content === "string") {
        setMarkdown(content);
        setDate(`${parseCalendarMarkdown(content).month}-01`);
        setHasLocalChanges(false);
        setCopyStatus("");
      }
      setIsReadOnly(event.data.context?.page?.isReadOnly === true);
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = eventTitle.trim();
    if (!date || !title) {
      return;
    }

    setMarkdown((currentMarkdown) =>
      appendCalendarEvent(currentMarkdown, { date, time, title }),
    );
    setEventTitle("");
    setTime("");
    setHasLocalChanges(true);
    setCopyStatus("");
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyStatus("Markdownをコピーしました。");
    } catch {
      setCopyStatus(
        "コピーできませんでした。ブラウザの権限を確認してください。",
      );
    }
  }

  return (
    <main className="calendar-shell">
      <header className="calendar-header">
        <div>
          <h1 className="calendar-title">{title}</h1>
          <p className="calendar-subtitle">Markdown の予定を月間表示</p>
        </div>
        <span className="calendar-count">{events.length} 件</span>
      </header>

      <section className="event-editor" aria-labelledby="event-editor-title">
        <div className="event-editor-heading">
          <div>
            <h2 id="event-editor-title">予定を追加</h2>
            <p>日付セルを選択するか、日付を直接入力してください。</p>
          </div>
          {hasLocalChanges ? (
            <button
              className="secondary-button"
              onClick={copyMarkdown}
              type="button"
            >
              Markdownをコピー
            </button>
          ) : null}
        </div>

        <form className="event-form" onSubmit={handleSubmit}>
          <label>
            <span>日付</span>
            <input
              max="9999-12-31"
              min="0001-01-01"
              onChange={(event) => setDate(event.target.value)}
              required
              type="date"
              value={date}
            />
          </label>
          <label>
            <span>時刻（任意）</span>
            <input
              onChange={(event) => setTime(event.target.value)}
              type="time"
              value={time}
            />
          </label>
          <label className="title-field">
            <span>タイトル</span>
            <input
              onChange={(event) => setEventTitle(event.target.value)}
              placeholder="例: 計画ミーティング"
              required
              type="text"
              value={eventTitle}
            />
          </label>
          <button className="primary-button" type="submit">
            追加
          </button>
        </form>

        {hasLocalChanges ? (
          <>
            <p className="editor-notice">
              この追加はまだページに保存されていません。Markdownをコピーして編集画面へ反映してください。
            </p>
            <details className="markdown-preview">
              <summary>更新後のMarkdownを表示</summary>
              <textarea
                aria-label="更新後のMarkdown"
                onFocus={(event) => event.currentTarget.select()}
                readOnly
                rows={8}
                value={markdown}
              />
            </details>
          </>
        ) : isReadOnly ? (
          <p className="editor-notice">このページは読み取り専用です。</p>
        ) : null}
        <p aria-live="polite" className="copy-status">
          {copyStatus}
        </p>
      </section>

      {events.length === 0 ? (
        <p className="empty">日付付きの予定はまだありません。</p>
      ) : null}

      <section className="calendar-grid" aria-label="カレンダー">
        {weekdayLabels.map((day) => (
          <div className="weekday" key={day}>
            {day}
          </div>
        ))}
        {days.map((day) => {
          const isSelected = date === day.iso;
          return (
            <article
              className={[
                "day",
                day.inMonth ? "" : "day-muted",
                isSelected ? "day-selected" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              key={day.iso}
            >
              <button
                aria-label={`${day.iso}を予定の日付に設定`}
                className="day-number"
                onClick={() => setDate(day.iso)}
                type="button"
              >
                {day.date.getDate()}
              </button>
              <ol className="event-list">
                {(eventsByDate.get(day.iso) ?? []).map((event) => (
                  <li
                    className="event"
                    key={`${event.date}:${event.time}:${event.title}`}
                    title={event.title}
                  >
                    {event.time ? (
                      <span className="event-time">{event.time}</span>
                    ) : null}
                    {event.title}
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function groupEventsByDate(events: CalendarEvent[]) {
  const groups = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    groups.set(event.date, [...(groups.get(event.date) ?? []), event]);
  }
  return groups;
}

function formatMonthTitle(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, monthNumber - 1, 1));
}
