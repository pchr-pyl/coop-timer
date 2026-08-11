export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished'

export interface EventData {
  name: string
  subtitle: string
  date: string
  venue: string
  organizer: string
  footerText: string
}

export interface EventArchive {
  id: string
  name: string
  event: EventData
  savedAt: string
}

export interface TimerData {
  status: TimerStatus
  startTime: string | null
  duration: number
  pausedAt: string | null
  label: string
}

export interface Session {
  id: string
  name: string
  startTime: string
  endTime: string
  description: string
  isActive: boolean
  isArchived?: boolean
}

export interface AnnouncementData {
  message: string
  type: 'banner' | 'fullscreen'
  active: boolean
}

export interface Logo {
  id: string
  data: string
  name: string
  order: number
  isArchived?: boolean
}

export interface AppState {
  event: EventData
  timer: TimerData
  schedule: Session[]
  announcement: AnnouncementData | null
  logos: Logo[]
  eventArchives?: EventArchive[]
}

export interface StateResponse {
  event: EventData
  timer: TimerData & { remaining: number }
  schedule: Session[]
  announcement: AnnouncementData | null
  logos: Logo[]
  logosRevision: string | null
  currentSession: Session | null
  nextSession: Session | null
}
