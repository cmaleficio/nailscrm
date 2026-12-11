import { auth } from "@/lib/auth";
import { Header } from "@/components/Header";
import { db, schema } from "@/db/index";
import { asc, eq } from "drizzle-orm";

function getBrandData() {
  const rows = db.select().from(schema.brandSettings).all();
  const defaults = { name: "DreamNails Studio", logo_url: "", gallery_image_fit: "cover" };
  const map: Record<string, string> = { ...defaults };
  for (const r of rows) {
    if (r.value !== null) map[r.key] = r.value;
  }
  return map;
}

function getNavItems() {
  return db
    .select()
    .from(schema.navItems)
    .where(eq(schema.navItems.isActive, 1))
    .orderBy(asc(schema.navItems.position))
    .all();
}

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const brand = getBrandData();
  const navItems = getNavItems();

  return (
    <>
      {/* Las etiquetas de analítica NO se montan aquí: viven en el <head> del
          layout raíz, que es el único able de escribirlo. El portal del cliente
          sí las recibe porque el proxy lo marca como scope público. */}
      <Header
        user={session?.user ?? null}
        salonName={brand.name}
        salonLogo={brand.logo_url}
        navItems={navItems}
      />
      <main className="flex-1">{children}</main>
    </>
  );
}
