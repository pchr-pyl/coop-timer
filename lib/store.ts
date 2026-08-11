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
    schemaReady = getSql()`CREATE TABLE IF NOT EXISTS event_timer_state (
      id text PRIMARY KEY,
      state jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`.then(() => undefined)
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
  return (await readState()).logos
}

export async function setLogos(logos: Logo[]): Promise<void> {
  const state = await readState()
  state.logos = logos
  await writeState(state)
}
