export type Lang = 'tr' | 'en' | 'fr' | 'de' | 'mi';
export type TabKey = 'schedule' | 'speakers' | 'qr' | 'map' | 'qa' | 'certificate' | 'admin';
export type BadgeCategory = 'Attendee' | 'Speaker' | 'Developer' | 'Organizer';
export type CheckinType = 'check-in' | 'kit';

export interface ConferenceDay {
  id: number;
  dateTr: string;
  dateEn: string;
  labelTr: string;
  labelEn: string;
}

export interface HallOption {
  id: string;
  tr: string;
  en: string;
}

export interface SessionItem {
  id: string;
  day: number;
  time: string;
  hall: string;
  isLive: boolean;
  speakerIds: string[];
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  slidesUrl?: string;
  recordingUrl?: string;
}

export interface SessionRatingSummary {
  avg: number;
  count: number;
}

export interface SpeakerItem {
  id: string;
  name: string;
  roleTr: string;
  roleEn: string;
  org: string;
  country: string;
  flag: string;
  initials: string;
  color: string;
  tags: string[];
  bioTr: string;
  bioEn: string;
}

export interface VenueZoneItem {
  id: string;
  zoneKey: string;
  titleTr: string;
  titleEn: string;
  badge: string;
  descTr: string;
  descEn: string;
  dirTr: string;
  dirEn: string;
  wifi: string;
  nextSessionId: string;
}

export interface AnnouncementItem {
  id: string;
  authorId: string;
  titleTr: string;
  titleEn: string;
  bodyTr: string;
  bodyEn: string;
  timeLabel: string;
  targetTab?: TabKey;
  targetSessionId?: string;
  createdAt?: unknown;
}

export interface AttendeeBadge {
  uid: string;
  name: string;
  org: string;
  badgeCategory: BadgeCategory;
  country: string;
  regId: string;
  updatedAt?: unknown;
}

export interface CheckInLog {
  id: string;
  attendeeUid: string;
  regId: string;
  attendeeName: string;
  attendeeOrg: string;
  checkinType: CheckinType;
  scannedByUid: string;
  timeLabel: string;
  createdAt?: unknown;
}

export interface QaQuestion {
  id: string;
  sessionId: string;
  authorId: string;
  authorName: string;
  text: string;
  votes: number;
  voterIds: string[];
  approved: boolean;
  answered: boolean;
  pinned: boolean;
  createdAt?: unknown;
}

export interface BootstrapPayload {
  version?: number;
  sessions: SessionItem[];
  speakers: SpeakerItem[];
  venues: VenueZoneItem[];
  announcements: AnnouncementItem[];
  questions: QaQuestion[];
}
