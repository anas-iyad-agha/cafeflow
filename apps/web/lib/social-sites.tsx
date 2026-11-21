"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFacebook,
  faInstagram,
  faSnapchat,
  faTiktok,
  faWhatsapp,
  faXTwitter,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useI18n } from "./i18n";

export const SOCIAL_SITES = [
  "Instagram",
  "Facebook",
  "X",
  "TikTok",
  "YouTube",
  "Snapchat",
  "WhatsApp",
] as const;

export type SocialSite = (typeof SOCIAL_SITES)[number];

export const socialSiteKeys = {
  Instagram: "socialInstagram",
  Facebook: "socialFacebook",
  X: "socialX",
  TikTok: "socialTikTok",
  YouTube: "socialYouTube",
  Snapchat: "socialSnapchat",
  WhatsApp: "socialWhatsApp",
} as const;

const socialIcons: Record<SocialSite, { icon: IconDefinition; color: string }> = {
  Instagram: { icon: faInstagram, color: "#E4405F" },
  Facebook: { icon: faFacebook, color: "#1877F2" },
  X: { icon: faXTwitter, color: "#111111" },
  TikTok: { icon: faTiktok, color: "#111111" },
  YouTube: { icon: faYoutube, color: "#FF0000" },
  Snapchat: { icon: faSnapchat, color: "#FFFC00" },
  WhatsApp: { icon: faWhatsapp, color: "#25D366" },
};

export function isSocialSite(value: string): value is SocialSite {
  return (SOCIAL_SITES as readonly string[]).includes(value);
}

export function SocialIcon({ site }: { site: SocialSite }) {
  const brand = socialIcons[site];
  return (
    <FontAwesomeIcon
      icon={brand.icon}
      className="social-icon"
      style={{ color: brand.color }}
      aria-hidden
    />
  );
}

export function SocialSiteField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = isSocialSite(value) ? value : null;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="field" ref={root}>
      <span>{t("socialSite")}</span>
      <button
        type="button"
        className="social-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {selected ? (
          <>
            <SocialIcon site={selected} />
            <span>{t(socialSiteKeys[selected])}</span>
          </>
        ) : (
          <span className="muted">{t("chooseSocialSite")}</span>
        )}
      </button>
      {open ? (
        <ul className="social-menu" role="listbox">
          {SOCIAL_SITES.map((site) => (
            <li key={site}>
              <button
                type="button"
                className={site === selected ? "social-option is-selected" : "social-option"}
                role="option"
                aria-selected={site === selected}
                onClick={() => {
                  onChange(site);
                  setOpen(false);
                }}
              >
                <SocialIcon site={site} />
                <span>{t(socialSiteKeys[site])}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
