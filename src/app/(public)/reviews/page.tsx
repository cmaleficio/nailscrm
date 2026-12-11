import Link from "next/link";
import { db, schema } from "@/db/index";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { publicFirstName } from "@/lib/public-name";
import { getSalonName } from "@/lib/brand";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export const metadata = {
  title: "Reseñas",
};

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const rows = db
    .select({
      id: schema.appointments.id,
      serviceName: schema.services.name,
      clientName: schema.users.name,
      rating: schema.appointments.reviewRating,
      text: schema.appointments.reviewText,
      startTime: schema.appointments.startTime,
    })
    .from(schema.appointments)
    .innerJoin(schema.services, eq(schema.appointments.serviceId, schema.services.id))
    .innerJoin(schema.users, eq(schema.appointments.clientId, schema.users.id))
    .where(
      and(
        eq(schema.appointments.reviewStatus, "approved"),
        isNotNull(schema.appointments.reviewRating)
      )
    )
    .orderBy(desc(schema.appointments.startTime), desc(schema.appointments.id))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE)
    .all();

  const hasMore = rows.length > PAGE_SIZE;
  const reviews = rows.slice(0, PAGE_SIZE);
  const salonName = getSalonName();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900">Reseñas</h1>
        <p className="mt-2 text-gray-600">
          Lo que dicen las clientas de {salonName}.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">
          Aún no hay reseñas publicadas.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-amber-500"
                  aria-label={`${r.rating ?? 0} de 5`}
                >
                  {"★".repeat(r.rating ?? 0)}
                  <span className="text-gray-300">
                    {"★".repeat(5 - (r.rating ?? 0))}
                  </span>
                </span>
                {r.startTime != null && (
                  <span className="text-xs text-gray-400">
                    {new Intl.DateTimeFormat("es-ES", {
                      dateStyle: "long",
                      timeZone: "America/Caracas",
                    }).format(new Date(r.startTime * 1000))}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-gray-900">
                {publicFirstName(r.clientName) ?? "Clienta"} · {r.serviceName}
              </p>
              {r.text && (
                <p className="mt-2 text-sm text-gray-600">{r.text}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-6 text-center">
          <Link
            href={`/reviews?page=${page + 1}`}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600 transition-colors hover:bg-gray-50"
          >
            Ver más reseñas
          </Link>
        </div>
      )}
    </div>
  );
}
