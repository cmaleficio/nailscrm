"use client";

import { useState, useEffect } from "react";

type FilterPillsProps = {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  filters?: Array<{ key: string; label: string }>;
};

export function FilterPills({ activeFilter, onFilterChange, filters: propFilters }: FilterPillsProps) {
  const [filters, setFilters] = useState(propFilters ?? [{ key: "", label: "Todas" }]);

  useEffect(() => {
    if (propFilters) {
      setFilters(propFilters);
      return;
    }
    fetch("/api/services?includeInactive=1")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Array<{ id: string; name: string; isActive: number }>) => {
        const active = data.filter((s) => s.isActive === 1);
        const names = [...new Set(active.map((s) => s.name).filter(Boolean))];
        setFilters([
          { key: "", label: "Todas" },
          ...names.map((n) => ({ key: n, label: n })),
        ]);
      })
      .catch(() => setFilters([{ key: "", label: "Todas" }]));
  }, [propFilters]);

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onFilterChange(f.key)}
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors ${
            activeFilter === f.key
              ? "bg-pink-main text-gray-900"
              : "bg-gray-soft text-gray-600 hover:bg-gray-200"
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
