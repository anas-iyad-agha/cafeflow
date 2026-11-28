"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, API_URL, clearSession, getUser, type AuthUser } from "../../../../lib/api";
import { chosenFile, FilePicker, imageProblem, ImagePreview } from "../../../../lib/image-file";
import { ColorField } from "../../../../lib/color-field";
import { LanguageSwitch, useI18n } from "../../../../lib/i18n";
import { PasswordInput } from "../../../../lib/password-input";
import { ConfirmDialog } from "../../../../lib/confirm-dialog";
import type { Place } from "../../../../lib/map-picker";
import { isSocialSite, SocialSiteField } from "../../../../lib/social-sites";
import { formatWorkTime, formatWorkTimeDisplay, isWeekDay, workTimeProblem, WorkHoursField, type WeekDay } from "../../../../lib/work-hours";
import dynamic from "next/dynamic";

const MapPicker = dynamic(() => import("../../../../lib/map-picker").then((mod) => mod.MapPicker), { ssr: false });

type Item = { id: string; name: string; description: string; hasImage: boolean; price: number; currentPrice: number; discountPercent: number | null; categoryId: string };
type Category = { id: string; name: string; description: string; hasImage: boolean; discountPercent: number | null; items: Item[] };
type Menu = { cafe: { id: string; tableCount: number }; suggestions: Item[]; categories: Category[] };
type Cafe = {
  id: string; name: string; phone: string; location: string; latitude: number | null; longitude: number | null; description: string; workTime: string; hasLogo: boolean; hasImage: boolean;
  tableCount: number; themeBackground: string; themeText: string; themeAccent: string;
  socialLinks: { label: string; url: string }[];
  staff: { id: string; username: string; role: string }[];
};
type Order = {
  id: string; tableNumber: number; placedAt: string; status: string; total: number;
  lines: { id: string; menuItemId: string | null; itemName: string; quantity: number; unitPrice: number }[];
};

export default function CafeDesk() {
  const params = useParams<{ cafeId: string }>();
  const router = useRouter();
  const { t, lang, errorText, statusLabel, roleLabel, formatWhen } = useI18n();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState("orders");
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [category, setCategory] = useState({ name: "", description: "", discountPercent: "" });
  const [categoryImage, setCategoryImage] = useState<File | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState({ name: "", description: "", discountPercent: "" });
  const [editCategoryImage, setEditCategoryImage] = useState<File | null>(null);
  const [item, setItem] = useState({ name: "", description: "", price: "", discountPercent: "", categoryId: "" });
  const [itemImage, setItemImage] = useState<File | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItem, setEditItem] = useState({ name: "", description: "", price: "", discountPercent: "", categoryId: "" });
  const [editItemImage, setEditItemImage] = useState<File | null>(null);
  const [staff, setStaff] = useState({ username: "", password: "", role: "CASHIER" });
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editStaff, setEditStaff] = useState({ username: "", password: "", role: "CASHIER" });
  const [picked, setPicked] = useState<string[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [place, setPlace] = useState<Place | null | undefined>(undefined);
  const [socialSite, setSocialSite] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [pictures, setPictures] = useState(0);
  const [confirmAction, setConfirmAction] = useState<null | (
    | { kind: "finish"; orderId: string; tableNumber: number }
    | { kind: "cancel"; orderId: string; tableNumber: number }
    | { kind: "deleteStaff"; staffId: string; username: string }
  )>(null);

  const canEditMenu = user?.role === "SUPER_ADMIN" || user?.role === "CAFE_ADMIN";
  const canChangeOrders = user?.role === "SUPER_ADMIN" || user?.role === "CASHIER";
  const canEditCafe = user?.role === "SUPER_ADMIN";

  async function load(current: AuthUser) {
    const [nextCafe, nextMenu, nextOrders] = await Promise.all([
      api<Cafe>(`/cafes/${params.cafeId}`, {}, true),
      api<Menu>(`/cafes/${params.cafeId}/menu`),
      api<Order[]>(`/cafes/${params.cafeId}/orders`, {}, true),
    ]);
    setCafe(nextCafe);
    setMenu(nextMenu);
    setOrders(nextOrders);
    setPicked(nextMenu.suggestions.map((entry) => entry.id));
    const link = nextCafe.socialLinks[0];
    setSocialSite(link && isSocialSite(link.label) ? link.label : "");
    setSocialUrl(link?.url ?? "");
    setPlace(undefined);
    if (!item.categoryId && nextMenu.categories[0]) setItem((form) => ({ ...form, categoryId: nextMenu.categories[0].id }));
    if (current.role === "CASHIER") setTab("orders");
  }

  useEffect(() => {
    const current = getUser();
    if (!current) {
      router.replace("/login");
      return;
    }
    setUser(current);
    load(current).catch((err: Error) => setError(err.message));
  }, [params.cafeId, router]);

  if (!user || !cafe || !menu) return <main className="shell">{error ? errorText(error) : t("loadingCafe")}</main>;

  const menuUrl = typeof window === "undefined" ? "" : `${window.location.origin}/m/${cafe.id}`;
  const allItems = menu.categories.flatMap((categoryRow) => categoryRow.items);

  async function run(action: () => Promise<void>) {
    setError("");
    try { await action(); await load(user!); }
    catch (err) { setError(err instanceof Error ? err.message : "Request failed"); }
  }

  return (
    <main className="shell">
      <div className="topbar">
        <div>
          <Link href="/staff" className="brand">{cafe.name}</Link>
          <p className="muted">{user.username} · {roleLabel(user.role)}</p>
        </div>
        <div className="row">
          <LanguageSwitch />
          <button className="btn-secondary" onClick={() => { clearSession(); router.push("/login"); }}>{t("signOut")}</button>
        </div>
      </div>
      <div className="tabs">
        {canEditMenu ? <Tab id="menu" tab={tab} setTab={setTab}>{t("menu")}</Tab> : null}
        {canEditMenu ? <Tab id="suggestions" tab={tab} setTab={setTab}>{t("suggestions")}</Tab> : null}
        <Tab id="orders" tab={tab} setTab={setTab}>{t("orders")}</Tab>
        {canEditMenu ? <Tab id="team" tab={tab} setTab={setTab}>{t("team")}</Tab> : null}
        <Tab id="cafe" tab={tab} setTab={setTab}>{t("page")}</Tab>
      </div>
      {error ? <p className="error">{errorText(error)}</p> : null}

      {tab === "menu" && canEditMenu ? (
        <div className="menu-editor">
          <div className="menu-forms">
            <form className="card menu-form" onSubmit={(event) => {
              event.preventDefault();
              const problems = [
                !category.name.trim() ? "Name is required" : "",
                imageProblem(categoryImage, "Image", true),
              ].filter(Boolean);
              if (problems.length) { setError(problems.join("\n")); return; }
              const body = new FormData();
              body.set("name", category.name);
              body.set("description", category.description);
              body.set("discountPercent", category.discountPercent || "");
              body.set("image", categoryImage!);
              void run(() => api(`/cafes/${cafe.id}/categories`, { method: "POST", body }, true).then(() => {
                setCategory({ name: "", description: "", discountPercent: "" });
                setCategoryImage(null);
              }));
            }}>
              <header className="menu-form-head">
                <h2>{t("category")}</h2>
                <p className="muted">{t("categoryLead")}</p>
              </header>
              <div className="menu-form-body">
                <label className="field"><span>{t("name")}</span><input value={category.name} onChange={(e) => setCategory({ ...category, name: e.target.value })} /></label>
                <label className="field"><span>{t("description")}</span><textarea value={category.description} onChange={(e) => setCategory({ ...category, description: e.target.value })} rows={3} /></label>
                <div className="field">
                  <span>{t("cafeImage")}</span>
                  <FilePicker file={categoryImage} onChange={setCategoryImage} />
                  <ImagePreview file={categoryImage} />
                </div>
                <label className="field"><span>{t("discount")}</span><input value={category.discountPercent} onChange={(e) => setCategory({ ...category, discountPercent: e.target.value })} dir="ltr" /></label>
              </div>
              <div className="form-actions">
                <button className="btn" type="submit">{t("addCategory")}</button>
              </div>
            </form>

            <form className="card menu-form" onSubmit={(event: FormEvent) => {
              event.preventDefault();
              const problems = [
                !item.name.trim() ? "Name is required" : "",
                imageProblem(itemImage, "Image", true),
              ].filter(Boolean);
              if (problems.length) { setError(problems.join("\n")); return; }
              const body = new FormData();
              body.set("name", item.name);
              body.set("description", item.description);
              body.set("categoryId", item.categoryId);
              body.set("price", item.price);
              body.set("discountPercent", item.discountPercent || "");
              body.set("image", itemImage!);
              void run(() => api(`/cafes/${cafe.id}/items`, { method: "POST", body }, true).then(() => {
                setItem({ ...item, name: "", description: "", price: "", discountPercent: "" });
                setItemImage(null);
              }));
            }}>
              <header className="menu-form-head">
                <h2>{t("item")}</h2>
                <p className="muted">{t("itemLead")}</p>
              </header>
              <div className="menu-form-body">
                <label className="field"><span>{t("name")}</span><input value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} /></label>
                <label className="field"><span>{t("category")}</span>
                  <select value={item.categoryId} onChange={(e) => setItem({ ...item, categoryId: e.target.value })}>
                    {menu.categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                  </select>
                </label>
                <label className="field"><span>{t("description")}</span><textarea value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} rows={3} /></label>
                <div className="grid">
                  <label className="field"><span>{t("price")}</span><input value={item.price} onChange={(e) => setItem({ ...item, price: e.target.value })} dir="ltr" /></label>
                  <label className="field"><span>{t("discount")}</span><input value={item.discountPercent} onChange={(e) => setItem({ ...item, discountPercent: e.target.value })} dir="ltr" /></label>
                </div>
                <div className="field">
                  <span>{t("cafeImage")}</span>
                  <FilePicker file={itemImage} onChange={setItemImage} />
                  <ImagePreview file={itemImage} />
                </div>
              </div>
              <div className="form-actions">
                <button className="btn" type="submit">{t("addItem")}</button>
              </div>
            </form>
          </div>

          <section className="menu-catalog">
            <h3 className="menu-catalog-title">{t("menuList")}</h3>
            {menu.categories.length === 0 ? (
              <p className="card muted menu-empty">{t("menuEmpty")}</p>
            ) : menu.categories.map((row) => {
              const editingCategory = editingCategoryId === row.id;
              return (
              <section key={row.id} className="card menu-category">
                <div className={`menu-category-head${editingCategory ? " is-editing" : ""}`}>
                  <div className="menu-category-meta">
                    {row.hasImage ? <img className="thumb" src={`${API_URL}/cafes/${cafe.id}/categories/${row.id}/image`} alt="" /> : <div className="thumb" />}
                    <div>
                      <strong>{row.name}</strong>
                      {row.description ? <p className="muted" style={{ margin: "2px 0 0" }}>{row.description}</p> : null}
                    </div>
                  </div>
                  <div className="menu-item-actions">
                    {!editingCategory ? (
                      <button
                        className="btn-secondary"
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(row.id);
                          setEditCategory({
                            name: row.name,
                            description: row.description,
                            discountPercent: row.discountPercent != null ? String(row.discountPercent) : "",
                          });
                          setEditCategoryImage(null);
                          setError("");
                        }}
                      >
                        {t("edit")}
                      </button>
                    ) : null}
                    <button className="btn-danger" type="button" onClick={() => void run(() => api(`/cafes/${cafe.id}/categories/${row.id}`, { method: "DELETE" }, true).then(() => {
                      if (editingCategoryId === row.id) {
                        setEditingCategoryId(null);
                        setEditCategoryImage(null);
                      }
                    }))}>{t("delete")}</button>
                  </div>
                  {editingCategory ? (
                    <form
                      className="menu-item-edit"
                      onSubmit={(event: FormEvent) => {
                        event.preventDefault();
                        const problems = [
                          !editCategory.name.trim() ? "Name is required" : "",
                          imageProblem(editCategoryImage, "Image", !row.hasImage),
                        ].filter(Boolean);
                        if (problems.length) { setError(problems.join("\n")); return; }
                        const body = new FormData();
                        body.set("name", editCategory.name);
                        body.set("description", editCategory.description);
                        body.set("discountPercent", editCategory.discountPercent || "");
                        if (editCategoryImage) body.set("image", editCategoryImage);
                        void run(() => api(`/cafes/${cafe.id}/categories/${row.id}`, { method: "PATCH", body }, true).then(() => {
                          setEditingCategoryId(null);
                          setEditCategoryImage(null);
                        }));
                      }}
                    >
                      <label className="field"><span>{t("name")}</span><input value={editCategory.name} onChange={(e) => setEditCategory({ ...editCategory, name: e.target.value })} /></label>
                      <label className="field"><span>{t("description")}</span><textarea value={editCategory.description} onChange={(e) => setEditCategory({ ...editCategory, description: e.target.value })} rows={3} /></label>
                      <div className="field">
                        <span>{t("cafeImage")}</span>
                        {row.hasImage && !editCategoryImage ? (
                          <img className="thumb menu-item-edit-preview" src={`${API_URL}/cafes/${cafe.id}/categories/${row.id}/image`} alt="" />
                        ) : null}
                        <FilePicker file={editCategoryImage} onChange={setEditCategoryImage} />
                        <ImagePreview file={editCategoryImage} />
                      </div>
                      <label className="field"><span>{t("discount")}</span><input value={editCategory.discountPercent} onChange={(e) => setEditCategory({ ...editCategory, discountPercent: e.target.value })} dir="ltr" /></label>
                      <div className="form-actions">
                        <button className="btn" type="submit">{t("saveCategory")}</button>
                        <button
                          className="btn-secondary"
                          type="button"
                          onClick={() => {
                            setEditingCategoryId(null);
                            setEditCategoryImage(null);
                            setError("");
                          }}
                        >
                          {t("cancel")}
                        </button>
                      </div>
                    </form>
                  ) : null}
                </div>
                {row.items.length === 0 ? (
                  <p className="muted menu-empty">{t("noItemsInCategory")}</p>
                ) : row.items.map((entry) => {
                  const editing = editingItemId === entry.id;
                  return (
                  <div key={entry.id} className={`menu-item-row${editing ? " is-editing" : ""}`}>
                    <div className="menu-item-main">
                      {entry.hasImage ? <img className="thumb" src={`${API_URL}/cafes/${cafe.id}/items/${entry.id}/image`} alt="" /> : <div className="thumb" />}
                      <div className="menu-item-copy">
                        <strong>{entry.name}</strong>
                        <span className="muted">
                          {entry.currentPrice.toFixed(2)}
                          {entry.discountPercent ? ` · ${entry.discountPercent}%` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="menu-item-actions">
                      {!editing ? (
                        <button
                          className="btn-secondary"
                          type="button"
                          onClick={() => {
                            setEditingItemId(entry.id);
                            setEditItem({
                              name: entry.name,
                              description: entry.description,
                              price: String(entry.price),
                              discountPercent: entry.discountPercent != null ? String(entry.discountPercent) : "",
                              categoryId: entry.categoryId,
                            });
                            setEditItemImage(null);
                            setError("");
                          }}
                        >
                          {t("edit")}
                        </button>
                      ) : null}
                      <button className="btn-danger" type="button" onClick={() => void run(() => api(`/cafes/${cafe.id}/items/${entry.id}`, { method: "DELETE" }, true).then(() => {
                        if (editingItemId === entry.id) {
                          setEditingItemId(null);
                          setEditItemImage(null);
                        }
                      }))}>{t("delete")}</button>
                    </div>
                    {editing ? (
                      <form
                        className="menu-item-edit"
                        onSubmit={(event: FormEvent) => {
                          event.preventDefault();
                          const problems = [
                            !editItem.name.trim() ? "Name is required" : "",
                            imageProblem(editItemImage, "Image", !entry.hasImage),
                          ].filter(Boolean);
                          if (problems.length) { setError(problems.join("\n")); return; }
                          const body = new FormData();
                          body.set("name", editItem.name);
                          body.set("description", editItem.description);
                          body.set("categoryId", editItem.categoryId);
                          body.set("price", editItem.price);
                          body.set("discountPercent", editItem.discountPercent || "");
                          if (editItemImage) body.set("image", editItemImage);
                          void run(() => api(`/cafes/${cafe.id}/items/${entry.id}`, { method: "PATCH", body }, true).then(() => {
                            setEditingItemId(null);
                            setEditItemImage(null);
                          }));
                        }}
                      >
                        <label className="field"><span>{t("name")}</span><input value={editItem.name} onChange={(e) => setEditItem({ ...editItem, name: e.target.value })} /></label>
                        <label className="field"><span>{t("category")}</span>
                          <select value={editItem.categoryId} onChange={(e) => setEditItem({ ...editItem, categoryId: e.target.value })}>
                            {menu.categories.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
                          </select>
                        </label>
                        <label className="field"><span>{t("description")}</span><textarea value={editItem.description} onChange={(e) => setEditItem({ ...editItem, description: e.target.value })} rows={3} /></label>
                        <div className="grid">
                          <label className="field"><span>{t("price")}</span><input value={editItem.price} onChange={(e) => setEditItem({ ...editItem, price: e.target.value })} dir="ltr" /></label>
                          <label className="field"><span>{t("discount")}</span><input value={editItem.discountPercent} onChange={(e) => setEditItem({ ...editItem, discountPercent: e.target.value })} dir="ltr" /></label>
                        </div>
                        <div className="field">
                          <span>{t("cafeImage")}</span>
                          {entry.hasImage && !editItemImage ? (
                            <img className="thumb menu-item-edit-preview" src={`${API_URL}/cafes/${cafe.id}/items/${entry.id}/image`} alt="" />
                          ) : null}
                          <FilePicker file={editItemImage} onChange={setEditItemImage} />
                          <ImagePreview file={editItemImage} />
                        </div>
                        <div className="form-actions">
                          <button className="btn" type="submit">{t("saveItem")}</button>
                          <button
                            className="btn-secondary"
                            type="button"
                            onClick={() => {
                              setEditingItemId(null);
                              setEditItemImage(null);
                              setError("");
                            }}
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                  );
                })}
              </section>
              );
            })}
          </section>
        </div>
      ) : null}

      {tab === "suggestions" && canEditMenu ? (
        <form
          className="card suggestions-panel"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => api(`/cafes/${cafe.id}/suggestions`, { method: "PUT", body: JSON.stringify({ itemIds: picked }) }, true));
          }}
        >
          <header className="suggestions-head">
            <div>
              <h2>{t("suggestions")}</h2>
              <p className="muted">{t("suggestionsLead")}</p>
            </div>
            <span className="suggestions-count">{t("suggestionsPicked", { n: picked.length })}</span>
          </header>

          {allItems.length === 0 ? (
            <p className="muted menu-empty">{t("suggestionsEmpty")}</p>
          ) : (
            <div className="stack" style={{ gap: 18 }}>
              {menu.categories.map((row) => (
                <section key={row.id} className="suggestion-group">
                  <h3 className="suggestion-group-title">{row.name}</h3>
                  <div className="suggestions-grid">
                    {row.items.map((entry) => {
                      const active = picked.includes(entry.id);
                      return (
                        <label key={entry.id} className={active ? "suggestion-card is-picked" : "suggestion-card"}>
                          {entry.hasImage ? (
                            <img className="thumb" src={`${API_URL}/cafes/${cafe.id}/items/${entry.id}/image`} alt="" />
                          ) : (
                            <div className="thumb" />
                          )}
                          <span className="suggestion-copy">
                            <strong>{entry.name}</strong>
                            <span className="muted">{entry.currentPrice.toFixed(2)}</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => setPicked((current) => (
                              e.target.checked ? [...current, entry.id] : current.filter((id) => id !== entry.id)
                            ))}
                          />
                        </label>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div className="form-actions">
            <button className="btn" type="submit" disabled={allItems.length === 0}>{t("saveSuggestions")}</button>
          </div>
        </form>
      ) : null}

      {tab === "orders" ? (
        <div className="stack">
          {orders.length === 0 ? <p className="muted">{t("noOrders")}</p> : null}
          {orders.map((order) => (
            <article key={order.id} className="card stack">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>{t("table", { n: order.tableNumber })}</strong>
                <span>{statusLabel(order.status)} · {formatWhen(order.placedAt)}</span>
              </div>
              {order.lines.map((line) => (
                <div key={line.id} className="row" style={{ justifyContent: "space-between" }}>
                  <span>{line.quantity} × {line.itemName}</span>
                  <span className="price">{line.unitPrice.toFixed(2)}</span>
                </div>
              ))}
              <strong>{t("total", { n: order.total.toFixed(2) })}</strong>
              {canChangeOrders && order.status !== "CANCELED" && order.status !== "DONE" ? (
                <div className="form-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => setConfirmAction({ orderId: order.id, tableNumber: order.tableNumber, kind: "finish" })}
                  >
                    {t("markFinished")}
                  </button>
                  <button
                    className="btn-danger"
                    type="button"
                    onClick={() => setConfirmAction({ orderId: order.id, tableNumber: order.tableNumber, kind: "cancel" })}
                  >
                    {t("markCanceled")}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {tab === "team" && canEditMenu ? (
        <div className="grid">
          <section className="card menu-category">
            {cafe.staff.length === 0 ? (
              <p className="muted menu-empty">{t("noStaff")}</p>
            ) : cafe.staff.map((person) => {
              const editing = editingStaffId === person.id;
              const canManage = person.id !== user.id
                && person.role !== "SUPER_ADMIN"
                && (canEditCafe || person.role === "CASHIER");
              return (
                <div key={person.id} className={`menu-item-row${editing ? " is-editing" : ""}`}>
                  <div className="menu-item-copy">
                    <strong>{person.username}</strong>
                    <span className="muted">{roleLabel(person.role)}</span>
                  </div>
                  {canManage ? (
                    <div className="menu-item-actions">
                      {!editing ? (
                        <button
                          className="btn-secondary"
                          type="button"
                          onClick={() => {
                            setEditingStaffId(person.id);
                            setEditStaff({ username: person.username, password: "", role: person.role === "CAFE_ADMIN" ? "CAFE_ADMIN" : "CASHIER" });
                            setError("");
                          }}
                        >
                          {t("edit")}
                        </button>
                      ) : null}
                      <button
                        className="btn-danger"
                        type="button"
                        onClick={() => setConfirmAction({ kind: "deleteStaff", staffId: person.id, username: person.username })}
                      >
                        {t("delete")}
                      </button>
                    </div>
                  ) : <span />}
                  {editing ? (
                    <form
                      className="menu-item-edit"
                      onSubmit={(event: FormEvent) => {
                        event.preventDefault();
                        if (!editStaff.username.trim()) { setError("Username is required"); return; }
                        void run(() => api(`/cafes/${cafe.id}/staff/${person.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({
                            username: editStaff.username,
                            role: canEditCafe ? editStaff.role : "CASHIER",
                            password: editStaff.password,
                          }),
                        }, true).then(() => {
                          setEditingStaffId(null);
                          setEditStaff({ username: "", password: "", role: "CASHIER" });
                        }));
                      }}
                    >
                      <label className="field"><span>{t("username")}</span><input value={editStaff.username} onChange={(e) => setEditStaff({ ...editStaff, username: e.target.value })} dir="ltr" /></label>
                      {canEditCafe ? (
                        <label className="field"><span>{t("role")}</span>
                          <select value={editStaff.role} onChange={(e) => setEditStaff({ ...editStaff, role: e.target.value })}>
                            <option value="CASHIER">{t("roleCashier")}</option>
                            <option value="CAFE_ADMIN">{t("roleCafeAdmin")}</option>
                          </select>
                        </label>
                      ) : null}
                      <label className="field">
                        <span>{t("newPassword")}</span>
                        <PasswordInput value={editStaff.password} onChange={(e) => setEditStaff({ ...editStaff, password: e.target.value })} />
                        <span className="muted">{t("passwordKeep")}</span>
                      </label>
                      <div className="form-actions">
                        <button className="btn-secondary" type="button" onClick={() => { setEditingStaffId(null); setError(""); }}>{t("cancel")}</button>
                        <button className="btn" type="submit">{t("saveAccount")}</button>
                      </div>
                    </form>
                  ) : null}
                </div>
              );
            })}
          </section>
          <form className="card stack" onSubmit={(event) => { event.preventDefault(); const missing = [!staff.username.trim() ? "Username is required" : "", !staff.password.trim() ? "Password is required" : ""].filter(Boolean); if (missing.length) { setError(missing.join("\n")); return; } void run(() => api(`/cafes/${cafe.id}/staff`, { method: "POST", body: JSON.stringify(staff) }, true).then(() => setStaff({ username: "", password: "", role: "CASHIER" }))); }}>
            <h2>{t("newAccount")}</h2>
            {canEditCafe ? (
              <label className="field"><span>{t("role")}</span>
                <select value={staff.role} onChange={(e) => setStaff({ ...staff, role: e.target.value })}>
                  <option value="CASHIER">{t("roleCashier")}</option>
                  <option value="CAFE_ADMIN">{t("roleCafeAdmin")}</option>
                </select>
              </label>
            ) : null}
            <label className="field"><span>{t("username")}</span><input value={staff.username} onChange={(e) => setStaff({ ...staff, username: e.target.value })} dir="ltr" /></label>
            <label className="field"><span>{t("password")}</span><PasswordInput value={staff.password} onChange={(e) => setStaff({ ...staff, password: e.target.value })} /></label>
            <button className="btn" type="submit">{t("create")}</button>
          </form>
        </div>
      ) : null}

      {tab === "cafe" ? (
        <div className="stack" style={{ gap: 20 }}>
          <section className="card cafe-summary">
            <div className="cafe-summary-qr">
              {menuUrl ? <QRCodeSVG value={menuUrl} size={180} /> : null}
              <button className="btn-secondary no-print" onClick={() => window.print()}>{t("printQr")}</button>
            </div>
            <div className="cafe-summary-info stack">
              <p className="muted">
                {[
                  cafe.location,
                  cafe.phone ? (
                    <a key="phone" href={`tel:${cafe.phone.trim().replace(/[^\d+]/g, "") || cafe.phone.trim()}`} dir="ltr">
                      {cafe.phone}
                    </a>
                  ) : null,
                  cafe.workTime ? formatWorkTimeDisplay(cafe.workTime, t, lang) : null,
                  t("tablesCount", { n: cafe.tableCount }),
                ]
                  .filter(Boolean)
                  .map((part, index) => (
                    <span key={index}>
                      {index > 0 ? " · " : null}
                      {part}
                    </span>
                  ))}
              </p>
              {cafe.description ? <p>{cafe.description}</p> : null}
              <div className="cafe-look-preview">
                {cafe.hasLogo ? (
                  <ImagePreview file={null} src={`${API_URL}/cafes/${cafe.id}/logo?v=${pictures}`} />
                ) : (
                  <div className="upload-preview cafe-look-empty">{t("noLogoYet")}</div>
                )}
                {cafe.hasImage ? (
                  <ImagePreview file={null} src={`${API_URL}/cafes/${cafe.id}/image?v=${pictures}`} className="upload-cover" />
                ) : (
                  <div className="upload-cover cafe-look-empty">{t("noCoverYet")}</div>
                )}
              </div>
              {!cafe.hasLogo || !cafe.hasImage ? <p className="muted">{t("lookMissing")}</p> : null}
              <p>
                {t("menuLinkLabel")}{" "}
                {menuUrl ? <a href={menuUrl} target="_blank" rel="noreferrer">{menuUrl}</a> : null}
              </p>
            </div>
          </section>

          {canEditCafe ? (
            <form
              key={`${cafe.id}-${pictures}`}
              className="card form-sections"
              style={{ padding: 24 }}
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const logo = chosenFile(data.get("logo"));
                const image = chosenFile(data.get("image"));
                const openValue = String(data.get("workOpens") ?? "");
                const closeValue = String(data.get("workCloses") ?? "");
                const dayValue = String(data.get("workDays") ?? "")
                  .split(",")
                  .map((day) => day.trim())
                  .filter(isWeekDay) as WeekDay[];
                data.set("workTime", formatWorkTime(openValue, closeValue, dayValue));
                data.delete("workOpens");
                data.delete("workCloses");
                data.delete("workDays");
                const nextLogo = logoFile ?? logo;
                const nextImage = imageFile ?? image;
                const problems = [
                  !String(data.get("name") ?? "").trim() ? "Name is required" : "",
                  imageProblem(nextLogo, "Logo", false),
                  imageProblem(nextImage, "Image", false),
                  workTimeProblem(openValue, closeValue, dayValue),
                ].filter(Boolean);
                if (problems.length) { setError(problems.join("\n")); return; }
                if (nextLogo) data.set("logo", nextLogo);
                else data.delete("logo");
                if (nextImage) data.set("image", nextImage);
                else data.delete("image");
                const chosen = place === undefined
                  ? (cafe.latitude != null && cafe.longitude != null ? { latitude: cafe.latitude, longitude: cafe.longitude, label: cafe.location } : null)
                  : place;
                data.set("location", chosen?.label ?? (place === undefined ? cafe.location : ""));
                data.set("latitude", chosen ? String(chosen.latitude) : "");
                data.set("longitude", chosen ? String(chosen.longitude) : "");
                data.set("socialLinks", JSON.stringify(socialSite && socialUrl ? [{ label: socialSite, url: socialUrl }] : []));
                void run(async () => {
                  await api(`/cafes/${cafe.id}`, { method: "PATCH", body: data }, true);
                  setLogoFile(null);
                  setImageFile(null);
                  setPictures((value) => value + 1);
                });
              }}
            >
              <h2 style={{ margin: 0 }}>{t("saveCafe")}</h2>

              <section className="form-section">
                <div className="form-section-head">
                  <h3 className="form-section-title">{t("sectionBasics")}</h3>
                </div>
                <div className="grid">
                  <label className="field"><span>{t("name")}</span><input name="name" defaultValue={cafe.name} /></label>
                  <label className="field"><span>{t("phone")}</span><input name="phone" defaultValue={cafe.phone} dir="ltr" /></label>
                </div>
                <label className="field"><span>{t("description")}</span><textarea name="description" defaultValue={cafe.description} rows={3} /></label>
              </section>

              <section className="form-section">
                <div className="form-section-head">
                  <h3 className="form-section-title">{t("sectionPlace")}</h3>
                </div>
                <div className="field">
                  <span>{t("location")}</span>
                  <MapPicker
                    place={place === undefined
                      ? (cafe.latitude != null && cafe.longitude != null ? { latitude: cafe.latitude, longitude: cafe.longitude, label: cafe.location } : null)
                      : place}
                    onChange={setPlace}
                  />
                </div>
                <div className="grid">
                  <WorkHoursField name="workTime" defaultValue={cafe.workTime} />
                  <label className="field"><span>{t("tablesFromOne")}</span><input name="tableCount" defaultValue={cafe.tableCount} dir="ltr" /></label>
                </div>
              </section>

              <section className="form-section">
                <div className="form-section-head">
                  <h3 className="form-section-title">{t("sectionLook")}</h3>
                  {!cafe.hasLogo || !cafe.hasImage ? <p className="muted" style={{ margin: 0 }}>{t("lookMissing")}</p> : null}
                </div>
                <div className="grid">
                  <div className="field">
                    <span>{t("logo")}</span>
                    <FilePicker name="logo" file={logoFile} onChange={setLogoFile} />
                    <ImagePreview file={logoFile} src={cafe.hasLogo ? `${API_URL}/cafes/${cafe.id}/logo?v=${pictures}` : ""} />
                  </div>
                  <div className="field">
                    <span>{t("cafeImage")}</span>
                    <FilePicker name="image" file={imageFile} onChange={setImageFile} />
                    <ImagePreview file={imageFile} src={cafe.hasImage ? `${API_URL}/cafes/${cafe.id}/image?v=${pictures}` : ""} className="upload-cover" />
                  </div>
                </div>
                <div className="grid">
                  <ColorField key={`bg-${cafe.themeBackground}`} label={t("background")} name="themeBackground" defaultValue={cafe.themeBackground} />
                  <ColorField key={`text-${cafe.themeText}`} label={t("textColor")} name="themeText" defaultValue={cafe.themeText} />
                  <ColorField key={`accent-${cafe.themeAccent}`} label={t("accent")} name="themeAccent" defaultValue={cafe.themeAccent} />
                </div>
              </section>

              <section className="form-section">
                <div className="form-section-head">
                  <h3 className="form-section-title">{t("sectionSocial")}</h3>
                </div>
                <div className="grid">
                  <SocialSiteField value={socialSite} onChange={setSocialSite} />
                  <label className="field"><span>{t("socialUrl")}</span><input value={socialUrl} onChange={(e) => setSocialUrl(e.target.value)} dir="ltr" /></label>
                </div>
              </section>

              <div className="form-actions">
                <button className="btn" type="submit">{t("saveCafe")}</button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.kind === "deleteStaff"
            ? t("confirmDeleteAccount", { name: confirmAction.username })
            : confirmAction?.kind === "cancel"
              ? t("confirmCancelOrder", { n: confirmAction.tableNumber })
              : t("confirmFinishOrder", { n: confirmAction?.kind === "finish" ? confirmAction.tableNumber : "" })
        }
        confirmLabel={
          confirmAction?.kind === "deleteStaff"
            ? t("delete")
            : confirmAction?.kind === "cancel"
              ? t("markCanceled")
              : t("markFinished")
        }
        dismissLabel={confirmAction?.kind === "deleteStaff" ? t("cancel") : t("keepOrder")}
        danger={confirmAction?.kind === "cancel" || confirmAction?.kind === "deleteStaff"}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          const action = confirmAction;
          setConfirmAction(null);
          if (action.kind === "finish") {
            void run(() => api(`/orders/${action.orderId}/status`, { method: "PATCH", body: JSON.stringify({ status: "DONE" }) }, true));
          } else if (action.kind === "cancel") {
            void run(() => api(`/orders/${action.orderId}/cancel`, { method: "POST" }, true));
          } else {
            void run(() => api(`/cafes/${cafe.id}/staff/${action.staffId}`, { method: "DELETE" }, true).then(() => {
              if (editingStaffId === action.staffId) setEditingStaffId(null);
            }));
          }
        }}
      />
    </main>
  );
}

function Tab({ id, tab, setTab, children }: { id: string; tab: string; setTab: (id: string) => void; children: string }) {
  return <button className="btn-secondary" data-active={tab === id} onClick={() => setTab(id)}>{children}</button>;
}
