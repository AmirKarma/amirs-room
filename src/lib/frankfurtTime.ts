export type TimePhase = 'morning' | 'afternoon' | 'twilight' | 'midnight';

export interface TimePhaseMeta {
  id: TimePhase;
  label: string;
  germanLabel: string;
  clockHint: string;
  skyTop: string;
  skyBottom: string;
  facadeColor: string;
  facadeShadow: string;
  litWindowsRatio: number;
  sunbeamColor: string;
  roomWash: string;
  roomWashOpacity: number;
  lampGlow: number;
  starsOpacity: number;
}

export const TIME_PHASES: Record<TimePhase, TimePhaseMeta> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    germanLabel: 'Morgenlicht',
    clockHint: '08:00',
    skyTop: '#BFD3E4',
    skyBottom: '#F1E4CA',
    facadeColor: '#D6C6B3',
    facadeShadow: '#B9A692',
    litWindowsRatio: 0.12,
    sunbeamColor: '#FCE8BC',
    roomWash: '#FFF3DA',
    roomWashOpacity: 0.08,
    lampGlow: 0.15,
    starsOpacity: 0,
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    germanLabel: 'Nachmittag',
    clockHint: '14:00',
    skyTop: '#A8C4DC',
    skyBottom: '#E6ECEF',
    facadeColor: '#CFC2B0',
    facadeShadow: '#B3A492',
    litWindowsRatio: 0.08,
    sunbeamColor: '#FFF5DD',
    roomWash: '#FFF9EC',
    roomWashOpacity: 0.04,
    lampGlow: 0.25,
    starsOpacity: 0,
  },
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    germanLabel: 'Blaue Stunde',
    clockHint: '18:00',
    skyTop: '#293855',
    skyBottom: '#C87854',
    facadeColor: '#565564',
    facadeShadow: '#3B3B48',
    litWindowsRatio: 0.65,
    sunbeamColor: '#E59F65',
    roomWash: '#242A40',
    roomWashOpacity: 0.34,
    lampGlow: 0.9,
    starsOpacity: 0.55,
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    germanLabel: 'Mitternacht',
    clockHint: '00:00',
    skyTop: '#0E1320',
    skyBottom: '#1F2A3E',
    facadeColor: '#2B2D36',
    facadeShadow: '#1D1E25',
    litWindowsRatio: 0.42,
    sunbeamColor: '#8AA7C9',
    roomWash: '#121520',
    roomWashOpacity: 0.54,
    lampGlow: 1.0,
    starsOpacity: 1,
  },
};

export const PHASE_ORDER: TimePhase[] = ['morning', 'afternoon', 'twilight', 'midnight'];

export function getFrankfurtNow(): {
  hour: number;
  minute: number;
  month: number;
  formattedTime: string;
  phase: TimePhase;
  isDecember: boolean;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    month: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 18);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? 12);

  let phase: TimePhase = 'afternoon';
  if (hour >= 6 && hour < 11) {
    phase = 'morning';
  } else if (hour >= 11 && hour < 16) {
    phase = 'afternoon';
  } else if (hour >= 16 && hour < 21) {
    phase = 'twilight';
  } else {
    phase = 'midnight';
  }

  const formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return {
    hour,
    minute,
    month,
    formattedTime,
    phase,
    isDecember: month === 12 || month === 1,
  };
}
