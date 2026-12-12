import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultLibrary, normalizeGoodreadsProfile, readLibrarySettings, widgetSource } from '../src/features/library/librarySettings.ts';

const profile = 'https://www.goodreads.com/user/show/116230893';

test('normalizes public Goodreads profile links and rejects other pages or hosts', () => {
  assert.equal(normalizeGoodreadsProfile('goodreads.com/user/show/116230893/?ref=share'), profile);
  for (const invalid of ['http://goodreads.com/user/show/116230893', 'https://goodreads.com.example/user/show/116230893',
    'https://example@goodreads.com/user/show/116230893', 'https://www.goodreads.com/book/show/116230893']) {
    assert.equal(normalizeGoodreadsProfile(invalid), null);
  }
});

test('each Goodreads shelf gets a stable distinct widget identifier', () => {
  const settings = { ...defaultLibrary, profile_url: profile };
  const shelves = settings.categories.map(category => widgetSource(settings, category));
  assert.deepEqual(shelves.map(url => url.searchParams.get('shelf')), settings.categories);
  assert.equal(new Set(shelves.map(url => url.searchParams.get('widget_id'))).size, shelves.length);
  assert.equal(widgetSource(settings, 'read').href, widgetSource({ ...settings }, 'read').href);
  assert.notEqual(widgetSource({ ...settings, favorites_shelf: 'all-time' }, 'favorites').searchParams.get('widget_id'),
    widgetSource(settings, 'favorites').searchParams.get('widget_id'));
});

test('handles hidden settings and link-only mode without a widget URL', () => {
  assert.equal(readLibrarySettings(null).visible, false);
  assert.equal(readLibrarySettings({ visible: true, profile_url: 'https://example.com' }).visible, false);
  assert.equal(widgetSource({ ...defaultLibrary, profile_url: profile, widget_enabled: false }, 'read'), undefined);
});
