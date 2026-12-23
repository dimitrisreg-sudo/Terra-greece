import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enlargedPhotoURL } from '../js/features/species/photo-viewer.js';
test('larger rendition preserves the verified Commons file and iNaturalist photo ID', () => {
  const commons='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Quercus_robur.jpg/500px-Quercus_robur.jpg';
  assert.equal(enlargedPhotoURL(commons),commons.replace('/500px-', '/1280px-'));
  const inat='https://inaturalist-open-data.s3.amazonaws.com/photos/96387493/medium.jpg';
  assert.equal(enlargedPhotoURL(inat),inat.replace('/medium.jpg','/large.jpg'));
  const original='https://upload.wikimedia.org/wikipedia/commons/a/af/Quercus_robur.jpg';
  assert.equal(enlargedPhotoURL(original),original);
  for(const u of ['blob:https://example.com/abc','http://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/a.jpg/500px-a.jpg','https://example.com/photos/123/medium.jpg','https://inaturalist-open-data.s3.amazonaws.com/photos/abc/medium.jpg']) assert.equal(enlargedPhotoURL(u),u);
});
