import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import {
  appendCalendarEvent,
  buildCalendarDays,
  parseCalendarMarkdown,
  type CalendarEvent,
} from "./calendar";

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
    <Box component="main" sx={{ minHeight: "100vh", p: { xs: 1.5, sm: 2.5 } }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          alignItems: { xs: "flex-start", sm: "flex-end" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography component="h1" variant="h5">
            {title}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            Markdown の予定を月間表示
          </Typography>
        </Box>
        <Chip label={`${events.length} 件`} size="small" variant="outlined" />
      </Stack>

      <Divider sx={{ my: 2 }} />

      <Paper
        aria-labelledby="event-editor-title"
        component="section"
        elevation={0}
        sx={{ bgcolor: "grey.50", border: 1, borderColor: "divider", p: 2 }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            alignItems: { xs: "stretch", sm: "flex-start" },
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              component="h2"
              id="event-editor-title"
              variant="subtitle1"
            >
              予定を追加
            </Typography>
            <Typography color="text.secondary" variant="caption">
              日付セルを選択するか、日付を直接入力してください。
            </Typography>
          </Box>
          {hasLocalChanges ? (
            <Button onClick={copyMarkdown} size="small" variant="outlined">
              Markdownをコピー
            </Button>
          ) : null}
        </Stack>

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            alignItems: "start",
            display: "grid",
            gap: 1.25,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
              md: "150px 130px minmax(180px, 1fr) auto",
            },
            mt: 2,
          }}
        >
          <TextField
            label="日付"
            onChange={(event) => setDate(event.target.value)}
            required
            size="small"
            slotProps={{ htmlInput: { max: "9999-12-31", min: "0001-01-01" } }}
            type="date"
            value={date}
          />
          <TextField
            label="時刻（任意）"
            onChange={(event) => setTime(event.target.value)}
            size="small"
            type="time"
            value={time}
          />
          <TextField
            label="タイトル"
            onChange={(event) => setEventTitle(event.target.value)}
            placeholder="例: 計画ミーティング"
            required
            size="small"
            sx={{ gridColumn: { xs: "auto", sm: "1 / -1", md: "auto" } }}
            value={eventTitle}
          />
          <Button
            sx={{
              gridColumn: { xs: "auto", sm: "1 / -1", md: "auto" },
              minHeight: 40,
            }}
            type="submit"
            variant="contained"
          >
            追加
          </Button>
        </Box>

        {hasLocalChanges ? (
          <Stack spacing={1.25} sx={{ mt: 2 }}>
            <Alert severity="warning" variant="outlined">
              この追加はまだページに保存されていません。Markdownをコピーして編集画面へ反映してください。
            </Alert>
            <Accordion disableGutters elevation={0} variant="outlined">
              <AccordionSummary>
                <Typography variant="body2">更新後のMarkdownを表示</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <TextField
                  aria-label="更新後のMarkdown"
                  fullWidth
                  multiline
                  onFocus={(event) => event.currentTarget.select()}
                  slotProps={{
                    htmlInput: {
                      readOnly: true,
                      style: {
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace',
                      },
                    },
                  }}
                  value={markdown}
                />
              </AccordionDetails>
            </Accordion>
          </Stack>
        ) : isReadOnly ? (
          <Alert severity="info" sx={{ mt: 2 }} variant="outlined">
            このページは読み取り専用です。
          </Alert>
        ) : null}

        {copyStatus ? (
          <Alert
            severity={copyStatus.startsWith("Markdown") ? "success" : "error"}
            sx={{ mt: 2 }}
          >
            {copyStatus}
          </Alert>
        ) : null}
      </Paper>

      {events.length === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }} variant="outlined">
          日付付きの予定はまだありません。
        </Alert>
      ) : null}

      <Box
        aria-label="カレンダー"
        component="section"
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          mt: 2,
        }}
      >
        {weekdayLabels.map((day) => (
          <Typography
            color="text.secondary"
            key={day}
            sx={{ fontWeight: 700, pb: 1, pr: 1, textAlign: "right" }}
            variant="caption"
          >
            {day}
          </Typography>
        ))}
        {days.map((day, index) => {
          const isSelected = date === day.iso;
          return (
            <Box
              component="article"
              key={day.iso}
              sx={{
                aspectRatio: { xs: "auto", sm: "1 / 0.82" },
                bgcolor: day.inMonth ? "background.paper" : "grey.50",
                borderBottom: index >= 35 ? 1 : 0,
                borderColor: isSelected ? "primary.main" : "divider",
                borderLeft: 1,
                borderRight: index % 7 === 6 ? 1 : 0,
                borderTop: 1,
                boxShadow: isSelected
                  ? (theme) => `inset 0 0 0 2px ${theme.palette.primary.main}`
                  : "none",
                color: day.inMonth ? "text.primary" : "text.disabled",
                minHeight: { xs: 84, sm: 110 },
                overflow: "hidden",
                p: { xs: 0.5, sm: 1 },
              }}
            >
              <Button
                aria-label={`${day.iso}を予定の日付に設定`}
                color="inherit"
                onClick={() => setDate(day.iso)}
                size="small"
                sx={{
                  borderRadius: "50%",
                  display: "flex",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  height: 28,
                  minWidth: 28,
                  ml: "auto",
                  p: 0,
                  width: 28,
                }}
              >
                {day.date.getDate()}
              </Button>
              <Stack
                component="ol"
                spacing={0.5}
                sx={{ listStyle: "none", m: 0, p: 0 }}
              >
                {(eventsByDate.get(day.iso) ?? []).map((event) => (
                  <Box
                    component="li"
                    key={`${event.date}:${event.time}:${event.title}`}
                  >
                    <Tooltip title={event.title}>
                      <Chip
                        color="primary"
                        label={
                          <Typography
                            component="span"
                            sx={{
                              display: "block",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            variant="caption"
                          >
                            {event.time ? (
                              <Box
                                component="span"
                                sx={{
                                  color: "text.secondary",
                                  fontWeight: 700,
                                  mr: 0.5,
                                }}
                              >
                                {event.time}
                              </Box>
                            ) : null}
                            {event.title}
                          </Typography>
                        }
                        size="small"
                        sx={{
                          bgcolor: (theme) =>
                            alpha(theme.palette.primary.main, 0.08),
                          border: 1,
                          borderColor: (theme) =>
                            alpha(theme.palette.primary.main, 0.24),
                          display: "flex",
                          justifyContent: "flex-start",
                          maxWidth: "100%",
                          width: "100%",
                          "& .MuiChip-label": {
                            display: "block",
                            overflow: "hidden",
                            px: 0.75,
                            textOverflow: "ellipsis",
                            width: "100%",
                          },
                        }}
                        variant="outlined"
                      />
                    </Tooltip>
                  </Box>
                ))}
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Box>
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
