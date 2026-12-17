import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANT_IDS,
  ROOM_PLANTS,
  getRoomPlant,
  isPlantId,
} from '../src/features/plants/catalog.ts';

test('room plants catalog defines Azizam, Amir, and Nam-Nam with personal stories', () => {
  assert.deepEqual(PLANT_IDS, ['plant-ficus', 'plant-pothos', 'plant-eucalyptus']);
  assert.equal(getRoomPlant('plant-ficus').name, 'Azizam');
  assert.equal(getRoomPlant('plant-eucalyptus').name, 'Amir');
  assert.equal(getRoomPlant('plant-pothos').name, 'Nam-Nam');

  for (const id of PLANT_IDS) {
    assert.equal(isPlantId(id), true);
    const plant = getRoomPlant(id);
    assert.equal(plant, ROOM_PLANTS[id]);
    assert.ok(plant.name.trim().length > 0);
    assert.ok(plant.persianName.trim().length > 0);
    assert.ok(plant.story.trim().length >= 80);
  }
});

test('isPlantId rejects non-plant hotspot identifiers', () => {
  assert.equal(isPlantId('window'), false);
  assert.equal(isPlantId('spiderman'), false);
  assert.equal(isPlantId('bookshelf'), false);
  assert.equal(isPlantId(null), false);
  assert.equal(isPlantId(undefined), false);
});
