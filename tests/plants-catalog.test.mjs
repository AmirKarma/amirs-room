import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANT_IDS,
  ROOM_PLANTS,
  getRoomPlant,
  isPlantId,
} from '../src/features/plants/catalog.ts';

test('room plants catalog defines all 3 indoor plants with complete stories', () => {
  assert.deepEqual(PLANT_IDS, ['plant-ficus', 'plant-pothos', 'plant-eucalyptus']);

  const names = new Set();
  for (const id of PLANT_IDS) {
    assert.equal(isPlantId(id), true);
    const plant = getRoomPlant(id);
    assert.equal(plant.id, id);
    assert.equal(plant, ROOM_PLANTS[id]);
    assert.ok(plant.name.trim().length > 0);
    assert.ok(plant.commonName.trim().length > 0);
    assert.ok(plant.latinName.trim().length > 0);
    assert.ok(plant.spot.trim().length > 0);
    assert.ok(plant.story.trim().length >= 60);
    assert.ok(plant.note.trim().length >= 15);
    names.add(plant.name);
  }
  assert.equal(names.size, 3);
});

test('isPlantId rejects non-plant hotspot identifiers', () => {
  assert.equal(isPlantId('window'), false);
  assert.equal(isPlantId('spiderman'), false);
  assert.equal(isPlantId('bookshelf'), false);
  assert.equal(isPlantId(null), false);
  assert.equal(isPlantId(undefined), false);
});
