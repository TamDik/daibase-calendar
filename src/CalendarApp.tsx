import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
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
  removeCalendarEvent,
  type CalendarEvent,
} from "./calendar";
import { getPluginHost } from "./host";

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
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<CalendarEvent | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isReadOnly, setIsReadOnly] = useState(false);
  const { events, month } = useMemo(
    () => parseCalendarMarkdown(markdown),
    [markdown],
  );
  const days = useMemo(() => buildCalendarDays(month), [month]);
  const eventsByDate = useMemo(() => groupEventsByDate(events), [events]);
  const title = useMemo(() => formatMonthTitle(month), [month]);

  useEffect(() => {
    const applyPageContent = (content: string) => {
      setMarkdown(content);
      setDate(`${parseCalendarMarkdown(content).month}-01`);
      setSaveError("");
    };
    const handleMessage = (event: MessageEvent<DaibaseRenderMessage>) => {
      if (event.data?.type !== "daibase:render") {
        return;
      }

      const content = event.data.context?.page?.content;
      if (typeof content === "string") {
        applyPageContent(content);
      }
      setIsReadOnly(event.data.context?.page?.isReadOnly === true);
    };

    window.addEventListener("message", handleMessage);
    const pluginHost = getPluginHost();
    void pluginHost
      ?.readCurrentPage?.()
      .then((page) => {
        if (typeof page.content === "string") {
          applyPageContent(page.content);
        }
        setIsReadOnly(page.isReadOnly === true);
      })
      .catch(() => {
        // 初期 render message を受け取れない環境でも fallback 表示を継続します。
      });
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = eventTitle.trim();
    if (!date || !title) {
      return;
    }

    const pluginHost = getPluginHost();
    if (!pluginHost) {
      setSaveError("Plugin Host APIを利用できないため、予定を保存できません。");
      return;
    }

    const nextMarkdown = appendCalendarEvent(markdown, { date, time, title });
    setIsSaving(true);
    setSaveError("");

    try {
      await pluginHost.writeCurrentPage(nextMarkdown);
      setMarkdown(nextMarkdown);
      setEventTitle("");
      setTime("");
      setIsEditorOpen(false);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "予定を保存できませんでした。",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function openEventEditor(selectedDate: string) {
    if (isReadOnly) {
      return;
    }
    setDate(selectedDate);
    setTime("");
    setEventTitle("");
    setSaveError("");
    setIsEditorOpen(true);
  }

  function closeEventEditor() {
    setIsEditorOpen(false);
    setTime("");
    setEventTitle("");
  }

  async function handleDelete() {
    if (!eventToDelete) {
      return;
    }

    const pluginHost = getPluginHost();
    if (!pluginHost) {
      setSaveError("Plugin Host APIを利用できないため、予定を削除できません。");
      return;
    }

    const nextMarkdown = removeCalendarEvent(markdown, eventToDelete);
    setIsSaving(true);
    setSaveError("");

    try {
      await pluginHost.writeCurrentPage(nextMarkdown);
      setMarkdown(nextMarkdown);
      setEventToDelete(null);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "予定を削除できませんでした。",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Box component="main" sx={{ minHeight: "100vh", p: { xs: 1.5, sm: 2.5 } }}>
      <Typography component="h1" variant="h5">
        {title}
      </Typography>

      <Divider sx={{ my: 2 }} />

      {isReadOnly ? (
        <Alert severity="info" variant="outlined">
          このページは読み取り専用です。
        </Alert>
      ) : null}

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
          return (
            <Box
              component="article"
              key={day.iso}
              sx={{
                aspectRatio: { xs: "auto", sm: "1 / 0.82" },
                bgcolor: day.inMonth ? "background.paper" : "grey.50",
                borderBottom: index >= 35 ? 1 : 0,
                borderColor: "divider",
                borderLeft: 1,
                borderRight: index % 7 === 6 ? 1 : 0,
                borderTop: 1,
                color: day.inMonth ? "text.primary" : "text.disabled",
                display: "block",
                minHeight: { xs: 84, sm: 110 },
                overflow: "hidden",
                p: { xs: 0.5, sm: 1 },
                position: "relative",
                textAlign: "left",
                width: "100%",
                "&:hover": {
                  bgcolor: day.inMonth ? "action.hover" : "grey.100",
                },
              }}
            >
              <ButtonBase
                aria-label={`${day.iso}に予定を追加`}
                disabled={isReadOnly}
                onClick={() => openEventEditor(day.iso)}
                sx={{
                  inset: 0,
                  position: "absolute",
                  zIndex: 0,
                }}
              />
              <Box
                sx={{
                  alignItems: "center",
                  borderRadius: "50%",
                  display: "flex",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  height: 28,
                  minWidth: 28,
                  ml: "auto",
                  p: 0,
                  pointerEvents: "none",
                  position: "relative",
                  width: 28,
                  zIndex: 1,
                }}
              >
                {day.date.getDate()}
              </Box>
              <Stack
                component="ol"
                spacing={0.5}
                sx={{
                  listStyle: "none",
                  m: 0,
                  p: 0,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {(eventsByDate.get(day.iso) ?? []).map((event) => (
                  <Box
                    component="li"
                    key={`${event.date}:${event.time}:${event.title}`}
                  >
                    <Tooltip title={event.title}>
                      <Chip
                        clickable={!isReadOnly}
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
                        onClick={() => {
                          if (!isReadOnly) {
                            setSaveError("");
                            setEventToDelete(event);
                          }
                        }}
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

      <Dialog
        fullWidth
        maxWidth="sm"
        onClose={closeEventEditor}
        open={isEditorOpen}
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent sx={{ pt: 3 }}>
            <Stack spacing={2.5}>
              <TextField
                autoFocus
                fullWidth
                onChange={(event) => setEventTitle(event.target.value)}
                placeholder="タイトルを追加"
                required
                slotProps={{
                  htmlInput: {
                    style: { fontSize: "1.25rem", fontWeight: 500 },
                  },
                }}
                value={eventTitle}
                variant="standard"
              />
              <Divider />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField
                  fullWidth
                  label="日付"
                  onChange={(event) => setDate(event.target.value)}
                  required
                  slotProps={{
                    htmlInput: { max: "9999-12-31", min: "0001-01-01" },
                  }}
                  type="date"
                  value={date}
                />
                <TextField
                  fullWidth
                  label="時刻"
                  onChange={(event) => setTime(event.target.value)}
                  type="time"
                  value={time}
                />
              </Stack>
              <Typography color="text.secondary" variant="caption">
                時刻を指定しない場合は終日の予定として追加されます。
              </Typography>
              {saveError ? <Alert severity="error">{saveError}</Alert> : null}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={isSaving} onClick={closeEventEditor}>
              キャンセル
            </Button>
            <Button disabled={isSaving} type="submit" variant="contained">
              {isSaving ? "保存中..." : "保存"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        fullWidth
        maxWidth="xs"
        onClose={() => {
          if (!isSaving) {
            setEventToDelete(null);
            setSaveError("");
          }
        }}
        open={eventToDelete !== null}
      >
        <DialogContent>
          <Stack spacing={2}>
            <Typography component="h2" variant="h6">
              予定を削除しますか？
            </Typography>
            {eventToDelete ? (
              <Box>
                <Typography sx={{ fontWeight: 600 }}>
                  {eventToDelete.title}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                  {eventToDelete.date}
                  {eventToDelete.time ? ` ${eventToDelete.time}` : " 終日"}
                </Typography>
              </Box>
            ) : null}
            {saveError ? <Alert severity="error">{saveError}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={isSaving}
            onClick={() => {
              setEventToDelete(null);
              setSaveError("");
            }}
          >
            キャンセル
          </Button>
          <Button
            color="error"
            disabled={isSaving}
            onClick={handleDelete}
            variant="contained"
          >
            {isSaving ? "削除中..." : "削除"}
          </Button>
        </DialogActions>
      </Dialog>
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
