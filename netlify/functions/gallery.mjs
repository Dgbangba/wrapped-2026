// GET /api/gallery — latest public Wrapped stories for the gallery wall.
import { getDatabase } from "@netlify/database";

export const config = { path: "/api/gallery" };

export default async () => {
  const db = getDatabase();
  const rows = await db.sql`
    SELECT id, name, role, title, payload, created_at
    FROM wraps
    WHERE public = TRUE
    ORDER BY created_at DESC
    LIMIT 24
  `;
  return Response.json({
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role,
      title: r.title,
      personality: r.payload?.story?.personality?.name ?? "",
      shareText: r.payload?.story?.shareText ?? "",
      createdAt: r.created_at,
    })),
  });
};
