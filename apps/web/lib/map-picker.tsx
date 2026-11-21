"use client";

import { FormEvent, useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api } from "./api";
import { useI18n } from "./i18n";

export type Place = { latitude: number; longitude: number; label: string };

const pin = L.divIcon({ className: "map-pin", iconSize: [18, 18], iconAnchor: [9, 9] });
const fallback = { latitude: 24.7136, longitude: 46.6753 };

function Clicks({ onPick }: { onPick: (latitude: number, longitude: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function Fly({ center, zoom }: { center: { latitude: number; longitude: number }; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center.latitude, center.longitude], zoom);
  }, [map, center.latitude, center.longitude, zoom]);
  return null;
}

function devicePoint(): Promise<{ latitude: number; longitude: number } | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  });
}

async function namePoint(latitude: number, longitude: number): Promise<Place> {
  try {
    return await api<Place>(`/places/reverse?latitude=${latitude}&longitude=${longitude}`, {}, true);
  } catch {
    return { latitude, longitude, label: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` };
  }
}

function MapDialog({
  open,
  initial,
  onConfirm,
  onClose,
}: {
  open: boolean;
  initial: Place | null;
  onConfirm: (place: Place) => void;
  onClose: () => void;
}) {
  const { t, errorText } = useI18n();
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Place | null>(null);
  const [center, setCenter] = useState(fallback);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open) {
      setReady(false);
      setQuery("");
      setResults([]);
      setNotice("");
      return;
    }
    let alive = true;
    setReady(false);
    void (async () => {
      const device = await devicePoint();
      if (!alive) return;
      if (device) {
        const named = await namePoint(device.latitude, device.longitude);
        if (!alive) return;
        setDraft(named);
        setCenter(named);
      } else if (initial) {
        setDraft(initial);
        setCenter(initial);
      } else {
        setDraft(null);
        setCenter(fallback);
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function pick(latitude: number, longitude: number) {
    const named = await namePoint(latitude, longitude);
    setDraft(named);
    setCenter(named);
  }

  async function search(event?: FormEvent) {
    event?.preventDefault();
    setNotice("");
    try {
      const found = await api<Place[]>(`/places?q=${encodeURIComponent(query)}`, {}, true);
      setResults(found);
      if (!found.length) setNotice("No place found");
      if (found[0]) {
        setDraft(found[0]);
        setCenter(found[0]);
      }
    } catch (err) {
      setResults([]);
      setNotice(err instanceof Error ? err.message : "No place found");
    }
  }

  if (!open) return null;

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog map-dialog" role="dialog" aria-modal="true" aria-label={t("pickLocation")} onClick={(event) => event.stopPropagation()}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <strong>{t("pickLocation")}</strong>
          <button className="btn-secondary" type="button" onClick={onClose}>{t("cancel")}</button>
        </div>
        <div className="row">
          <input
            value={query}
            placeholder={t("mapQuery")}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              event.stopPropagation();
              void search();
            }}
          />
          <button className="btn-secondary" type="button" onClick={() => void search()}>{t("searchMap")}</button>
        </div>
        {notice ? <p className="error">{errorText(notice)}</p> : null}
        {results.length > 1 ? (
          <div className="map-results">
            {results.map((result) => (
              <button
                key={`${result.latitude}-${result.longitude}-${result.label}`}
                className="btn-secondary"
                type="button"
                onClick={() => {
                  setDraft(result);
                  setCenter(result);
                }}
              >
                {result.label}
              </button>
            ))}
          </div>
        ) : null}
        {draft ? <p className="muted">{draft.label}</p> : null}
        <div className="map-frame">
          {ready ? (
            <MapContainer center={[center.latitude, center.longitude]} zoom={16} scrollWheelZoom>
              <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Clicks onPick={(latitude, longitude) => void pick(latitude, longitude)} />
              <Fly center={center} zoom={16} />
              {draft ? (
                <Marker
                  draggable
                  eventHandlers={{
                    dragend(event) {
                      const point = event.target.getLatLng();
                      void pick(point.lat, point.lng);
                    },
                  }}
                  position={[draft.latitude, draft.longitude]}
                  icon={pin}
                />
              ) : null}
            </MapContainer>
          ) : (
            <p className="muted" style={{ padding: 16 }}>{t("findingLocation")}</p>
          )}
        </div>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn-secondary" type="button" onClick={onClose}>{t("cancel")}</button>
          <button className="btn" type="button" disabled={!draft} onClick={() => draft && onConfirm(draft)}>{t("useThisPlace")}</button>
        </div>
      </div>
    </div>
  );
}

export function MapPicker({
  place,
  onChange,
}: {
  place: Place | null;
  onChange: (place: Place | null) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div className="stack">
      <div className="row">
        <button className="btn-secondary" type="button" onClick={() => setOpen(true)}>
          {place ? t("changeLocation") : t("pickLocation")}
        </button>
        {place ? (
          <button className="btn-secondary" type="button" onClick={() => onChange(null)}>{t("clearPlace")}</button>
        ) : null}
      </div>
      {place ? <p className="muted">{place.label}</p> : null}
      <MapDialog
        open={open}
        initial={place}
        onClose={() => setOpen(false)}
        onConfirm={(next) => {
          onChange(next);
          setOpen(false);
        }}
      />
    </div>
  );
}
