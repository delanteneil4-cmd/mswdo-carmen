export interface Env {
  DB?: D1Database
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

export const onRequestGet = async ({ env }: { env: Env }) => {
  if (!env.DB) return json({ available: false, message: 'D1 database is not configured' })
  try {
    const row = await env.DB.prepare('SELECT data FROM site_content WHERE id = 1').first<{ data: string }>()
    return json(row ? JSON.parse(row.data) : { available: true })
  } catch (error) {
    return json({ available: false, message: 'Unable to read site content' }, 500)
  }
}

export const onRequestPut = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.DB) return json({ available: false, message: 'D1 database is not configured' }, 503)
  try {
    const data = await request.json()
    await env.DB.prepare(`INSERT INTO site_content (id, data, updated_at)
      VALUES (1, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP`)
      .bind(JSON.stringify(data)).run()
    return json({ success: true })
  } catch (error) {
    return json({ success: false, message: 'Unable to save site content' }, 500)
  }
}
