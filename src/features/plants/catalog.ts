export type PlantId = 'plant-ficus' | 'plant-pothos' | 'plant-eucalyptus';

export type PlantKind = 'ficus' | 'pothos' | 'eucalyptus';

export interface RoomPlantProfile {
  id: PlantId;
  kind: PlantKind;
  name: string;
  commonName: string;
  latinName: string;
  spot: string;
  hoverSub: string;
  story: string;
  note: string;
  accent: string;
  accentSoft: string;
  side: 'both' | 'cinema' | 'sanctuary';
}

export const PLANT_IDS: readonly PlantId[] = [
  'plant-ficus',
  'plant-pothos',
  'plant-eucalyptus',
];

export const ROOM_PLANTS: Record<PlantId, RoomPlantProfile> = {
  'plant-ficus': {
    id: 'plant-ficus',
    kind: 'ficus',
    name: 'Oskar',
    commonName: 'Rubber Plant',
    latinName: 'Ficus elastica',
    spot: 'Beside the bed · Terracotta pot',
    hoverSub: 'Rubber Plant · Click for story',
    story:
      'Carried home on the U-Bahn in the rain as a three-leaf cutting from a tiny Sachsenhausen florist. Two winters later he stands quiet guard beside the bed, unfurling a glossy new leaf whenever the radiator hums and watching over Zuckerwatte’s afternoon naps.',
    note: 'Prefers warm morning light, dry topsoil, and never being moved once he picks a corner.',
    accent: '#42663B',
    accentSoft: 'rgba(66, 102, 59, 0.12)',
    side: 'both',
  },
  'plant-pothos': {
    id: 'plant-pothos',
    kind: 'pothos',
    name: 'Liana',
    commonName: 'Golden Pothos',
    latinName: 'Epipremnum aureum',
    spot: 'Floating shelf · Above the TV',
    hoverSub: 'Golden Pothos · Click for story',
    story:
      'A stubborn little vine gifted in a jam jar during the first unpacked week in this Frankfurt Altbau. Perched high above the TV next to Spider-Man, she trails a centimeter closer to the turntable every month—quiet proof that she prefers vinyl crackle over direct sun.',
    note: 'Forgives a missed watering, rewards a late-night record with one more heart-shaped leaf.',
    accent: '#547D47',
    accentSoft: 'rgba(84, 125, 71, 0.13)',
    side: 'cinema',
  },
  'plant-eucalyptus': {
    id: 'plant-eucalyptus',
    kind: 'eucalyptus',
    name: 'Nassim',
    commonName: 'Silver Eucalyptus',
    latinName: 'Eucalyptus cinerea',
    spot: 'Window sill · Bud vase',
    hoverSub: 'Silver Eucalyptus · Click for story',
    story:
      'Picked up at the Saturday Konstablerwache market and tucked into a wheel-thrown bud vase on the sill. Named for the Persian word for a gentle breeze, its silvery sprigs catch the draft first whenever the window cracks open—filling the desk corner with rain and cedar.',
    note: 'Stays fragrant long after drying; gently rustle its leaves to wake the scent.',
    accent: '#5A7560',
    accentSoft: 'rgba(90, 117, 96, 0.13)',
    side: 'sanctuary',
  },
};

export function isPlantId(value: unknown): value is PlantId {
  return value === 'plant-ficus' || value === 'plant-pothos' || value === 'plant-eucalyptus';
}

export function getRoomPlant(id: PlantId): RoomPlantProfile {
  return ROOM_PLANTS[id];
}
