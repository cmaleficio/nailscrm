"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

type Props = {
  clientId?: string;
  clientName?: string;
  onClose: () => void;
  onSaved: () => void;
};

type Service = {
  id: string;
  name: string;
  price: number;
  durationMins: number;
  isActive?: number;
};

type Client = { id: string; name: string };

type InventoryItem = {
  id: string;
  name: string;
  category: string | null;
  subcategory: string | null;
  stock: number;
  isExhausted: number;
};

const inputCls =
  "w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-pink-main focus:outline-none";

function nowDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}:${pad(now.getMinutes())}`
  );
}

export function AddServiceDialog({ clientId: propClientId, clientName, onClose, onSaved }: Props) {
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState(propClientId ?? "");
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState("");
  const [completionDate, setCompletionDate] = useState(nowDateTimeLocal());
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fotos
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [shareToGallery, setShareToGallery] = useState(false);

  // Productos (esmaltes)
  const [esmalters, setEsmalters] = useState<InventoryItem[]>([]);
  const [usageSel, setUsageSel] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setServices(data.filter((s: Service) => s.isActive === 1 || s.isActive === undefined));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (propClientId) return;
    fetch("/api/clients")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setClients(data as Client[]);
      })
      .catch(() => {});
  }, [propClientId]);

  useEffect(() => {
    if (!serviceId) {
      setPrice("");
      return;
    }
    fetch(`/api/services?id=${serviceId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data.price === "number") {
          setPrice(String(data.price));
        }
      })
      .catch(() => {});
  }, [serviceId]);

  useEffect(() => {
    fetch("/api/inventory/items")
      .then((r) => r.json())
      .then((data) => {
        const arr = Array.isArray(data) ? data : [];
        setEsmalters(arr.filter((i: { category?: string | null }) => !!i.category));
      })
      .catch(() => {});
  }, []);

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    setFiles((prev) => [...prev, ...selected]);
    setPreviews((prev) => [...prev, ...selected.map((f) => URL.createObjectURL(f))]);
    e.target.value = "";
  }

  function removeAt(i: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPreviews((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function submit() {
    setError("");
    if (!clientId) {
      setError("Selecciona un cliente");
      return;
    }
    if (!serviceId) {
      setError("Selecciona un servicio");
      return;
    }
    if (!completionDate) {
      setError("Selecciona la fecha y hora");
      return;
    }
    const ts = Math.floor(new Date(completionDate).getTime() / 1000);
    if (!Number.isFinite(ts) || ts <= 0) {
      setError("Fecha inválida");
      return;
    }
    setSaving(true);
    try {
      // Subir fotos primero
      const urls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const up = await fetch("/api/upload", { method: "POST", body: formData });
        if (!up.ok) throw new Error("No se pudo subir una foto");
        const data = await up.json();
        urls.push(data.url);
      }

      const usage = Object.entries(usageSel)
        .filter((entry) => Number(entry[1]) > 0)
        .map(([inventoryItemId, quantity]) => ({ inventoryItemId, quantity: Number(quantity) }));

      const body: Record<string, unknown> = {
        userId: clientId,
        serviceId,
        completionDate: ts,
        notes,
        finalPhotos: urls,
        usage,
        shareToGallery,
      };
      if (price && parseFloat(price) > 0) {
        body.price = parseFloat(price);
      }
      const res = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo registrar el servicio");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-gray-900">Agregar servicio realizado</h3>
        <p className="mt-1 text-sm text-gray-500">
          {clientName ?? "Registra un servicio ya realizado (sin cita previa)."}
        </p>

        {!propClientId && (
          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">Cliente</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={inputCls}
            >
              <option value="">Elegir cliente...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-gray-700">Servicio</label>
          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className={inputCls}
          >
            <option value="">Elegir servicio...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — ${s.price.toFixed(2)} · {s.durationMins} min
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-gray-700">Fecha y hora</label>
          <input
            type="datetime-local"
            value={completionDate}
            onChange={(e) => setCompletionDate(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-gray-700">Precio (opcional)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Precio en USD"
            className={inputCls}
          />
          {price && serviceId && services.find((s) => s.id === serviceId) && (
            <p className="mt-1 text-xs text-gray-500">
              Precio base: ${services.find((s) => s.id === serviceId)?.price.toFixed(2)}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-sm font-medium text-gray-700">Notas (opcional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas sobre el servicio..."
            rows={2}
            className={inputCls}
          />
        </div>

        {/* Fotos del resultado */}
        <div className="mt-5">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            ¿Quieres subir fotos del resultado?
          </label>
          <p className="mb-3 text-xs text-gray-400">
            Puedes subir varias fotos. Se publicarán automáticamente en el muro de inspiración si lo activas abajo.
          </p>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            Subir fotos
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFiles}
            />
          </label>
          {previews.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {previews.map((p, i) => (
                <div key={p} className="relative">
                  <Image src={p} alt={`Foto ${i + 1}`} width={64} height={64} className="h-16 w-16 rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => removeAt(i)}
                    className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-xs text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          <label className="mt-3 flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={shareToGallery}
              onChange={(e) => setShareToGallery(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pink-main focus:ring-pink-main"
            />
            <span>
              <span className="font-medium">Publicar en el muro de inspiración</span>
              <span className="block text-xs text-gray-500">
                Si lo desactivas, las fotos quedan guardadas en el perfil del cliente pero no se muestran públicamente.
              </span>
            </span>
          </label>
        </div>

        {/* Productos usados (esmaltes) */}
        <div className="mt-5 rounded-xl border border-gray-200 p-4">
          <p className="mb-1 text-sm font-medium text-gray-700">Productos usados (esmaltes)</p>
          <p className="mb-3 text-xs text-gray-400">
            Marca qué esmaltes se usaron en este servicio para saber cuántos usos te duran.
          </p>
          {esmalters.length === 0 ? (
            <p className="text-sm text-gray-400">No hay esmaltes con categoría registrados.</p>
          ) : (
            (() => {
              const byCat: Record<string, { id: string; name: string; subcategory: string | null; stock: number; isExhausted: number }[]> = {};
              for (const e of esmalters) {
                const key = e.category ?? "Otros";
                (byCat[key] ??= []).push(e);
              }
              return Object.entries(byCat).map(([cat, items]) => (
                <div key={cat} className="mb-3">
                  <p className="mb-1 text-xs font-semibold uppercase text-gray-500">{cat}</p>
                  {items.map((e) => (
                    <div key={e.id} className="mb-1 flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={usageSel[e.id] !== undefined}
                        onChange={(ev) => {
                          const next = { ...usageSel };
                          if (ev.target.checked) next[e.id] = "1";
                          else delete next[e.id];
                          setUsageSel(next);
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-pink-main focus:ring-pink-main"
                      />
                      <span className="min-w-0 flex-1 text-sm text-gray-700">
                        {e.subcategory ? `${e.subcategory} — ` : ""}{e.name}
                        {e.isExhausted === 1 ? <span className="ml-1 text-xs text-red-500">Agotado</span> : null}
                      </span>
                      {usageSel[e.id] !== undefined && (
                        <input
                          type="number"
                          min="0"
                          value={usageSel[e.id]}
                          onChange={(ev) => setUsageSel((prev) => ({ ...prev, [e.id]: ev.target.value }))}
                          className="w-16 rounded-xl border border-gray-200 px-2 py-1 text-sm"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ));
            })()
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 rounded-xl bg-pink-main px-4 py-2 text-sm font-medium text-gray-900 hover:bg-pink-light disabled:opacity-50 transition-colors"
          >
            {saving ? "Guardando..." : "Registrar servicio"}
          </button>
        </div>
      </div>
    </div>
  );
}