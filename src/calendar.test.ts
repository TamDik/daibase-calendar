import { describe, expect, it, vi } from "vitest";

import {
  appendCalendarEvent,
  buildCalendarDays,
  parseCalendarMarkdown,
  removeCalendarEvent,
  updateCalendarEvent,
} from "./calendar";

describe("parseCalendarMarkdown", () => {
  it("parses supported event formats and configured month", () => {
    const result = parseCalendarMarkdown(`---
daibase.view: calendar
calendar:
  month: "2026-06"
---

- 2026-06-04 14:00 Product review
* [2026-06-12] Release
2026-06-21`);

    expect(result).toEqual({
      month: "2026-06",
      events: [
        { date: "2026-06-04", time: "14:00", title: "Product review" },
        { date: "2026-06-12", time: "", title: "Release" },
        { date: "2026-06-21", time: "", title: "Untitled" },
      ],
    });
  });

  it("parses an earlier date appended after later events", () => {
    const result = parseCalendarMarkdown(`---
daibase.view: calendar
calendar:
  month: 2026-06
---

- 2026-06-04 14:00 Product review
- 2026-06-10 Team planning
- 2026-06-12 Release notes
- [2026-06-21] Retrospective
- 2026-06-28 Archive monthly notes
- 2026-06-01 Aaa`);

    expect(result.events).toContainEqual({
      date: "2026-06-01",
      time: "",
      title: "Aaa",
    });
  });

  it("uses the first event month when no month is configured", () => {
    expect(parseCalendarMarkdown("- 2027-03-10 Planning").month).toBe(
      "2027-03",
    );
  });

  it("uses the current month when there are no events", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2028, 8, 15));

    expect(parseCalendarMarkdown("No dated items").month).toBe("2028-09");

    vi.useRealTimers();
  });
});

describe("appendCalendarEvent", () => {
  it("appends an event with a time to existing Markdown", () => {
    expect(
      appendCalendarEvent("- 2026-06-01 Planning", {
        date: "2026-06-12",
        time: "09:30",
        title: "Release",
      }),
    ).toBe("- 2026-06-01 Planning\n- 2026-06-12 09:30 Release");
  });

  it("does not add an extra blank line or time when they are unnecessary", () => {
    expect(
      appendCalendarEvent("", {
        date: "2026-06-21",
        time: "",
        title: " Retrospective ",
      }),
    ).toBe("- 2026-06-21 Retrospective");
  });
});

describe("removeCalendarEvent", () => {
  it("removes the matching event line without changing other content", () => {
    const markdown = `---
calendar:
  month: 2026-06
---

- 2026-06-04 14:00 Product review
- [2026-06-21] Retrospective`;

    expect(
      removeCalendarEvent(markdown, {
        date: "2026-06-21",
        time: "",
        title: "Retrospective",
      }),
    ).toBe(`---
calendar:
  month: 2026-06
---

- 2026-06-04 14:00 Product review`);
  });

  it("removes only one event when duplicate lines exist", () => {
    const markdown = "- 2026-06-01 Planning\n- 2026-06-01 Planning";

    expect(
      removeCalendarEvent(markdown, {
        date: "2026-06-01",
        time: "",
        title: "Planning",
      }),
    ).toBe("- 2026-06-01 Planning");
  });
});

describe("updateCalendarEvent", () => {
  it("replaces the matching event while preserving surrounding Markdown", () => {
    const markdown =
      "- 2026-06-01 Planning\nSome notes\n- 2026-06-12 09:30 Release";

    expect(
      updateCalendarEvent(
        markdown,
        { date: "2026-06-01", time: "", title: "Planning" },
        { date: "2026-06-02", time: "10:00", title: "Team planning" },
      ),
    ).toBe(
      "- 2026-06-02 10:00 Team planning\nSome notes\n- 2026-06-12 09:30 Release",
    );
  });

  it("updates only one event when duplicate lines exist", () => {
    const markdown = "- 2026-06-01 Planning\n- 2026-06-01 Planning";

    expect(
      updateCalendarEvent(
        markdown,
        { date: "2026-06-01", time: "", title: "Planning" },
        { date: "2026-06-01", time: "", title: "Updated" },
      ),
    ).toBe("- 2026-06-01 Updated\n- 2026-06-01 Planning");
  });
});

describe("buildCalendarDays", () => {
  it("returns a six-week Sunday-first grid", () => {
    const days = buildCalendarDays("2026-06");

    expect(days).toHaveLength(42);
    expect(days[0]).toMatchObject({ iso: "2026-05-31", inMonth: false });
    expect(days[1]).toMatchObject({ iso: "2026-06-01", inMonth: true });
    expect(days[41]).toMatchObject({ iso: "2026-07-11", inMonth: false });
  });
});
