"use client";

import Link from "next/link";
import { LanguageSwitch, useI18n } from "../lib/i18n";

const steps = [
  { image: "/home/cafe-latte.jpg", title: "step1Title", text: "step1Text", alt: "step1Alt" },
  { image: "/home/cafe-table.jpg", title: "step2Title", text: "step2Text", alt: "step2Alt" },
  { image: "/home/cafe-counter.jpg", title: "step3Title", text: "step3Text", alt: "step3Alt" },
] as const;

export default function HomePage() {
  const { t } = useI18n();
  return (
    <main className="shell home">
      <header className="topbar">
        <div className="brand">Cafe Flow</div>
        <div className="row">
          <LanguageSwitch />
          <Link className="btn" href="/login">{t("staffSignIn")}</Link>
        </div>
      </header>

      <section className="home-hero">
        <div className="stack">
          <p className="eyebrow">{t("tableService")}</p>
          <h1>{t("heroTitle")}</h1>
          <p className="lead">{t("heroLead")}</p>
          <div className="row">
            <a className="btn" href="#visit">{t("howVisit")}</a>
            <Link className="btn-secondary" href="/login">{t("iWorkHere")}</Link>
          </div>
        </div>
        <img src="/home/cafe-hero.jpg" alt={t("heroAlt")} />
      </section>

      <section id="visit" className="home-steps">
        <h2>{t("howVisit")}</h2>
        <div className="home-step-grid">
          {steps.map((step, index) => (
            <article key={step.title} className="card stack">
              <img src={step.image} alt={t(step.alt)} />
              <p className="eyebrow">{t("step", { n: index + 1 })}</p>
              <h3>{t(step.title)}</h3>
              <p className="muted">{t(step.text)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-staff card">
        <div className="stack">
          <h2>{t("forStaff")}</h2>
          <p className="muted">{t("forStaffText")}</p>
          <Link className="btn" href="/login">{t("staffSignIn")}</Link>
        </div>
      </section>
    </main>
  );
}
