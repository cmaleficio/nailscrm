"use client";

import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export type ReviewItem = {
  id: string;
  serviceName: string;
  clientFirstName: string;
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number | null;
};

type Tab = "pending" | "approved" | "rejected" | "all";

const TABS: { key: Tab; label: string }[] = [
  { key: "pending", label: "Pendientes" },
  { key: "approved", label: "Aprobadas" },
  { key: "rejected", label: "Rechazadas" },
  { key: "all", label: "Todas" },
];

const STATUS_BADGE: Record<ReviewItem["status"], string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-amber-500" aria-label={`${rating} de 5 estrellas`}>
      {"★".repeat(rating)}
      <span className="text-gray-300">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

function formatDate(ts: number | null): string {
  if (ts == null) return "";
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "long",
    timeZone: "America/Caracas",
  }).format(new Date(ts * 1000));
}

export function ReviewsContent() {
  const [tab, setTab] = useState<Tab>("pending");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ReviewItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(
    async (t: Tab, cursor?: string) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/reviews?status=${t}${cursor ? `&cursor=${cursor}` : ""}`);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "No se pudieron cargar las reseñas");
        }
        const data = await res.json();
        setItems((prev) => (cursor ? [...prev, ...data.items] : data.items));
        setNextCursor(data.nextCursor);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error inesperado");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  async function act(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/reviews/${id}/${action}`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "La acción falló");
      }
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setBusyId(deleting.id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/reviews/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo eliminar");
      }
      setItems((prev) => prev.filter((r) => r.id !== deleting.id));
      setDeleting(null);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setBusyId(null);
    }
  }

  const isEmpty = !loading && !error && items.length === 0;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Reseñas</h1>
        <p className="mt-1 text-sm text-gray-500">
          Las clientas dejan reseñas después de sus citas. Aprobadas aparecen en
          la página principal y en /reviews.
        </p>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm transition-colors ${
              tab === t.key
                ? "bg-pink-main text-gray-900 font-medium"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading && items.length === 0 && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
          Cargando…
        </div>
      )}

      {isEmpty && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
          No hay reseñas en esta lista.
        </div>
      )}

      <div className="space-y-4">
        {items.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Stars rating={r.rating} />
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status]}`}
                  >
                    {r.status === "pending"
                      ? "Pendiente"
                      : r.status === "approved"
                        ? "Aprobada"
                        : "Rechazada"}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-gray-900">
                  {r.clientFirstName} · {r.serviceName}
                </p>
                <p className="text-xs text-gray-400">{formatDate(r.createdAt)}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {r.status !== "approved" && (
                  <button
                    onClick={() => act(r.id, "approve")}
                    disabled={busyId === r.id}
                    className="rounded-xl bg-green-100 px-3 py-1.5 text-sm font-medium text-green-700 transition-colors hover:bg-green-200 disabled:opacity-50"
                  >
                    {busyId === r.id ? "…" : "Aprobar"}
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    onClick={() => act(r.id, "reject")}
                    disabled={busyId === r.id}
                    className="rounded-xl bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-200 disabled:opacity-50"
                  >
                    {busyId === r.id ? "…" : "Rechazar"}
                  </button>
                )}
                <button
                  onClick={() => {
                    setDeleteError(null);
                    setDeleting(r);
                  }}
                  disabled={busyId === r.id}
                  className="rounded-xl border border-gray-200 px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-50"
                >
                  Eliminar
                </button>
              </div>
            </div>
            {r.text && (
              <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">
                {r.text}
              </p>
            )}
          </div>
        ))}
      </div>

      {nextCursor && (
        <div className="mt-6 text-center">
          <button
            onClick={() => load(tab, nextCursor)}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Cargar más
          </button>
        </div>
      )}

      {deleting && (
        <ConfirmDialog
          title="Eliminar reseña"
          message={`¿Seguro que quieres eliminar la reseña de ${deleting.clientFirstName} sobre ${deleting.serviceName}? Se borra la reseña; la cita y el historial de la clienta se conservan.`}
          confirmLabel="Eliminar"
          danger
          busy={busyId === deleting.id}
          error={deleteError}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
