"use client";

import { useEffect } from "react";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function isField(element: Element): element is Field {
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement;
}

function visibleFields(form: HTMLFormElement): Field[] {
  return Array.from(form.querySelectorAll("input, select, textarea")).filter((element): element is Field => {
    if (!isField(element) || element.disabled || element.tabIndex < 0) return false;
    if (element instanceof HTMLInputElement && ["hidden", "submit", "button", "reset", "image", "file"].includes(element.type)) return false;
    const style = getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

export function FormEnter() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return;
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement) || !target.form) return;
      const fields = visibleFields(target.form);
      const index = fields.indexOf(target);
      const next = index >= 0 ? fields[index + 1] : undefined;
      if (!next) return;
      event.preventDefault();
      next.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  return null;
}
