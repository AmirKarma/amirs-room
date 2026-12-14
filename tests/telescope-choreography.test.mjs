import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRoutine, samplePose, SCENES } from '../src/features/telescope/choreography.ts';

test('every telescope activity returns to the same standing staging pose', () => {
  const start = samplePose(SCENES[0], 0);
  for (const scene of SCENES) {
    const end = samplePose(scene, scene.seconds);
    assert.deepEqual(end.hip, start.hip, scene.name);
    assert.ok(end.feet.flat().every((value, i) => Math.abs(value - start.feet.flat()[i]) < 1e-8), scene.name);
    assert.deepEqual(end.dome, start.dome, scene.name);
    assert.deepEqual(end.can, start.can, scene.name);
    for (let time = 0; time <= scene.seconds; time += 1 / 60) {
      const pose = samplePose(scene, time);
      assert.ok(pose.feet.every(([, y]) => y <= -5), `${scene.name} at ${time.toFixed(2)}s`);
    }
  }
});

test('the glass is raised clear of the rose before crossing it and set aside while watering', () => {
  const scene = SCENES.find(({ name }) => name === 'Rose and glass');
  let poured = false;
  for (let time = 0; time <= scene.seconds; time += 1 / 60) {
    const { dome, pour } = samplePose(scene, time);
    if (dome[0] > 69.5 && dome[0] < 102) assert.ok(dome[1] < -54);
    if (pour > 0) {
      poured = true;
      assert.deepEqual(dome, [106, 0]);
    }
  }
  assert.ok(poured);
});

test('the weighted telescope routine visits every activity with stillness between them', () => {
  const routine = createRoutine(() => 0.41);
  const seen = new Set();
  let previous = '';
  for (let elapsed = 0; elapsed < 600; elapsed += .25) {
    const { name } = routine.advance(.25);
    if (name === previous) continue;
    if (previous && name !== 'Stillness') assert.equal(previous, 'Stillness');
    if (name !== 'Stillness') seen.add(name);
    previous = name;
  }
  assert.deepEqual(seen, new Set(SCENES.map(({ name }) => name)));
});
