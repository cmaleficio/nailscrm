"use client";

import { useState, useEffect, useCallback } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PhotoLightbox, usePhotoLightbox } from "@/components/PhotoLightbox";

type Promotion = {
  id: string;
  name: string;
  description: string | null;
  kind: "date" | "code" | "loyalty_visits" | "loyalty_spend";
  discountType: "percent" | "fixed";
  discountValue: number;
  maxDiscountUsd: number | null;
  minPurchaseUsd: number | null;
  serviceScope: "all" | "selected";
  serviceIds: string[] | null;
  stackable: boolean;
  priority: number;
  isActive: boolean;
  // Date fields
  startsOn: string | null;
  endsOn: string | null;
  weekdays: number[] | null;
  // Loyalty fields
  threshold: number | null;
  rewardValidDays: number | null;
  maxRewardsPerClient: number | null;
  // Code fields
  codePrefix: string | null;
  codeMaxUses: number | null;
  codeMaxUsesPerClient: number | null;
  codeExpiresOn: string | null;
  createdAt: number;
  updatedAt: number;
};

type Service = {
  id: string;
  name: string;
  price: number;
  durationMins: number;
  isGroup: number;
  isComplementary: number;
  isActive: number;
};

type PromoCode = {
  id: string;
  promotionId: string;
  code: string;
  clientId: string | null;
  maxUses: number | null;
  maxUsesPerClient: number | null;
  expiresOn: string | null;
  isActive: boolean;
  note: string | null;
  createdAt: number;
};

type Redemption = {
  id: string;
  promotionId: string;
  source: "date" | "code" | "reward";
  codeId: string | null;
  rewardId: string | null;
  clientId: string;
  appointmentId: string | null;
  purchaseId: string;
  listPriceUsd: number;
  discountUsd: number;
  createdAt: number;
  promotion?: Promotion | null;
  code?: PromoCode | null;
  client?: { name: string; email: string } | null;
};

type EditingState = Omit<Promotion, "kind"> & {
  serviceIdsInput: string;
  kind: Promotion["kind"] | undefined;
};

const EMPTY_FORM: EditingState = {
  id: "",
  name: "",
  description: null,
  kind: undefined,
  discountType: "percent",
  discountValue: 0,
  maxDiscountUsd: null,
  minPurchaseUsd: null,
  serviceScope: "all",
  serviceIds: null,
  serviceIdsInput: "",
  stackable: false,
  priority: 0,
  isActive: true,
  startsOn: null,
  endsOn: null,
  weekdays: null,
  threshold: null,
  rewardValidDays: null,
  maxRewardsPerClient: null,
  codePrefix: "PROMO",
  codeMaxUses: null,
  codeMaxUsesPerClient: 1,
  codeExpiresOn: null,
  createdAt: 0,
  updatedAt: 0,
};

const KIND_LABELS: Record<string, string> = {
  date: "Por fecha",
  loyalty_visits: "Fidelidad (visitas)",
  loyalty_spend: "Fidelidad (gasto)",
  code: "Código promocional",
};

const DISCOUNT_LABELS: Record<string, string> = {
  percent: "%",
  fixed: "$",
};

const WEEKDAY_LABELS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function PromotionsContent() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState<"list" | "codes" | "redemptions">("list");
  const [filterKind, setFilterKind] = useState<string>("all");
  const [filterActive, setFilterActive] = useState<string>("all");

  const [form, setForm] = useState<EditingState>(EMPTY_FORM);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [viewingCodesFor, setViewingCodesFor] = useState<Promotion | null>(null);
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [codesLoading, setCodesLoading] = useState(false);
  const [codeForm, setCodeForm] = useState({ count: 1, maxUses: "", maxUsesPerClient: "", expiresOn: "", note: "" });

  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [redemptionsLoading, setRedemptionsLoading] = useState(false);
  const [redemptionFilters, setRedemptionFilters] = useState({ source: "", promotionId: "", clientId: "" });

  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);

  const fetchServices = useCallback(async () => {
    setServicesLoading(true);
    try {
      const res = await fetch("/api/services?includeInactive=1");
      if (res.ok) {
        const data = await res.json();
        setServices(data);
      }
    } catch {
      setError("Error al cargar servicios");
    } finally {
      setServicesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  const [deleting, setDeleting] = useState<Promotion | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [codeDeleting, setCodeDeleting] = useState<PromoCode | null>(null);
  const [codeDeleteBusy, setCodeDeleteBusy] = useState(false);
  const lightbox = usePhotoLightbox();

  const fetchPromotions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterKind !== "all") params.set("kind", filterKind);
      if (filterActive !== "all") params.set("activeOnly", filterActive === "active" ? "1" : "0");
      const res = await fetch(`/api/promotions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPromotions(data.data || []);
      }
    } catch {
      setError("Error al cargar promociones");
    } finally {
      setLoading(false);
    }
  }, [filterKind, filterActive]);

  const fetchCodes = useCallback(async (promoId: string) => {
    setCodesLoading(true);
    try {
      const res = await fetch(`/api/promotions/${promoId}/codes`);
      if (res.ok) {
        const data = await res.json();
        setCodes(data.data || []);
      }
    } catch {
      setError("Error al cargar códigos");
    } finally {
      setCodesLoading(false);
    }
  }, []);

  const fetchRedemptions = useCallback(async () => {
    setRedemptionsLoading(true);
    try {
      const params = new URLSearchParams();
      if (redemptionFilters.source) params.set("source", redemptionFilters.source);
      if (redemptionFilters.promotionId) params.set("promotionId", redemptionFilters.promotionId);
      if (redemptionFilters.clientId) params.set("clientId", redemptionFilters.clientId);
      const res = await fetch(`/api/promotions/redemptions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRedemptions(data.data || []);
      }
    } catch {
      setError("Error al cargar redenciones");
    } finally {
      setRedemptionsLoading(false);
    }
  }, [redemptionFilters]);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  useEffect(() => {
    if (viewingCodesFor) {
      fetchCodes(viewingCodesFor.id);
    }
  }, [viewingCodesFor, fetchCodes]);

  useEffect(() => {
    if (activeTab === "redemptions") {
      fetchRedemptions();
    }
  }, [activeTab, fetchRedemptions]);

  function handleChange(
    setter: React.Dispatch<React.SetStateAction<typeof form>>
  ) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
      const { name, value, type } = e.target;
      if (type === "checkbox") {
        setter((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
      } else if (type === "number") {
        setter((prev) => ({ ...prev, [name]: value === "" ? null : Number(value) }));
      } else {
        setter((prev) => ({ ...prev, [name]: value }));
      }
    };
  }

  function handleCodeChange(
    setter: React.Dispatch<React.SetStateAction<typeof codeForm>>
  ) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
      const { name, value, type } = e.target;
      if (type === "number") {
        setter((prev) => ({ ...prev, [name]: value === "" ? "" : Number(value) }));
      } else {
        setter((prev) => ({ ...prev, [name]: value }));
      }
    };
  }

  async function handleSubmit() {
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const isEdit = !!editing;
      const url = isEdit ? `/api/promotions/${editing.id}` : "/api/promotions";
      const method = isEdit ? "PATCH" : "POST";

      // Prepare body based on kind
      const body: Record<string, unknown> = {
        name: form.name,
        description: form.description,
        discountType: form.discountType,
        discountValue: form.discountValue,
        maxDiscountUsd: form.maxDiscountUsd,
        minPurchaseUsd: form.minPurchaseUsd,
        serviceScope: form.serviceScope,
        stackable: form.stackable,
        priority: form.priority,
        isActive: form.isActive,
      };

      // Kind-specific fields
      if (form.kind === "date") {
        body.startsOn = form.startsOn;
        body.endsOn = form.endsOn;
        body.weekdays = form.weekdays;
      } else if (form.kind === "loyalty_visits") {
        body.triggerVisits = form.threshold;
        body.rewardExpiryDays = form.rewardValidDays;
        body.maxRewardsPerClient = form.maxRewardsPerClient;
      } else if (form.kind === "loyalty_spend") {
        body.triggerSpendUsd = form.threshold;
        body.rewardExpiryDays = form.rewardValidDays;
        body.maxRewardsPerClient = form.maxRewardsPerClient;
      } else if (form.kind === "code") {
        body.codePrefix = form.codePrefix;
        body.codeMaxUses = form.codeMaxUses;
        body.codeMaxUsesPerClient = form.codeMaxUsesPerClient;
        body.codeExpiresOn = form.codeExpiresOn;
      }

      // Service IDs for selected scope
      if (form.serviceScope === "selected") {
        body.serviceIds = form.serviceIdsInput.split(",").map((s) => s.trim()).filter(Boolean);
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo guardar la promoción");
      }

      setForm(EMPTY_FORM);
      setEditing(null);
      setSuccess(isEdit ? "Promoción actualizada" : "Promoción creada");
      await fetchPromotions();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateCodes() {
    if (!viewingCodesFor) return;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch(`/api/promotions/${viewingCodesFor.id}/codes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: codeForm.count,
          maxUses: codeForm.maxUses || undefined,
          maxUsesPerClient: codeForm.maxUsesPerClient || undefined,
          expiresOn: codeForm.expiresOn || undefined,
          note: codeForm.note || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudieron generar los códigos");
      }
      setCodeForm({ count: 1, maxUses: "", maxUsesPerClient: "", expiresOn: "", note: "" });
      setSuccess(`${codeForm.count} código(s) generado(s)`);
      await fetchCodes(viewingCodesFor.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleCode(code: PromoCode) {
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/promotions/codes/${code.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !code.isActive, note: code.note }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo actualizar el código");
      }
      setSuccess(code.isActive ? "Código desactivado" : "Código activado");
      await fetchCodes(viewingCodesFor!.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    }
  }

  async function handleDeletePromo() {
    if (!deleting) return;
    setDeleteError("");
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/promotions/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo eliminar la promoción");
      }
      setDeleting(null);
      setSuccess("Promoción eliminada");
      await fetchPromotions();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleDeleteCode() {
    if (!codeDeleting || !viewingCodesFor) return;
    setDeleteError("");
    setCodeDeleteBusy(true);
    try {
      const res = await fetch(`/api/promotions/codes/${codeDeleting.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo eliminar el código");
      }
      setCodeDeleting(null);
      setSuccess("Código eliminado");
      await fetchCodes(viewingCodesFor.id);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setCodeDeleteBusy(false);
    }
  }

  function startEdit(promo: Promotion) {
    setEditing({
      ...promo,
      weekdays: promo.weekdays,
      serviceIdsInput: promo.serviceIds ? promo.serviceIds.join(", ") : "",
      serviceIds: promo.serviceIds || [],
    });
  }

  function startCreate(kind: Promotion["kind"]) {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      kind,
      codePrefix: kind === "code" ? "PROMO" : null,
      serviceIds: [],
      serviceIdsInput: "",
    });
  }

  function closeForm() {
    setForm(EMPTY_FORM);
    setEditing(null);
  }

  function openCodes(promo: Promotion) {
    setViewingCodesFor(promo);
  }

  function closeCodes() {
    setViewingCodesFor(null);
    setCodes([]);
  }

  function formatDate(ts: number) {
    return new Intl.DateTimeFormat("es-ES", {
      dateStyle: "short",
      timeZone: "America/Caracas",
    }).format(new Date(ts * 1000));
  }

  function formatDiscount(p: Promotion) {
    return `${p.discountValue}${p.discountType === "percent" ? "%" : "$"}`;
  }

  function getKindBadge(p: Promotion) {
    const colors: Record<string, string> = {
      date: "bg-blue-100 text-blue-700",
      loyalty_visits: "bg-green-100 text-green-700",
      loyalty_spend: "bg-emerald-100 text-emerald-700",
      code: "bg-purple-100 text-purple-700",
    };
    return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[p.kind] || "bg-gray-100 text-gray-700"}`}>{KIND_LABELS[p.kind]}</span>;
  }

  const filteredPromotions = promotions;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Promociones</h1>
        <p className="text-sm text-gray-500">Gestiona descuentos, fidelidad y códigos promocionales</p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700" role="status">
          {success}
        </div>
      )}

      <div className="mb-4 inline-flex flex-wrap rounded-xl border border-gray-200 bg-white p-1">
        {(["list", "codes", "redemptions"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              activeTab === tab
                ? "bg-pink-main text-gray-900"
                : "text-gray-500 hover:bg-gray-50"
            }`}
          >
            {tab === "list" ? "Promociones" : tab === "codes" ? "Códigos" : "Redenciones"}
          </button>
        ))}
      </div>

      {activeTab === "list" && (
        <div>
          {/* Filters */}
          <div className="mb-4 flex flex-wrap gap-3">
            <select
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700"
            >
              <option value="all">Todos los tipos</option>
              <option value="date">Por fecha</option>
              <option value="loyalty_visits">Fidelidad (visitas)</option>
              <option value="loyalty_spend">Fidelidad (gasto)</option>
              <option value="code">Código promocional</option>
            </select>
            <select
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Solo activos</option>
              <option value="inactive">Solo inactivos</option>
            </select>
            <button
              onClick={() => startCreate("date")}
              className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100"
            >
              + Promoción por fecha
            </button>
            <button
              onClick={() => startCreate("loyalty_visits")}
              className="rounded-xl bg-green-50 border border-green-200 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-100"
            >
              + Fidelidad (visitas)
            </button>
            <button
              onClick={() => startCreate("loyalty_spend")}
              className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
            >
              + Fidelidad (gasto)
            </button>
            <button
              onClick={() => startCreate("code")}
              className="rounded-xl bg-purple-50 border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700 hover:bg-purple-100"
            >
              + Código promocional
            </button>
          </div>

          {/* Form Dialog */}
          {(editing || form.kind != null) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeForm}>
              <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {editing ? "Editar promoción" : "Nueva promoción"}
                  </h2>
                  <button onClick={closeForm} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>

                <div className="space-y-4">
                  {/* Kind selector (only for create) */}
                  {!editing && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de promoción</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["date", "loyalty_visits", "loyalty_spend", "code"] as const).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, kind: k }))}
                            className={`rounded-lg border-2 p-3 text-left transition-colors ${
                              form.kind === k
                                ? "border-pink-main bg-pink-light"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <p className="font-medium text-gray-900">{KIND_LABELS[k]}</p>
                            <p className="text-xs text-gray-500">
                              {k === "date" && "Descuento en un rango de fechas"}
                              {k === "loyalty_visits" && "Recompensa tras N visitas"}
                              {k === "loyalty_spend" && "Recompensa tras $X gastados"}
                              {k === "code" && "Código alfanumérico canjeable"}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {editing && <input type="hidden" name="id" value={editing.id} onChange={handleChange(setForm)} />}

                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre *
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleChange(setForm)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                      Descripción
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={form.description || ""}
                      onChange={handleChange(setForm)}
                      rows={2}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="discountType" className="block text-sm font-medium text-gray-700 mb-1">
                        Tipo de descuento *
                      </label>
                      <select
                        id="discountType"
                        name="discountType"
                        value={form.discountType}
                        onChange={handleChange(setForm)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                      >
                        <option value="percent">Porcentaje (%)</option>
                        <option value="fixed">Monto fijo ($)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="discountValue" className="block text-sm font-medium text-gray-700 mb-1">
                        Valor del descuento *
                      </label>
                      <input
                        id="discountValue"
                        name="discountValue"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.discountValue}
                        onChange={handleChange(setForm)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="maxDiscountUsd" className="block text-sm font-medium text-gray-700 mb-1">
                        Descuento máximo ($)
                      </label>
                      <input
                        id="maxDiscountUsd"
                        name="maxDiscountUsd"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.maxDiscountUsd ?? ""}
                        onChange={handleChange(setForm)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                        placeholder="Sin límite"
                      />
                    </div>
                    <div>
                      <label htmlFor="minPurchaseUsd" className="block text-sm font-medium text-gray-700 mb-1">
                        Compra mínima ($)
                      </label>
                      <input
                        id="minPurchaseUsd"
                        name="minPurchaseUsd"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.minPurchaseUsd ?? ""}
                        onChange={handleChange(setForm)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                        placeholder="Sin mínimo"
                      />
                    </div>
                  </div>

                  {/* Date promotion fields */}
                  {form.kind === "date" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="startsOn" className="block text-sm font-medium text-gray-700 mb-1">
                            Fecha inicio *
                          </label>
                          <input
                            id="startsOn"
                            name="startsOn"
                            type="date"
                            value={form.startsOn || ""}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="endsOn" className="block text-sm font-medium text-gray-700 mb-1">
                            Fecha fin *
                          </label>
                          <input
                            id="endsOn"
                            name="endsOn"
                            type="date"
                            value={form.endsOn || ""}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Días de la semana</label>
                        <div className="flex flex-wrap gap-2">
                          {WEEKDAY_LABELS.map((day, i) => (
                            <label
                              key={i}
                              className={`inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                                form.weekdays?.includes(i)
                                  ? "bg-pink-main text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              <input
                                type="checkbox"
                                value={i}
                                checked={form.weekdays?.includes(i) || false}
                                onChange={(e) => {
                                  const current = form.weekdays || [];
                                  if (e.target.checked) {
                                    setForm((prev) => ({ ...prev, weekdays: [...current, i] }));
                                  } else {
                                    setForm((prev) => ({
                                      ...prev,
                                      weekdays: current.filter((d) => d !== i),
                                    }));
                                  }
                                }}
                                className="mr-1.5 w-4 h-4 accent-pink-main"
                              />
                              {day}
                            </label>
                          ))}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          Si no se seleccionan días, la promoción aplica todos los días del rango.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Loyalty promotion fields */}
                  {(form.kind === "loyalty_visits" || form.kind === "loyalty_spend") && (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="threshold"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          {form.kind === "loyalty_visits" ? "Visitas requeridas *" : "Gasto requerido ($) *"}
                        </label>
                        <input
                          id="threshold"
                          name="threshold"
                          type="number"
                          step={form.kind === "loyalty_visits" ? "1" : "0.01"}
                          min="1"
                          value={form.threshold ?? ""}
                          onChange={handleChange(setForm)}
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="rewardValidDays" className="block text-sm font-medium text-gray-700 mb-1">
                            Validez de recompensa (días)
                          </label>
                          <input
                            id="rewardValidDays"
                            name="rewardValidDays"
                            type="number"
                            min="1"
                            value={form.rewardValidDays ?? 90}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                          />
                        </div>
                        <div>
                          <label htmlFor="maxRewardsPerClient" className="block text-sm font-medium text-gray-700 mb-1">
                            Máx. recompensas por cliente
                          </label>
                          <input
                            id="maxRewardsPerClient"
                            name="maxRewardsPerClient"
                            type="number"
                            min="1"
                            value={form.maxRewardsPerClient ?? 1}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Code promotion fields */}
                  {form.kind === "code" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="codePrefix" className="block text-sm font-medium text-gray-700 mb-1">
                            Prefijo del código *
                          </label>
                          <input
                            id="codePrefix"
                            name="codePrefix"
                            type="text"
                            value={form.codePrefix || "PROMO"}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                            pattern="[A-Z0-9]{2,10}"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="codeExpiresOn" className="block text-sm font-medium text-gray-700 mb-1">
                            Fecha de expiración
                          </label>
                          <input
                            id="codeExpiresOn"
                            name="codeExpiresOn"
                            type="date"
                            value={form.codeExpiresOn || ""}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="codeMaxUses" className="block text-sm font-medium text-gray-700 mb-1">
                            Usos máximos totales
                          </label>
                          <input
                            id="codeMaxUses"
                            name="codeMaxUses"
                            type="number"
                            min="1"
                            value={form.codeMaxUses ?? ""}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                            placeholder="Ilimitado"
                          />
                        </div>
                        <div>
                          <label htmlFor="codeMaxUsesPerClient" className="block text-sm font-medium text-gray-700 mb-1">
                            Usos máximos por cliente
                          </label>
                          <input
                            id="codeMaxUsesPerClient"
                            name="codeMaxUsesPerClient"
                            type="number"
                            min="1"
                            value={form.codeMaxUsesPerClient ?? 1}
                            onChange={handleChange(setForm)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Service scope */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Alcance de servicios</label>
                      <div className="flex gap-4">
                        {(["all", "selected"] as const).map((scope) => (
                          <label
                            key={scope}
                            className={`inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${
                              form.serviceScope === scope
                                ? "bg-pink-main text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            }`}
                          >
                            <input
                              type="radio"
                              name="serviceScope"
                              value={scope}
                              checked={form.serviceScope === scope}
                              onChange={(e) => setForm((prev) => ({ ...prev, serviceScope: e.target.value as "all" | "selected" }))}
                              className="mr-1.5 w-4 h-4 accent-pink-main"
                            />
                            {scope === "all" ? "Todos los servicios" : "Servicios seleccionados"}
                          </label>
                        ))}
                      </div>
                    </div>
                    {form.serviceScope === "selected" && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Servicios incluidos ({form.serviceIds?.length || 0} seleccionados)
                        </label>
                        <div className="rounded-lg border border-gray-200 bg-white max-h-64 overflow-y-auto">
                          {servicesLoading ? (
                            <div className="p-4 text-center text-gray-400 text-sm">Cargando servicios...</div>
                          ) : services.length === 0 ? (
                            <div className="p-4 text-center text-gray-400 text-sm">No hay servicios disponibles</div>
                          ) : (
                            <div className="divide-y divide-gray-100">
                              {services.map((svc) => {
                                const isSelected = form.serviceIds?.includes(svc.id) || false;
                                return (
                                  <label
                                    key={svc.id}
                                    className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                                      isSelected ? "bg-pink-light/50" : "hover:bg-gray-50"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={(e) => {
                                        const current = form.serviceIds || [];
                                        if (e.target.checked) {
                                          setForm((prev) => ({ ...prev, serviceIds: [...current, svc.id], serviceIdsInput: [...current, svc.id].join(", ") }));
                                        } else {
                                          setForm((prev) => ({ ...prev, serviceIds: current.filter((id) => id !== svc.id), serviceIdsInput: current.filter((id) => id !== svc.id).join(", ") }));
                                        }
                                      }}
                                      className="w-4 h-4 accent-pink-main rounded"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-gray-900 truncate">{svc.name}</p>
                                      <p className="text-xs text-gray-500">
                                        ${svc.price.toFixed(2)} · {svc.durationMins} min
                                        {svc.isGroup === 1 && " · Curso"}
                                        {svc.isComplementary === 1 && " · Complementario"}
                                        {svc.isActive === 0 && " · Inactivo"}
                                      </p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          Selecciona los servicios a los que aplica esta promoción.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                        Prioridad
                      </label>
                      <input
                        id="priority"
                        name="priority"
                        type="number"
                        value={form.priority}
                        onChange={handleChange(setForm)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                      />
                    </div>
                    <div className="flex items-center pt-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          name="isActive"
                          type="checkbox"
                          checked={form.isActive}
                          onChange={handleChange(setForm)}
                          className="w-4 h-4 accent-pink-main"
                        />
                        <span className="text-sm text-gray-700">Activa</span>
                      </label>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      onClick={closeForm}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="rounded-lg bg-pink-main px-4 py-1.5 text-sm font-medium text-gray-900 hover:bg-pink-light disabled:opacity-50"
                    >
                      {loading ? "Guardando..." : editing ? "Actualizar" : "Crear"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Promotions Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            {loading ? (
              <div className="p-12 text-center text-gray-400">Cargando...</div>
            ) : filteredPromotions.length === 0 ? (
              <div className="p-12 text-center text-gray-400">No hay promociones</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3">Descuento</th>
                    <th className="px-4 py-3">Alcance</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Prioridad</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPromotions.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                      <td className="px-4 py-3">{getKindBadge(p)}</td>
                      <td className="px-4 py-3 text-pink-600 font-medium">{formatDiscount(p)}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {p.serviceScope === "all" ? "Todos" : `Seleccionados (${p.serviceIds?.length || 0})`}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                          {p.isActive ? "Activa" : "Inactiva"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{p.priority}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => startEdit(p)}
                            className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100"
                          >
                            Editar
                          </button>
                          {p.kind === "code" && (
                            <button
                              onClick={() => openCodes(p)}
                              className="rounded-lg bg-purple-50 px-2 py-1 text-xs font-medium text-purple-600 hover:bg-purple-100"
                            >
                              Códigos
                            </button>
                          )}
                          <button
                            onClick={() => setDeleting(p)}
                            className="rounded-lg bg-red-50 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === "codes" && viewingCodesFor && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <button
                onClick={closeCodes}
                className="mb-2 text-sm text-gray-500 hover:text-gray-700"
              >
                ← Volver a promociones
              </button>
              <h2 className="text-lg font-semibold text-gray-900">
                Códigos de: {viewingCodesFor.name}
              </h2>
              <p className="text-sm text-gray-500">Prefijo: {viewingCodesFor.codePrefix}</p>
            </div>
          </div>

          {/* Generate Codes Form */}
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-medium text-gray-700">Generar códigos</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <label htmlFor="code-count" className="block text-xs font-medium text-gray-500 mb-1">
                  Cantidad
                </label>
                <input
                  id="code-count"
                  name="count"
                  type="number"
                  min="1"
                  max="500"
                  value={codeForm.count}
                  onChange={handleCodeChange(setCodeForm)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                />
              </div>
              <div>
                <label htmlFor="code-max-uses" className="block text-xs font-medium text-gray-500 mb-1">
                  Usos máx. totales
                </label>
                <input
                  id="code-max-uses"
                  name="maxUses"
                  type="number"
                  min="1"
                  value={codeForm.maxUses}
                  onChange={handleCodeChange(setCodeForm)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                  placeholder="Ilimitado"
                />
              </div>
              <div>
                <label htmlFor="code-max-uses-client" className="block text-xs font-medium text-gray-500 mb-1">
                  Usos máx. por cliente
                </label>
                <input
                  id="code-max-uses-client"
                  name="maxUsesPerClient"
                  type="number"
                  min="1"
                  value={codeForm.maxUsesPerClient}
                  onChange={handleCodeChange(setCodeForm)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                  placeholder="1"
                />
              </div>
              <div>
                <label htmlFor="code-expires" className="block text-xs font-medium text-gray-500 mb-1">
                  Expira el
                </label>
                <input
                  id="code-expires"
                  name="expiresOn"
                  type="date"
                  value={codeForm.expiresOn}
                  onChange={handleCodeChange(setCodeForm)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleGenerateCodes}
                  disabled={loading}
                  className="w-full rounded-lg bg-pink-main px-4 py-1.5 text-sm font-medium text-gray-900 hover:bg-pink-light disabled:opacity-50"
                >
                  {loading ? "Generando..." : "Generar"}
                </button>
              </div>
            </div>
            {codeForm.note !== undefined && (
              <div className="mt-3">
                <label htmlFor="code-note" className="block text-xs font-medium text-gray-500 mb-1">
                  Nota (opcional)
                </label>
                <input
                  id="code-note"
                  name="note"
                  type="text"
                  value={codeForm.note}
                  onChange={handleCodeChange(setCodeForm)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-main"
                  placeholder="Nota interna..."
                />
              </div>
            )}
          </div>

          {/* Codes Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            {codesLoading ? (
              <div className="p-12 text-center text-gray-400">Cargando...</div>
            ) : codes.length === 0 ? (
              <div className="p-12 text-center text-gray-400">No hay códigos generados</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Usos máx.</th>
                    <th className="px-4 py-3">Usos por cliente</th>
                    <th className="px-4 py-3">Expira</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Nota</th>
                    <th className="px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {codes.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-gray-900">{c.code}</td>
                      <td className="px-4 py-3 text-gray-600">{c.maxUses ?? "∞"}</td>
                      <td className="px-4 py-3 text-gray-600">{c.maxUsesPerClient}</td>
                      <td className="px-4 py-3 text-gray-600">{c.expiresOn ? formatDate(new Date(c.expiresOn).getTime() / 1000) : "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                          {c.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{c.note || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleCode(c)}
                            className={`rounded-lg px-2 py-1 text-xs font-medium ${c.isActive ? "bg-gray-100 text-gray-600 hover:bg-gray-200" : "bg-green-50 text-green-600 hover:bg-green-100"}`}
                          >
                            {c.isActive ? "Desactivar" : "Activar"}
                          </button>
                          <button
                            onClick={() => setCodeDeleting(c)}
                            className="rounded-lg bg-red-50 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === "redemptions" && (
        <div>
          <div className="mb-4 flex flex-wrap gap-3">
            <select
              value={redemptionFilters.source}
              onChange={(e) => setRedemptionFilters((prev) => ({ ...prev, source: e.target.value }))}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700"
            >
              <option value="">Todos los orígenes</option>
              <option value="date">Por fecha</option>
              <option value="code">Código</option>
              <option value="reward">Recompensa</option>
            </select>
            <input
              type="text"
              placeholder="ID de promoción"
              value={redemptionFilters.promotionId}
              onChange={(e) => setRedemptionFilters((prev) => ({ ...prev, promotionId: e.target.value }))}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 w-48"
            />
            <input
              type="text"
              placeholder="ID de cliente"
              value={redemptionFilters.clientId}
              onChange={(e) => setRedemptionFilters((prev) => ({ ...prev, clientId: e.target.value }))}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 w-48"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            {redemptionsLoading ? (
              <div className="p-12 text-center text-gray-400">Cargando...</div>
            ) : redemptions.length === 0 ? (
              <div className="p-12 text-center text-gray-400">No hay redenciones</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Promoción</th>
                    <th className="px-4 py-3">Origen</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Precio lista</th>
                    <th className="px-4 py-3">Descuento</th>
                    <th className="px-4 py-3">Código/Recompensa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {redemptions.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-600">{formatDate(r.createdAt)}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{r.promotion?.name || r.promotionId}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          r.source === "date" ? "bg-blue-100 text-blue-700" :
                          r.source === "code" ? "bg-purple-100 text-purple-700" :
                          "bg-green-100 text-green-700"
                        }`}>
                          {r.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{r.client?.name || r.clientId}</td>
                      <td className="px-4 py-3 text-gray-600">${r.listPriceUsd.toFixed(2)}</td>
                      <td className="px-4 py-3 text-pink-600 font-medium">${r.discountUsd.toFixed(2)}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {r.code?.code || r.rewardId ? `Recompensa ${r.rewardId?.slice(0, 8)}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialogs */}
      {deleting && (
        <ConfirmDialog
          title="Eliminar promoción"
          message={`¿Eliminar "${deleting.name}"? Esta acción no se puede deshacer si no hay redenciones, códigos ni recompensas asociados.`}
          confirmLabel="Eliminar"
          danger
          busy={deleteBusy}
          error={deleteError}
          onConfirm={handleDeletePromo}
          onClose={() => setDeleting(null)}
        />
      )}

      {codeDeleting && (
        <ConfirmDialog
          title="Eliminar código"
          message={`¿Eliminar el código "${codeDeleting.code}"? No se puede eliminar si tiene redenciones registradas.`}
          confirmLabel="Eliminar"
          danger
          busy={codeDeleteBusy}
          error={deleteError}
          onConfirm={handleDeleteCode}
          onClose={() => setCodeDeleting(null)}
        />
      )}

      <PhotoLightbox {...lightbox} />
    </div>
  );
}