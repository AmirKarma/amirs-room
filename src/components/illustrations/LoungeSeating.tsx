import { useId } from 'react';
import { isoA, isoB } from '../../lib/iso';

// The far side exposes the upholstered outer shell. Both drawings keep the
// existing floor anchors so Lili and the surrounding objects stay registered.
export function LoungeSeating({ reverse = false }: { reverse?: boolean }) {
  const id = useId();
  const paint = (key: string) => `url(#${id}-${key})`;
  const anchor = reverse ? isoB : isoA;
  const chair = anchor(2.15, 0, 4.22), stool = anchor(3.56, 0, 3.74);
  // One perimeter runs from the shoulders around the bend and the rolled front lip.
  const body = 'M-43-99 Q-47-114-38-115 Q-29-116-20-110 Q-6-115 10-111 Q26-119 33-112 Q36-110 37-99 L43-59 Q46-51 45-43 Q46-34 34-28 Q12-16-13-16 Q-39-15-46-27 Q-51-37-44-44 Q-34-53-33-58 Q-31-65-35-76Z';
  const seat = 'M-47-39 Q-49-48-36-54 Q-28-59-22-56 Q-9-64 4-61 Q10-63 16-62 Q35-65 42-52 Q49-42 37-35 Q23-25-8-23 Q-38-20-45-31Z';
  const foot = 'M-34-31 Q-39-39-26-44 Q-4-55 19-46 Q32-43 35-36 Q37-27 21-22 Q-2-15-23-21 Q-31-24-34-31Z';
  const outer = 'M-39-87 Q-42-97-31-100 Q-4-106 25-97 Q35-94 36-85 L32-43 Q31-29 17-28 Q-6-27-25-39 Q-34-45-35-59Z';
  const bolsterLeft = 'M-42-99 Q-45-111-34-107 Q-25-107-20-102 Q-17-97-17-89 Q-18-80-13-73 Q-9-66-9-57 Q-9-51-5-45 L-22-41 Q-28-45-31-56Z';
  const bolsterRight = 'M11-103 Q18-109 29-108 Q34-109 35-99 L41-60 Q42-52 37-47 L21-47 Q17-54 18-61 Q18-68 14-74 Q10-82 12-89 Q13-96 11-103Z';
  const pads = [
    'M-18-101 Q-10-107 5-105 Q10-104 10-98 L10-89 Q0-91-15-85 Q-14-95-18-101Z',
    'M-15-83 Q-5-90 10-87 Q12-81 14-75 L14-72 Q2-74-11-68 Q-15-74-15-83Z',
    'M-10-66 Q3-73 15-70 Q18-66 16-59 Q16-54 20-49 L-5-43 Q-7-51-8-57Z',
  ];
  function base(scale: number) {
    return <g transform={`scale(${scale})`} stroke="#242523" strokeWidth="0.8" strokeLinejoin="round">
      <ellipse cx="0" cy="1" rx="40" ry="12" fill="#382c20" opacity=".14" stroke="none"/>
      <path d="M-3-10L-24-12 -25-10 -4-6 28-10 29-13 3-10Z" fill="#353631"/>
      <path d="M-3-31 Q0-33 3-31L4-10 34 1 34 4 2-4 -26 9 -29 8 -28 5 -4-9Z" fill="#292b28"/>
      <path d="M-2-27V-12 M4-8L28 1" stroke="#626258" fill="none" strokeWidth=".7"/>
    </g>;
  }
  function ribs(shape: string, key: string, y: number, count: number, tilt: number) {
    return <g clipPath={paint(key)}>
      <clipPath id={`${id}-${key}`}><path d={shape}/></clipPath>
      {Array.from({ length: count }, (_, i) => {
        const height = y + i * 3.1 + 0.26 * Math.sin(i * 2.4);
        const bow = 3 + 0.7 * Math.cos(i * 0.47);
        return <path key={i}
          d={`M-52 ${height} Q-20 ${height + bow} 0 ${height + 2} T50 ${height + tilt}`}
          fill="none" stroke="#424c35" strokeWidth=".55" opacity={0.28 + 0.07 * Math.cos(i * 1.8)}/>;
      })}
    </g>;
  }
  return <g strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <clipPath id={`${id}-foot-ribs`}><path d={foot}/></clipPath>
      <linearGradient id={`${id}-cloth`} x1="0" x2=".8" y1="0" y2="1">
        <stop stopColor="#91956c"/><stop offset=".44" stopColor="#78805a"/><stop offset="1" stopColor="#4a523a"/>
      </linearGradient>
      <radialGradient id={`${id}-panel`} cy=".35" r=".7">
        <stop stopColor="#b2b48a" stopOpacity=".56"/>
        <stop offset=".62" stopColor="#a1a57c" stopOpacity=".21"/>
        <stop offset="1" stopColor="#363e2b" stopOpacity=".24"/>
      </radialGradient>
      <linearGradient id={`${id}-roll`} x1="0" x2="1" y1=".1" y2="0">
        <stop stopColor="#515a3c"/><stop offset=".25" stopColor="#828b61"/>
        <stop offset=".50" stopColor="#949a6d"/><stop offset=".83" stopColor="#788156"/>
        <stop offset="1" stopColor="#475039"/>
      </linearGradient>
      <linearGradient id={`${id}-quilt`} x2=".12" y2="1">
        <stop stopColor="#50593c"/><stop offset=".27" stopColor="#949a73"/>
        <stop offset=".54" stopColor="#848e63"/><stop offset="1" stopColor="#586143"/>
      </linearGradient>
      <radialGradient id={`${id}-hollow`} cx=".49" cy=".52" r=".57">
        <stop offset=".30" stopColor="#535e3f"/><stop offset=".57" stopColor="#606c49"/>
        <stop offset=".83" stopColor="#91986a"/><stop offset="1" stopColor="#76815a"/>
      </radialGradient>
      <linearGradient id={`${id}-shell`} x2=".15" y2="1">
        <stop stopColor="#757d55"/><stop offset="1" stopColor="#475039"/>
      </linearGradient>
    </defs>
    <g transform={`translate(${stool.x} ${stool.y}) scale(${reverse ? -1 : 1} 1)`}>
      {base(.79)}
      <path d="M-35-37 Q-35-44-21-47 Q3-54 21-45 Q37-39 36-32 Q37-20 23-16 Q1-8-20-14 Q-34-18-35-27Z"
        fill={paint('shell')} stroke="#454b34" strokeWidth="1.1"/>
      <path d={foot} fill={paint('hollow')} opacity=".79"/>
      <g clipPath={paint('foot-ribs')}>
        {Array.from({ length: 14 }, (_, i) => {
          const y = -53 + i * 2.8;
          const dip = 6 * Math.exp(-(((y + 35) / 8) ** 2));
          return <path key={i} d={`M-38 ${y} Q-24 ${y+6} -16 ${y+4} C-8 ${y+3+dip} 7 ${y+2+dip} 15 ${y-1} Q26 ${y-6} 37 ${y-5}`}
            fill="none" stroke="#414b33" strokeWidth=".53" opacity=".34"/>;
        })}
      </g>

    </g>
    <g transform={`translate(${chair.x} ${chair.y})`}>
      {base(1)}
      <path d={reverse ? seat : body} fill={paint('cloth')} stroke="#475039" strokeWidth="1.2"/>
      {!reverse && <g transform="translate(0 3.6) scale(1 1.08)">
        {[bolsterLeft, bolsterRight].map((shape, i) => <g key={shape}>
          <path d={shape} fill={paint('roll')} stroke="#49533a" strokeWidth=".8"/>
          {ribs(shape, `bolster-${i}`, -121, 30, i ? -12 : 5)}
        </g>)}
        {pads.map((shape, i) => <g key={shape}>
          <path d={shape} fill={paint('quilt')} stroke="#4b543a" strokeWidth=".75"/>
          {ribs(shape, `quilt-${i}`, -119 + i * 17, 15, -7)}
        </g>)}
        <path d="M-15-84 Q-5-88 9-88 M-10-67 Q1-71 14-71" fill="none"
          stroke="#bac1a2" strokeWidth=".59" strokeDasharray="1.25 1.8" opacity=".67"/>
      </g>}
      <g fill={paint('panel')}>
        <path d="M-44-44 Q-41-50-30-53 Q-26-45-19-40 Q-13-34-13-29 Q-37-23-44-34Z"/>
        <path d="M-26-54 Q-13-60 0-58 Q3-51 12-47 Q21-42 24-34 Q9-29-9-28 Q-11-37-18-42Z"/>
        <path d="M4-59 Q27-62 38-52 Q44-45 30-37 Q26-44 17-49Z"/>
      </g>
      <path d="M-10-59 Q-8-55-14-52 Q-21-47-17-41 Q-12-37-11-27 M16-61 Q22-56 16-53 Q12-50 17-47 Q24-41 26-33" fill="none" stroke="#535a40" strokeOpacity=".64" strokeWidth=".88"/>
      {ribs(seat,'seat-ribs',-66,17,-11)}

      {reverse && <g transform="translate(0 3.6) scale(1 1.08)">
        <path d={outer} fill={paint('shell')} stroke="#414934" strokeWidth="1.5"/>
        {ribs(outer,'shell-ribs',-110,29,6)}
        <path d="M-37-91 Q-35-99-22-99 Q2-102 25-95 Q31-93 32-84 L28-44 Q27-34 20-32" fill="none" stroke="#929672" strokeWidth="1.1"/>
      </g>}
    </g>
  </g>;
}
