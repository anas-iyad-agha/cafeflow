"use client";

import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "./icons";
import { useI18n } from "./i18n";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function PasswordInput(props: Props) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  const label = shown ? t("hidePassword") : t("showPassword");
  return (
    <div className="password-field" dir="ltr">
      <input {...props} type={shown ? "text" : "password"} />
      <button type="button" className="password-toggle" aria-pressed={shown} aria-label={label} onClick={() => setShown((value) => !value)}>
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}
