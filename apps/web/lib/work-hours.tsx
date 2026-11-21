"use client";

import { useState } from "react";
import { useI18n, type MessageKey } from "./i18n";

export const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

const ALL_DAYS: WeekDay[] = [...WEEK_DAYS];
const RANGE = /(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})\s*$/;
const dayKeys: Record<WeekDay, MessageKey> = {
  Sun: "daySun",
  Mon: "dayMon",
  Tue: "dayTue",
  Wed: "dayWed",
  Thu: "dayThu",
  Fri: "dayFri",
  Sat: "daySat",
};

export type WorkHours = { opens: string; closes: string; days: WeekDay[] };

function toClock(value: string): string {
  const [hours, minutes] = value.split(":");
  return `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}`;
}

export function isWeekDay(value: string): value is WeekDay {
  return (WEEK_DAYS as readonly string[]).includes(value);
}

function sortDays(days: WeekDay[]): WeekDay[] {
  return WEEK_DAYS.filter((day) => days.includes(day));
}

function contiguousLabel(days: WeekDay[]): string | null {
  if (days.length < 2) return null;
  const indexes = days.map((day) => WEEK_DAYS.indexOf(day));
  for (let i = 1; i < indexes.length; i += 1) {
    if (indexes[i] !== indexes[0] + i) return null;
  }
  return `${days[0]}–${days[days.length - 1]}`;
}

function formatDayPart(days: WeekDay[]): string {
  const ordered = sortDays(days);
  if (ordered.length === WEEK_DAYS.length) return "Daily";
  return contiguousLabel(ordered) ?? ordered.join(", ");
}

export function parseWorkTime(value: string): WorkHours {
  const trimmed = value.trim();
  if (!trimmed) return { opens: "", closes: "", days: [...ALL_DAYS] };
  const match = trimmed.match(RANGE);
  if (!match) return { opens: "", closes: "", days: [...ALL_DAYS] };
  const opens = toClock(match[1]);
  const closes = toClock(match[2]);
  const prefix = trimmed.slice(0, match.index).trim().replace(/,$/, "");
  if (!prefix || /^daily$/i.test(prefix)) return { opens, closes, days: [...ALL_DAYS] };

  const days: WeekDay[] = [];
  if (prefix.includes("–") || prefix.includes("-") || prefix.includes("—")) {
    const [startRaw, endRaw] = prefix.split(/\s*[–—-]\s*/);
    const start = WEEK_DAYS.indexOf(startRaw as WeekDay);
    const end = WEEK_DAYS.indexOf(endRaw as WeekDay);
    if (start >= 0 && end >= start) {
      for (let i = start; i <= end; i += 1) days.push(WEEK_DAYS[i]);
    }
  } else {
    for (const part of prefix.split(/\s*,\s*/)) {
      if (isWeekDay(part)) days.push(part);
    }
  }
  return { opens, closes, days: days.length ? sortDays(days) : [...ALL_DAYS] };
}

export function formatWorkTime(opens: string, closes: string, days: WeekDay[] = ALL_DAYS): string {
  if (!opens || !closes || !days.length) return "";
  return `${formatDayPart(sortDays(days))} ${opens}–${closes}`;
}

export function workTimeProblem(opens: string, closes: string, days: WeekDay[] = ALL_DAYS): string {
  if (!opens && !closes) return "";
  if (!opens || !closes) return "Open and close times are both required";
  if (!days.length) return "Choose at least one work day";
  return "";
}

export function workDaysLabel(days: WeekDay[], t: (key: MessageKey) => string, lang: "en" | "ar" = "en"): string {
  const ordered = sortDays(days);
  if (ordered.length === WEEK_DAYS.length) return t("workDaily");
  const contiguous = contiguousLabel(ordered);
  if (contiguous) {
    const [start, end] = contiguous.split("–") as [WeekDay, WeekDay];
    return `${t(dayKeys[start])}–${t(dayKeys[end])}`;
  }
  return ordered.map((day) => t(dayKeys[day])).join(lang === "ar" ? "، " : ", ");
}

export function formatWorkTimeDisplay(value: string, t: (key: MessageKey) => string, lang: "en" | "ar" = "en"): string {
  const parsed = parseWorkTime(value);
  if (!parsed.opens || !parsed.closes) return value;
  return `${workDaysLabel(parsed.days, t, lang)} ${parsed.opens}–${parsed.closes}`;
}

type Props = {
  name?: string;
  value?: WorkHours;
  defaultValue?: string;
  onChange?: (value: WorkHours) => void;
};

export function WorkHoursField({ name, value, defaultValue = "", onChange }: Props) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<WorkHours>(() => value ?? parseWorkTime(defaultValue));
  const current = value ?? draft;

  function update(next: WorkHours) {
    const normalized = { ...next, days: sortDays(next.days) };
    if (value === undefined) setDraft(normalized);
    onChange?.(normalized);
  }

  function toggleDay(day: WeekDay) {
    const selected = current.days.includes(day)
      ? current.days.filter((item) => item !== day)
      : [...current.days, day];
    update({ ...current, days: selected });
  }

  return (
    <div className="field">
      <span>{t("workTime")}</span>
      <div className="work-hours">
        <label className="work-hours-part">
          <span>{t("opensAt")}</span>
          <input
            type="time"
            name={name ? "workOpens" : undefined}
            value={current.opens}
            onChange={(event) => update({ ...current, opens: event.target.value })}
            dir="ltr"
          />
        </label>
        <span className="work-hours-to" aria-hidden="true">→</span>
        <label className="work-hours-part">
          <span>{t("closesAt")}</span>
          <input
            type="time"
            name={name ? "workCloses" : undefined}
            value={current.closes}
            onChange={(event) => update({ ...current, closes: event.target.value })}
            dir="ltr"
          />
        </label>
      </div>
      {name ? <input type="hidden" name="workDays" value={current.days.join(",")} /> : null}
      <div className="work-days" role="group" aria-label={t("workDays")}>
        <span className="work-days-label">{t("workDays")}</span>
        <div className="work-day-chips">
          {WEEK_DAYS.map((day) => {
            const active = current.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                className={active ? "work-day-chip is-active" : "work-day-chip"}
                aria-pressed={active}
                onClick={() => toggleDay(day)}
              >
                {t(dayKeys[day])}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
