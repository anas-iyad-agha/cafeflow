"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, API_URL } from "../../../lib/api";
import { LanguageSwitch, useI18n } from "../../../lib/i18n";
import { isSocialSite, SocialIcon, socialSiteKeys } from "../../../lib/social-sites";
import { formatWorkTimeDisplay } from "../../../lib/work-hours";

type Item = {
  id: string;
  name: string;
  description: string;
  hasImage: boolean;
  price: number;
  currentPrice: number;
  discountPercent: number | null;
};
type Menu = {
  cafe: {
    id: string;
    name: string;
    phone: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
    description: string;
    workTime: string;
    hasLogo: boolean;
    hasImage: boolean;
    tableCount: number;
    theme: { background: string; text: string; accent: string };
    socialLinks: { label: string; url: string }[];
  };
  suggestions: Item[];
  categories: { id: string; name: string; description: string; hasImage: boolean; items: Item[] }[];
};

export default function MenuPage() {
  const params = useParams<{ cafeId: string }>();
  const router = useRouter();
  const { t, lang, errorText, itemCount } = useI18n();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [tableNumber, setTableNumber] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Menu>(`/cafes/${params.cafeId}/menu`).then(setMenu).catch((err: Error) => setError(err.message));
  }, [params.cafeId]);

  if (!menu) return <main className="shell">{error ? errorText(error) : t("loadingMenu")}</main>;
  const theme = menu.cafe.theme;
  const cafe = menu.cafe;
  const mapHref =
    cafe.latitude != null && cafe.longitude != null
      ? `https://www.google.com/maps?q=${cafe.latitude},${cafe.longitude}`
      : null;

  function add(id: string) {
    setQty((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
  }

  async function place(event: FormEvent) {
    event.preventDefault();
    setError("");
    const lines = Object.entries(qty).filter(([, count]) => count > 0).map(([itemId, quantity]) => ({ itemId, quantity }));
    const table = Number(tableNumber.trim());
    if (!tableNumber.trim() || !Number.isInteger(table) || table < 1 || table > menu!.cafe.tableCount) {
      setError(`Table number must be from 1 to ${menu!.cafe.tableCount}`);
      return;
    }
    if (!lines.length) {
      setError("An order needs at least one item");
      return;
    }
    try {
      const order = await api<{ id: string }>(`/cafes/${menu!.cafe.id}/orders`, {
        method: "POST",
        body: JSON.stringify({ tableNumber: table, lines }),
      });
      router.push(`/m/${menu!.cafe.id}/receipt/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order");
    }
  }

  const selected = Object.values(qty).reduce((sum, count) => sum + count, 0);

  return (
    <main
      className="menu-public"
      style={{
        background: theme.background,
        color: theme.text,
        ["--accent" as string]: theme.accent,
        ["--accent-ink" as string]: "#fffaf6",
        ["--menu-ink" as string]: theme.text,
        ["--menu-bg" as string]: theme.background,
      }}
    >
      <header className={`menu-public-hero${cafe.hasImage ? " has-cover" : " no-cover"}`}>
        {cafe.hasImage ? (
          <img className="menu-public-cover" src={`${API_URL}/cafes/${cafe.id}/image`} alt="" />
        ) : (
          <div className="menu-public-cover-fallback" aria-hidden />
        )}
        <div className="menu-public-hero-shade" aria-hidden />
        <div className="menu-public-hero-top">
          {cafe.hasLogo ? (
            <img className="menu-public-logo" src={`${API_URL}/cafes/${cafe.id}/logo`} alt="" />
          ) : (
            <span className="menu-public-logo-fallback" aria-hidden>{cafe.name.slice(0, 1)}</span>
          )}
          <LanguageSwitch />
        </div>
        <div className="menu-public-hero-brand">
          <h1>{cafe.name}</h1>
        </div>
      </header>

      <div className="menu-public-body">
        {(() => {
          const metaParts = [
            mapHref ? null : cafe.location || null,
            cafe.phone ? (
              <a key="phone" className="menu-public-phone" href={telHref(cafe.phone)} dir="ltr">
                {cafe.phone}
              </a>
            ) : null,
            cafe.workTime ? formatWorkTimeDisplay(cafe.workTime, t, lang) : null,
            mapHref ? (
              <a key="map" href={mapHref} target="_blank" rel="noreferrer">
                {cafe.location || t("openInMaps")}
              </a>
            ) : null,
          ].filter(Boolean);
          const hasMeta = metaParts.length > 0 || cafe.description || cafe.socialLinks.length > 0;
          if (!hasMeta) return null;
          return (
            <section className="menu-public-meta">
              {metaParts.length > 0 ? (
                <p className="menu-public-meta-line">
                  {metaParts.map((part, index) => (
                    <span key={index}>
                      {index > 0 ? " · " : null}
                      {part}
                    </span>
                  ))}
                </p>
              ) : null}
              {cafe.description ? <p className="menu-public-desc">{cafe.description}</p> : null}
              {cafe.socialLinks.length > 0 ? (
                <div className="menu-public-socials">
                  {cafe.socialLinks.map((link) => (
                    <a key={link.url} className="social-link" href={link.url} target="_blank" rel="noreferrer">
                      {isSocialSite(link.label) ? <SocialIcon site={link.label} /> : null}
                      <span>{isSocialSite(link.label) ? t(socialSiteKeys[link.label]) : link.label}</span>
                    </a>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })()}

        {menu.suggestions.length > 0 ? (
          <section className="menu-public-section">
            <header className="menu-public-section-head">
              <h2>{t("suggestions")}</h2>
            </header>
            <div className="menu-public-grid">
              {menu.suggestions.map((item, index) => (
                <ItemTile
                  key={item.id}
                  cafeId={cafe.id}
                  item={item}
                  count={qty[item.id] ?? 0}
                  onAdd={() => add(item.id)}
                  addLabel={t("add")}
                  index={index}
                />
              ))}
            </div>
          </section>
        ) : null}

        {menu.categories.map((category) => (
          <section key={category.id} className="menu-public-section">
            <header className="menu-public-section-head">
              {category.hasImage ? (
                <img
                  className="menu-public-cat-thumb"
                  src={`${API_URL}/cafes/${cafe.id}/categories/${category.id}/image`}
                  alt=""
                />
              ) : null}
              <div>
                <h2>{category.name}</h2>
                {category.description ? <p>{category.description}</p> : null}
              </div>
            </header>
            <div className="menu-public-grid">
              {category.items.map((item, index) => (
                <ItemTile
                  key={item.id}
                  cafeId={cafe.id}
                  item={item}
                  count={qty[item.id] ?? 0}
                  onAdd={() => add(item.id)}
                  addLabel={t("add")}
                  index={index}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <form className="menu-order-bar" onSubmit={place}>
        <div className="menu-order-bar-inner">
          <label className="menu-order-table">
            <span>{t("yourTable")}</span>
            <input
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              dir="ltr"
              inputMode="numeric"
              required
              placeholder={t("tableRange", { n: cafe.tableCount })}
              aria-label={t("tableRange", { n: cafe.tableCount })}
            />
          </label>
          <div className="menu-order-actions">
            <p className="menu-order-count">{itemCount(selected)}</p>
            {error ? <p className="error menu-order-error">{errorText(error)}</p> : null}
            <button className="btn menu-order-submit" type="submit" style={{ background: theme.accent }}>
              {t("placeOrder")}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}

function telHref(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d+]/g, "");
  return `tel:${digits || trimmed}`;
}

function ItemTile({
  cafeId,
  item,
  count,
  onAdd,
  addLabel,
  index,
}: {
  cafeId: string;
  item: Item;
  count: number;
  onAdd: () => void;
  addLabel: string;
  index: number;
}) {
  return (
    <article className="menu-tile" style={{ ["--tile-delay" as string]: `${Math.min(index, 8) * 40}ms` }}>
      <div className="menu-tile-media">
        {item.hasImage ? (
          <img src={`${API_URL}/cafes/${cafeId}/items/${item.id}/image`} alt="" />
        ) : (
          <div className="menu-tile-placeholder" aria-hidden />
        )}
        {count > 0 ? <span className="menu-tile-qty">{count}</span> : null}
      </div>
      <div className="menu-tile-body">
        <div className="menu-tile-copy">
          <strong>{item.name}</strong>
          {item.description ? <p>{item.description}</p> : null}
        </div>
        <div className="menu-tile-foot">
          <div className={`price menu-tile-price${item.discountPercent ? " has-discount" : ""}`}>
            {item.discountPercent ? <span className="struck">{item.price.toFixed(2)}</span> : null}
            <span className="menu-tile-now">{item.currentPrice.toFixed(2)}</span>
          </div>
          <button className="btn menu-tile-add" type="button" onClick={onAdd} style={{ background: "var(--accent)" }}>
            {addLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
