export type PlantId = 'plant-ficus' | 'plant-pothos' | 'plant-eucalyptus';

export type PlantKind = 'ficus' | 'pothos' | 'eucalyptus';

export interface RoomPlantProfile {
  id: PlantId;
  kind: PlantKind;
  name: string;
  persianName: string;
  hoverSub: string;
  story: string;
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
    name: 'Azizam',
    persianName: 'عزیزم',
    hoverSub: 'Click to read',
    story:
      'Azizam was the very first plant I bought for my home. You might know the word from Ed Sheeran’s song—it’s Persian for someone who truly matters to you, and this plant is my dear one :)',
    side: 'both',
  },
  'plant-eucalyptus': {
    id: 'plant-eucalyptus',
    kind: 'eucalyptus',
    name: 'Amir',
    persianName: 'امیر',
    hoverSub: 'Click to read',
    story:
      'Sometimes you forget to care for yourself—or even forget yourself altogether. In a really hard season, I thought: what if I buy a plant and give it my own name, so taking care of it means taking care of myself? Amir has stayed with me through all the hard days for a year and a half now.',
    side: 'sanctuary',
  },
  'plant-pothos': {
    id: 'plant-pothos',
    kind: 'pothos',
    name: 'Nam-Nam',
    persianName: 'نم‌نم',
    hoverSub: 'Click to read',
    story:
      'This plant didn’t have a name yet, so I’m calling it Nam-Nam—like the soft drizzle of rain in Persian. It lived in this room before I did and watched someone else’s life unfold, and whenever I look at its trailing leaves it reminds me of gentle rain falling slowly from above.',
    side: 'cinema',
  },
};

export function isPlantId(value: unknown): value is PlantId {
  return value === 'plant-ficus' || value === 'plant-pothos' || value === 'plant-eucalyptus';
}

export function getRoomPlant(id: PlantId): RoomPlantProfile {
  return ROOM_PLANTS[id];
}
