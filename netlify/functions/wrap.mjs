// GET /api/wrap?id=xxxx — fetch one stored Wrapped story (share links).
import { getDatabase } from "@netlify/database";

export const config = { path: "/api/wrap" };

export default async (req) => {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[a-z0-9]{8}$/.test(id)) {
    return Response.json({ error: "Invalid link." }, { status: 400 });
  }
  const db = getDatabase();
  const rows = await db.sql`
    SELECT id, name, role, payload, created_at FROM wraps WHERE id = ${id} LIMIT 1
  `;
  if (!rows.length) {
    return Response.json({ error: "This Wrapped story was not found." }, { status: 404 });
  }
  const row = rows[0];
  return Response.json({
    id: row.id,
    name: row.name,
    role: row.role,
    story: row.payload.story,
    createdAt: row.created_at,
  });
};
