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
    skyTop: '#BDD4E8',
    skyBottom: '#F3E5CA',
    facadeColor: '#D6C6B3',
    facadeShadow: '#B9A692',
    litWindowsRatio: 0.12,
    sunbeamColor: '#FFE5BA',
    roomWash: '#E6E2DC',
    roomWashOpacity: 0.06,
    lampGlow: 0.08,
    starsOpacity: 0,
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    germanLabel: 'Nachmittag',
    clockHint: '14:00',
    skyTop: '#A4C3DF',
    skyBottom: '#E9EFF2',
    facadeColor: '#CFC2B0',
    facadeShadow: '#B3A492',
    litWindowsRatio: 0.06,
    sunbeamColor: '#FFFBF3',
    roomWash: '#EEF2F5',
    roomWashOpacity: 0.03,
    lampGlow: 0.06,
    starsOpacity: 0,
  },
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    germanLabel: 'Blaue Stunde',
    clockHint: '18:00',
    skyTop: '#263354',
    skyBottom: '#C77A64',
    facadeColor: '#565564',
    facadeShadow: '#3B3B48',
    litWindowsRatio: 0.65,
    sunbeamColor: '#8190CC',
    roomWash: '#2A3052',
    roomWashOpacity: 0.36,
    lampGlow: 0.86,
    starsOpacity: 0.55,
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    germanLabel: 'Mitternacht',
    clockHint: '00:00',
    skyTop: '#0C1222',
    skyBottom: '#1C2942',
    facadeColor: '#2B2D36',
    facadeShadow: '#1D1E25',
    litWindowsRatio: 0.42,
    sunbeamColor: '#5674AD',
    roomWash: '#121B30',
    roomWashOpacity: 0.52,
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
