import type { AppState, EventData, TimerData, Session, AnnouncementData, Logo } from './types'

const DEFAULT_STATE: AppState = {
  event: {
    name: 'หลักสูตรคณาจารย์นิเทศ CWIE สำหรับผู้ไม่เคยอบรม',
    subtitle: '(ฉบับปรับปรุง พ.ศ. 2566)',
    date: '25–26 สิงหาคม 2568',
    venue: 'โรงแรมแกรนด์ฟอร์จูน นครศรีธรรมราช',
    organizer: 'มหาวิทยาลัยวลัยลักษณ์',
    footerText: '',
  },
  timer: {
    status: 'idle',
    startTime: null,
    duration: 1800,
    pausedAt: null,
    label: '',
  },
  schedule: [],
  announcement: null,
  logos: [],
}

declare global {
  // eslint-disable-next-line no-var
  var __wuTimerState: AppState | undefined
}

function getState(): AppState {
  if (!global.__wuTimerState) {
    global.__wuTimerState = JSON.parse(JSON.stringify(DEFAULT_STATE)) as AppState
  }
  return global.__wuTimerState as AppState
}

export function readState(): AppState {
  return getState()
}

export function updateEvent(data: Partial<EventData>): void {
  const s = getState()
  s.event = { ...s.event, ...data }
}

export function updateTimer(data: Partial<TimerData>): void {
  const s = getState()
  s.timer = { ...s.timer, ...data }
}

export function setSchedule(sessions: Session[]): void {
  getState().schedule = sessions
}

export function setAnnouncement(a: AnnouncementData | null): void {
  getState().announcement = a
}

export function getLogos(): Logo[] {
  return getState().logos
}

export function setLogos(logos: Logo[]): void {
  getState().logos = logos
}
