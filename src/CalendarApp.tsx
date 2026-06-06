import { useEffect, useMemo, useState } from "react";

import {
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

type DaibaseRenderMessage = {
  type: "daibase:render";
  context?: {
    page?: {
      body?: string;
      content?: string;
    };
  };
};

export function CalendarApp() {
  const [markdown, setMarkdown] = useState(fallbackContent);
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
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <main className="calendar-shell">
      <header className="calendar-header">
        <div>
          <h1 className="calendar-title">{title}</h1>
          <p className="calendar-subtitle">Daibase calendar renderer</p>
        </div>
        <span className="calendar-count">{events.length} events</span>
      </header>

      {events.length === 0 ? (
        <section className="empty">No dated list items found.</section>
      ) : (
        <section className="calendar-grid" aria-label="Calendar">
          {weekdayLabels.map((day) => (
            <div className="weekday" key={day}>
              {day}
            </div>
          ))}
          {days.map((day) => (
            <article
              className={day.inMonth ? "day" : "day day-muted"}
              key={day.iso}
            >
              <span className="day-number">{day.date.getDate()}</span>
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
          ))}
        </section>
      )}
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
