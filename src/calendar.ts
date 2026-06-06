export type CalendarEvent = {
  date: string;
  time: string;
  title: string;
};

export type CalendarRenderData = {
  events: CalendarEvent[];
  month: string;
};

export type CalendarDay = {
  date: Date;
  iso: string;
  inMonth: boolean;
};

const eventPattern =
  /^\s*(?:[-*]\s*)?(?:\\?\[(\d{4}-\d{2}-\d{2})\]|(\d{4}-\d{2}-\d{2}))(?:\s+(\d{1,2}:\d{2}))?\s*(?:[-:]\s*)?(.*)$/;

export function parseCalendarMarkdown(markdown: string): CalendarRenderData {
  const { data, body } = parseFrontmatter(markdown);
  const events: CalendarEvent[] = [];

  for (const line of body.split(/\r?\n/)) {
    const event = parseCalendarEventLine(line);
    if (event) {
      events.push(event);
    }
  }

  const configuredMonth = data.calendar?.month;
  const month =
    configuredMonth || events[0]?.date.slice(0, 7) || currentMonth();
  return { events, month };
}

export function appendCalendarEvent(
  markdown: string,
  event: CalendarEvent,
): string {
  const time = event.time ? ` ${event.time}` : "";
  const line = `- ${event.date}${time} ${event.title.trim()}`;
  const separator =
    markdown.length === 0 || markdown.endsWith("\n") ? "" : "\n";

  return `${markdown}${separator}${line}`;
}

export function removeCalendarEvent(
  markdown: string,
  eventToRemove: CalendarEvent,
): string {
  return replaceCalendarEventLine(markdown, eventToRemove, null);
}

export function updateCalendarEvent(
  markdown: string,
  currentEvent: CalendarEvent,
  nextEvent: CalendarEvent,
): string {
  return replaceCalendarEventLine(markdown, currentEvent, nextEvent);
}

function replaceCalendarEventLine(
  markdown: string,
  currentEvent: CalendarEvent,
  nextEvent: CalendarEvent | null,
): string {
  const newline = markdown.includes("\r\n") ? "\r\n" : "\n";
  const lines = markdown.split(/\r?\n/);
  const lineIndex = lines.findIndex((line) => {
    const event = parseCalendarEventLine(line);
    return event ? sameCalendarEvent(event, currentEvent) : false;
  });

  if (lineIndex === -1) {
    return markdown;
  }

  if (nextEvent) {
    lines[lineIndex] = formatCalendarEventLine(nextEvent);
  } else {
    lines.splice(lineIndex, 1);
  }
  return lines.join(newline);
}

export function buildCalendarDays(month: string): CalendarDay[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(year, monthNumber - 1, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      iso: isoDate(date),
      inMonth: date.getMonth() === monthNumber - 1,
    };
  });
}

function parseFrontmatter(markdown: string): {
  data: { calendar?: { month?: string } };
  body: string;
} {
  if (!markdown.startsWith("---")) {
    return { data: {}, body: markdown };
  }

  const end = markdown.indexOf("\n---", 3);
  if (end === -1) {
    return { data: {}, body: markdown };
  }

  const raw = markdown.slice(3, end).trim();
  const body = markdown.slice(end + 4).trim();
  const data: { calendar?: { month?: string } } = {};
  let currentSection: "calendar" | null = null;

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    if (/^calendar:\s*$/.test(trimmed)) {
      data.calendar = data.calendar ?? {};
      currentSection = "calendar";
      continue;
    }

    const topLevel = line.match(/^([A-Za-z0-9_.-]+):\s*(.*?)\s*$/);
    if (topLevel) {
      currentSection = null;
      continue;
    }

    const nested = line.match(/^\s+([A-Za-z0-9_.-]+):\s*(.*?)\s*$/);
    if (nested && currentSection === "calendar") {
      data.calendar = data.calendar ?? {};
      data.calendar[nested[1] as "month"] = stripQuotes(nested[2]);
    }
  }

  return { data, body };
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function parseCalendarEventLine(line: string): CalendarEvent | null {
  const match = line.match(eventPattern);
  if (!match) {
    return null;
  }

  return {
    date: match[1] || match[2],
    time: match[3] ?? "",
    title: (match[4] || "Untitled").trim(),
  };
}

function sameCalendarEvent(left: CalendarEvent, right: CalendarEvent) {
  return (
    left.date === right.date &&
    left.time === right.time &&
    left.title === right.title
  );
}

function formatCalendarEventLine(event: CalendarEvent) {
  const time = event.time ? ` ${event.time}` : "";
  return `- ${event.date}${time} ${event.title.trim()}`;
}

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function stripQuotes(value: string) {
  return value.trim().replace(/^["']|["']$/g, "");
}
