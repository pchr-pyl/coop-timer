import { neon } from '@neondatabase/serverless'
import type { AppState, EventData, TimerData, Session, AnnouncementData, Logo, EventArchive } from './types'

const DEFAULT_STATE: AppState = {
  event: {
    name: 'หลักสูตรคณาจารย์นิเทศ CWIE สำหรับผู้ไม่เคยอบรม',
    subtitle: '(ฉบับปรับปรุง พ.ศ. 2566)',
    date: '25–26 สิงหาคม 2568',
    venue: 'โรงแรมแกรนด์ฟอร์จูน นครศรีธรรมราช',
    organizer: 'มหาวิทยาลัยวลัยลักษณ์',
    footerText: '',
  },
  timer: { status: 'idle', startTime: null, duration: 1800, pausedAt: null, label: '' },
  schedule: [],
  announcement: null,
  logos: [],
  eventArchives: [],
}

let sqlClient: ReturnType<typeof neon> | null = null
let schemaReady: Promise<void> | null = null

function getSql() {
  if (!sqlClient) {
    const databaseUrl = process.env.DATABASE_URL
    if (!databaseUrl) throw new Error('DATABASE_URL is not configured')
    sqlClient = neon(databaseUrl)
  }
  return sqlClient
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql()
      await sql`CREATE TABLE IF NOT EXISTS event_timer_state (
        id text PRIMARY KEY,
        state jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`
      await sql`CREATE TABLE IF NOT EXISTS event_timer_logos (
        id text PRIMARY KEY,
        data text NOT NULL,
        name text NOT NULL,
        display_order integer NOT NULL DEFAULT 0,
        is_archived boolean NOT NULL DEFAULT false,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`

      const existing = await sql`SELECT count(*)::int AS count FROM event_timer_logos` as { count: number }[]
      const legacy = await sql`SELECT state -> 'logos' AS logos FROM event_timer_state WHERE id = 'primary'` as { logos?: Logo[] }[]
      const legacyLogos = Array.isArray(legacy[0]?.logos) ? legacy[0].logos : []
      if (existing[0]?.count === 0 && legacyLogos.length > 0) {
        for (const logo of legacyLogos) {
          await sql`INSERT INTO event_timer_logos (id, data, name, display_order, is_archived)
            VALUES (${logo.id}, ${logo.data}, ${logo.name}, ${logo.order}, ${logo.isArchived ?? false})
            ON CONFLICT (id) DO NOTHING`
        }
        await sql`UPDATE event_timer_state
          SET state = jsonb_set(state, '{logos}', '[]'::jsonb), updated_at = now()
          WHERE id = 'primary'`
      }
    })()
  }
  await schemaReady
}

function cloneDefaultState(): AppState {
  return JSON.parse(JSON.stringify(DEFAULT_STATE)) as AppState
}

export async function readState(): Promise<AppState> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`SELECT state FROM event_timer_state WHERE id = 'primary'` as { state: AppState }[]
  if (rows[0]?.state) return rows[0].state

  const state = cloneDefaultState()
  await sql`INSERT INTO event_timer_state (id, state) VALUES ('primary', ${JSON.stringify(state)}::jsonb) ON CONFLICT (id) DO NOTHING`
  return state
}

async function writeState(state: AppState): Promise<void> {
  await ensureSchema()
  const sql = getSql()
  await sql`INSERT INTO event_timer_state (id, state, updated_at)
    VALUES ('primary', ${JSON.stringify(state)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = EXCLUDED.updated_at`
}

export async function updateEvent(data: Partial<EventData>): Promise<void> {
  const state = await readState()
  state.event = { ...state.event, ...data }
  await writeState(state)
}

export async function getEventArchives(): Promise<EventArchive[]> {
  return (await readState()).eventArchives ?? []
}

export async function saveEventArchive(name: string, event: EventData): Promise<EventArchive> {
  const state = await readState()
  const archive: EventArchive = {
    id: `event_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    event,
    savedAt: new Date().toISOString(),
  }
  state.event = event
  state.eventArchives = [...(state.eventArchives ?? []), archive]
  await writeState(state)
  return archive
}

export async function deleteEventArchive(id: string): Promise<void> {
  const state = await readState()
  state.eventArchives = (state.eventArchives ?? []).filter(archive => archive.id !== id)
  await writeState(state)
}

export async function updateTimer(data: Partial<TimerData>): Promise<void> {
  const state = await readState()
  state.timer = { ...state.timer, ...data }
  await writeState(state)
}

export async function mutateTimer(mutator: (timer: TimerData) => Partial<TimerData>): Promise<TimerData> {
  const state = await readState()
  state.timer = { ...state.timer, ...mutator(state.timer) }
  await writeState(state)
  return state.timer
}

export async function setSchedule(sessions: Session[]): Promise<void> {
  const state = await readState()
  state.schedule = sessions
  await writeState(state)
}

export async function setAnnouncement(announcement: AnnouncementData | null): Promise<void> {
  const state = await readState()
  state.announcement = announcement
  await writeState(state)
}

export async function getLogos(): Promise<Logo[]> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`SELECT id, data, name, display_order, is_archived
    FROM event_timer_logos ORDER BY display_order ASC, id ASC` as {
      id: string; data: string; name: string; display_order: number; is_archived: boolean
    }[]
  return rows.map(row => ({ id: row.id, data: row.data, name: row.name, order: row.display_order, isArchived: row.is_archived }))
}

export async function getActiveLogos(): Promise<Logo[]> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`SELECT id, data, name, display_order
    FROM event_timer_logos WHERE is_archived = false ORDER BY display_order ASC, id ASC` as {
      id: string; data: string; name: string; display_order: number
    }[]
  return rows.map(row => ({ id: row.id, data: row.data, name: row.name, order: row.display_order }))
}

export async function getLogosRevision(): Promise<string | null> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`SELECT MAX(updated_at)::text AS revision FROM event_timer_logos` as { revision: string | null }[]
  return rows[0]?.revision ?? null
}

export async function addLogo(data: string, name: string): Promise<Logo> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`SELECT COALESCE(MAX(display_order), -1) + 1 AS next_order FROM event_timer_logos` as { next_order: number }[]
  const logo: Logo = {
    id: `logo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    data,
    name,
    order: rows[0]?.next_order ?? 0,
  }
  await sql`INSERT INTO event_timer_logos (id, data, name, display_order, is_archived)
    VALUES (${logo.id}, ${logo.data}, ${logo.name}, ${logo.order}, false)`
  return logo
}

export async function setLogoArchived(id: string, isArchived: boolean): Promise<boolean> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`UPDATE event_timer_logos SET is_archived = ${isArchived}, updated_at = now()
    WHERE id = ${id} RETURNING id` as { id: string }[]
  return rows.length > 0
}

export async function deleteLogo(id: string): Promise<boolean> {
  await ensureSchema()
  const sql = getSql()
  const rows = await sql`DELETE FROM event_timer_logos WHERE id = ${id} RETURNING id` as { id: string }[]
  return rows.length > 0
}

export async function setLogos(logos: Logo[]): Promise<void> {
  await ensureSchema()
  const sql = getSql()
  const existing = await sql`SELECT id FROM event_timer_logos` as { id: string }[]
  const ids = new Set(logos.map(logo => logo.id))
  for (const logo of logos) {
    await sql`INSERT INTO event_timer_logos (id, data, name, display_order, is_archived, updated_at)
      VALUES (${logo.id}, ${logo.data}, ${logo.name}, ${logo.order}, ${logo.isArchived ?? false}, now())
      ON CONFLICT (id) DO UPDATE SET
        data = EXCLUDED.data, name = EXCLUDED.name, display_order = EXCLUDED.display_order,
        is_archived = EXCLUDED.is_archived, updated_at = now()`
  }
  for (const logo of existing) {
    if (!ids.has(logo.id)) await sql`DELETE FROM event_timer_logos WHERE id = ${logo.id}`
  }
}
