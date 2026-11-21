"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, API_URL, clearSession, getUser, type AuthUser } from "../../lib/api";
import { FilePicker, imageProblem, ImagePreview } from "../../lib/image-file";
import { ColorField } from "../../lib/color-field";
import { LanguageSwitch, useI18n } from "../../lib/i18n";
import type { Place } from "../../lib/map-picker";
import { SocialSiteField } from "../../lib/social-sites";
import { formatWorkTime, WEEK_DAYS, workTimeProblem, WorkHoursField, type WorkHours } from "../../lib/work-hours";
import dynamic from "next/dynamic";

const MapPicker = dynamic(() => import("../../lib/map-picker").then((mod) => mod.MapPicker), { ssr: false });

type Cafe = { id: string; name: string; location: string; tableCount: number; hasLogo: boolean; hasImage: boolean };

const emptyHours: WorkHours = { opens: "", closes: "", days: [...WEEK_DAYS] };

const empty = {
  name: "",
  phone: "",
  description: "",
  tableCount: "8",
  themeBackground: "#f6f1ea",
  themeText: "#1c1917",
  themeAccent: "#9a3412",
  socialSite: "",
  socialUrl: "",
};

export default function StaffHome() {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [form, setForm] = useState(empty);
  const [hours, setHours] = useState<WorkHours>(emptyHours);
  const [logo, setLogo] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const current = getUser();
    if (!current) {
      router.replace("/login");
      return;
    }
    if (current.role !== "SUPER_ADMIN" && current.cafeId) {
      router.replace(`/staff/cafes/${current.cafeId}`);
      return;
    }
    setUser(current);
    api<Cafe[]>("/cafes", {}, true).then(setCafes).catch((err: Error) => setError(err.message));
  }, [router]);

  function set<K extends keyof typeof empty>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function createCafe(event: FormEvent) {
    event.preventDefault();
    const problems = [
      !form.name.trim() ? "Name is required" : "",
      imageProblem(logo, "Logo", true),
      imageProblem(image, "Image", true),
      workTimeProblem(hours.opens, hours.closes, hours.days),
    ].filter(Boolean);
    if (problems.length) {
      setError(problems.join("\n"));
      return;
    }
    setError("");
    const body = new FormData();
    body.set("name", form.name);
    body.set("phone", form.phone);
    body.set("location", place?.label ?? "");
    body.set("latitude", place ? String(place.latitude) : "");
    body.set("longitude", place ? String(place.longitude) : "");
    body.set("description", form.description);
    body.set("workTime", formatWorkTime(hours.opens, hours.closes, hours.days));
    body.set("tableCount", form.tableCount);
    body.set("themeBackground", form.themeBackground);
    body.set("themeText", form.themeText);
    body.set("themeAccent", form.themeAccent);
    body.set("socialLinks", JSON.stringify(form.socialSite && form.socialUrl ? [{ label: form.socialSite, url: form.socialUrl }] : []));
    body.set("logo", logo!);
    body.set("image", image!);
    try {
      const cafe = await api<Cafe>("/cafes", { method: "POST", body }, true);
      router.push(`/staff/cafes/${cafe.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the cafe");
    }
  }

  if (!user) return <main className="shell">{error ? errorText(error) : t("loading")}</main>;

  return (
    <main className="shell">
      <div className="topbar">
        <div className="brand">{t("cafes")}</div>
        <div className="row">
          <LanguageSwitch />
          <button className="btn-secondary" onClick={() => { clearSession(); router.push("/login"); }}>{t("signOut")}</button>
        </div>
      </div>
      {error ? <p className="error">{errorText(error)}</p> : null}
      <div className="grid">
        {cafes.map((cafe) => (
          <Link key={cafe.id} className="card cafe-card" href={`/staff/cafes/${cafe.id}`}>
            <div className="cafe-card-media">
              {cafe.hasImage ? (
                <img src={`${API_URL}/cafes/${cafe.id}/image`} alt="" />
              ) : cafe.hasLogo ? (
                <img className="cafe-card-logo-only" src={`${API_URL}/cafes/${cafe.id}/logo`} alt="" />
              ) : (
                <span className="muted">{t("noCoverYet")}</span>
              )}
              {cafe.hasLogo ? <img className="cafe-card-logo" src={`${API_URL}/cafes/${cafe.id}/logo`} alt="" /> : null}
            </div>
            <strong>{cafe.name}</strong>
            <p className="muted">{cafe.location || t("noLocation")} · {t("tablesCount", { n: cafe.tableCount })}</p>
          </Link>
        ))}
      </div>
      <form className="card form-sections" style={{ marginTop: 20, padding: 24 }} onSubmit={createCafe}>
        <h2 style={{ margin: 0 }}>{t("newCafe")}</h2>

        <section className="form-section">
          <div className="form-section-head">
            <h3 className="form-section-title">{t("sectionBasics")}</h3>
          </div>
          <div className="grid">
            <label className="field"><span>{t("name")}</span><input value={form.name} onChange={(e) => set("name", e.target.value)} /></label>
            <label className="field"><span>{t("phone")}</span><input value={form.phone} onChange={(e) => set("phone", e.target.value)} dir="ltr" /></label>
          </div>
          <label className="field"><span>{t("description")}</span><textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} /></label>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h3 className="form-section-title">{t("sectionPlace")}</h3>
          </div>
          <div className="field">
            <span>{t("location")}</span>
            <MapPicker place={place} onChange={setPlace} />
          </div>
          <div className="grid">
            <WorkHoursField value={hours} onChange={setHours} />
            <label className="field"><span>{t("tablesFromOne")}</span><input value={form.tableCount} onChange={(e) => set("tableCount", e.target.value)} dir="ltr" /></label>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h3 className="form-section-title">{t("sectionLook")}</h3>
          </div>
          <div className="grid">
            <div className="field">
              <span>{t("logo")}</span>
              <FilePicker file={logo} onChange={setLogo} />
              <ImagePreview file={logo} />
            </div>
            <div className="field">
              <span>{t("cafeImage")}</span>
              <FilePicker file={image} onChange={setImage} />
              <ImagePreview file={image} className="upload-cover" />
            </div>
          </div>
          <div className="grid">
            <ColorField label={t("background")} value={form.themeBackground} onChange={(value) => set("themeBackground", value)} />
            <ColorField label={t("textColor")} value={form.themeText} onChange={(value) => set("themeText", value)} />
            <ColorField label={t("accent")} value={form.themeAccent} onChange={(value) => set("themeAccent", value)} />
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-head">
            <h3 className="form-section-title">{t("sectionSocial")}</h3>
          </div>
          <div className="grid">
            <SocialSiteField value={form.socialSite} onChange={(value) => set("socialSite", value)} />
            <label className="field"><span>{t("socialUrl")}</span><input value={form.socialUrl} onChange={(e) => set("socialUrl", e.target.value)} dir="ltr" /></label>
          </div>
        </section>

        <div className="form-actions">
          <button className="btn" type="submit">{t("createCafe")}</button>
        </div>
      </form>
    </main>
  );
}
