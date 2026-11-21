"use client";

import { useEffect, useState } from "react";
import { useI18n } from "./i18n";

function validHex(value: string): string | null {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : null;
}

type Props = {
  label: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

export function ColorField({ label, name, value, defaultValue = "#f4efe6", onChange }: Props) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(defaultValue);
  const current = value ?? draft;
  const [swatch, setSwatch] = useState(() => validHex(value ?? defaultValue) ?? "#f4efe6");
  const picker = validHex(current) ?? swatch;

  useEffect(() => {
    if (value !== undefined) return;
    setDraft(defaultValue);
    const parsed = validHex(defaultValue);
    if (parsed) setSwatch(parsed);
  }, [defaultValue, value]);

  function update(next: string) {
    const parsed = validHex(next);
    if (parsed) setSwatch(parsed);
    if (value === undefined) setDraft(next);
    onChange?.(next);
  }

  return (
    <label className="field">
      <span>{label}</span>
      <span className="color-field">
        <input name={name} value={current} onChange={(event) => update(event.target.value)} dir="ltr" spellCheck={false} autoComplete="off" />
        <input
          type="color"
          className="color-picker"
          value={picker}
          onChange={(event) => update(event.target.value)}
          aria-label={t("pickColor", { label })}
          title={t("pickColor", { label })}
        />
      </span>
    </label>
  );
}
