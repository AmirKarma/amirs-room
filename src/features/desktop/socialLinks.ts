export const SOCIAL_APPS = [
  { id: 'linkedin', name: 'LinkedIn', description: 'My professional world.' },
  { id: 'instagram', name: 'Instagram', description: 'Little moments of my life.' },
  { id: 'telegram', name: 'Telegram', description: 'Drop me a message.' },
  { id: 'whatsapp', name: 'WhatsApp', description: 'Say hello.' },
] as const;

export type SocialAppId = (typeof SOCIAL_APPS)[number]['id'];
export type SocialApp = { url: string; description: string; visible: boolean };
export type DesktopSettings = { heading: string; subtitle: string; apps: Partial<Record<SocialAppId, SocialApp>> };

export const DEFAULT_DESKTOP: DesktopSettings = {
  heading: 'Beyond this room.',
  subtitle: "Let's stay connected.",
  apps: {},
};

export function socialUrl(id: SocialAppId, value: string) {
  const input = value.trim();
  const profileDomain = { instagram: 'www.instagram.com', telegram: 't.me', whatsapp: 'wa.me', linkedin: null }[id];
  let normalized = input;
  if (profileDomain && /^@[a-z\d_.]+$/i.test(input)) normalized = 'https://' + profileDomain + '/' + input.slice(1);
  else if (/^[a-z0-9-]+(?:\.[a-z0-9-]+)+\//i.test(input)) normalized = 'https://' + input;
  let link: URL;
  try { link = new URL(normalized); } catch { return null; }
  if (link.protocol !== 'https:' || link.username || link.password || link.port) return null;
  const host = link.hostname.toLowerCase();
  const path = link.pathname.replace(/\/$/, '');
  switch (id) {
    case 'linkedin':
      return /^(www\.)?linkedin\.com$/.test(host) && /^\/in\/[a-z\d][a-z\d%-]{0,99}$/i.test(path)
        ? 'https://www.linkedin.com' + path : null;
    case 'instagram':
      return /^(www\.)?instagram\.com$/.test(host) && /^\/[a-z\d_.]{1,30}$/i.test(path)
        ? 'https://www.instagram.com' + path : null;
    case 'telegram':
      return /^(t\.me|telegram\.me)$/.test(host) && /^\/[a-z][a-z\d_]{4,31}$/i.test(path)
        ? 'https://t.me' + path : null;
    case 'whatsapp': {
      if (host === 'wa.me' && /^\/(?:[1-9]\d{6,14}|message\/[a-z\d]{4,40}|(?=[a-z\d_.]*[a-z])[a-z\d_.]{3,35})$/i.test(path)) return 'https://wa.me' + path;
      const number = link.searchParams.get('phone') ?? '';
      return host === 'api.whatsapp.com' && path === '/send' && /^[1-9]\d{6,14}$/.test(number)
        ? 'https://wa.me/' + number : null;
    }
  }
}
