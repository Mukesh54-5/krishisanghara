import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_AGRICULTURE_ITEMS, type SeedAgricultureItem } from './seedData.ts';
import { EXTRA_SOIL_ITEMS } from './extraSoilsData.ts';
import { EXTRA_ANIMAL_ITEMS } from './extraAnimalsData.ts';
import { EXTRA_ORGANIC_ITEMS } from './extraOrganicData.ts';
import { EXTRA_INORGANIC_ITEMS } from './extraInorganicData.ts';
import { EXTRA_TECHNOLOGY_ITEMS } from './extraTechnologiesData.ts';
import { balanceDetailColumns } from '../utils/agricultureDetailsLayout.ts';
import { createMockDb } from './mockDb.ts';
import { agricultureItems } from './schema.ts';
import { syncAgricultureItems } from './seed.ts';

const SECTION_EXPECTATIONS: Array<{
  section: SeedAgricultureItem['section'];
  extraItems: SeedAgricultureItem[];
  expectedTotal: number;
  expectedExtraPerCategory: number;
  categories: readonly string[];
}> = [
  {
    section: 'soil',
    extraItems: EXTRA_SOIL_ITEMS,
    expectedTotal: 92,
    expectedExtraPerCategory: 20,
    categories: [
      'Major Upland & Plains Soils',
      'Coastal & Hill Soils',
      'Problem Soils & Reclamation',
      'Arid & Desert Soils',
    ],
  },
  {
    section: 'animal',
    extraItems: EXTRA_ANIMAL_ITEMS,
    expectedTotal: 132,
    expectedExtraPerCategory: 30,
    categories: [
      'Dairy Livestock',
      'Small Ruminants',
      'Poultry & Avian',
      'Allied Livestock & Aquaculture',
    ],
  },
  {
    section: 'organic',
    extraItems: EXTRA_ORGANIC_ITEMS,
    expectedTotal: 90,
    expectedExtraPerCategory: 20,
    categories: [
      'Organic Manures',
      'Biofertilizers & Green Manure',
      'Natural Farming',
      'Organic Pest & Crop Systems',
    ],
  },
  {
    section: 'inorganic',
    extraItems: EXTRA_INORGANIC_ITEMS,
    expectedTotal: 70,
    expectedExtraPerCategory: 20,
    categories: [
      'Primary Macronutrients',
      'Secondary & Micronutrients',
      'INM & Safe Stewardship',
    ],
  },
  {
    section: 'technology',
    extraItems: EXTRA_TECHNOLOGY_ITEMS,
    expectedTotal: 116,
    expectedExtraPerCategory: 20,
    categories: [
      'Irrigation Technologies',
      'Protected Cultivation',
      'Agricultural Machinery',
      'Precision & Digital Agriculture',
      'Foreign & Global AgTech',
    ],
  },
];

test('each expanded agriculture section satisfies exact per-category expansion counts without duplicates', () => {
  for (const cfg of SECTION_EXPECTATIONS) {
    const allInSection = INITIAL_AGRICULTURE_ITEMS.filter((i) => i.section === cfg.section);
    assert.equal(
      allInSection.length,
      cfg.expectedTotal,
      `Expected ${cfg.expectedTotal} total items in "${cfg.section}", got ${allInSection.length}`
    );

    assert.equal(
      cfg.extraItems.length,
      cfg.expectedExtraPerCategory * cfg.categories.length,
      `Expected ${cfg.expectedExtraPerCategory * cfg.categories.length} new items in "${cfg.section}"`
    );

    const extraCatCounts = new Map<string, number>();
    for (const item of cfg.extraItems) {
      const cat = item.details.Category;
      assert.ok(cfg.categories.includes(cat), `Unexpected category "${cat}" for ${item.slug}`);
      extraCatCounts.set(cat, (extraCatCounts.get(cat) ?? 0) + 1);
    }

    for (const cat of cfg.categories) {
      assert.equal(
        extraCatCounts.get(cat) ?? 0,
        cfg.expectedExtraPerCategory,
        `Expected ${cfg.expectedExtraPerCategory} new items in ${cfg.section} -> "${cat}"`
      );
    }
  }
});

test('all 800 seeded agriculture entries have unique slugs, unique titles, unique valid local images, and balanced columns', () => {
  assert.equal(INITIAL_AGRICULTURE_ITEMS.length, 800);

  const seenSlugs = new Set<string>();
  const seenTitles = new Set<string>();
  const seenImageUrls = new Set<string>();
  const allFileHashes = new Map<string, string>();
  const extraFileHashes = new Set<string>();

  const hasValidImageHeader = (buf: Buffer): boolean => {
    if (buf.length < 12) return false;
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isWebp =
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    return isJpeg || isPng || isWebp;
  };

  const extraSlugSet = new Set([
    ...EXTRA_SOIL_ITEMS,
    ...EXTRA_ANIMAL_ITEMS,
    ...EXTRA_ORGANIC_ITEMS,
    ...EXTRA_INORGANIC_ITEMS,
    ...EXTRA_TECHNOLOGY_ITEMS,
  ].map((x) => x.slug));

  for (const item of INITIAL_AGRICULTURE_ITEMS) {
    assert.ok(!seenSlugs.has(item.slug), `Duplicate slug across agriculture items: ${item.slug}`);
    seenSlugs.add(item.slug);

    const normalizedTitle = item.title.trim().toLowerCase();
    assert.ok(!seenTitles.has(normalizedTitle), `Duplicate title across agriculture items: ${item.title}`);
    seenTitles.add(normalizedTitle);

    assert.ok(item.subtitle.trim().length > 0, `Missing subtitle for ${item.slug}`);
    assert.ok(item.summary.trim().length >= 30, `Summary too short for ${item.slug}`);
    assert.ok(Array.isArray(item.highlights) && item.highlights.length >= 2, `Need >= 2 highlights for ${item.slug}`);

    assert.ok(item.imageUrl.startsWith('/src/assets/images/'), `Invalid imageUrl path on ${item.slug}: ${item.imageUrl}`);
    assert.ok(!seenImageUrls.has(item.imageUrl), `Duplicate imageUrl "${item.imageUrl}" on ${item.slug}`);
    seenImageUrls.add(item.imageUrl);

    const diskPath = path.join(process.cwd(), item.imageUrl.slice(1));
    assert.ok(fs.existsSync(diskPath), `Missing image file on disk for ${item.slug}: ${diskPath}`);
    const buf = fs.readFileSync(diskPath);
    assert.ok(buf.length >= 3000, `Image asset too small/corrupt (${buf.length} bytes) for ${item.slug}`);
    assert.ok(hasValidImageHeader(buf), `Invalid/corrupt image format header on ${item.slug}`);

    const dims = getImageDimensions(buf);
    assert.ok(dims, `Could not parse image dimensions for ${item.slug}`);
    const aspectRatio = dims.width / dims.height;
    assert.ok(
      aspectRatio >= 0.45 && aspectRatio <= 3.0,
      `Extreme aspect ratio (${dims.width}x${dims.height}, AR=${aspectRatio.toFixed(2)}) on ${item.slug}`
    );

    const md5 = crypto.createHash('md5').update(buf).digest('hex');
    const prevOwner = allFileHashes.get(md5);
    assert.ok(!prevOwner, `Duplicate binary image content between ${item.slug} and ${prevOwner}`);
    allFileHashes.set(md5, item.slug);

    if (extraSlugSet.has(item.slug)) {
      extraFileHashes.add(md5);
    }

    const { left, right } = balanceDetailColumns(item.details);
    assert.ok(left.length >= 1 && right.length >= 1, `Unbalanced detail columns on ${item.slug}`);
  }

  assert.equal(seenImageUrls.size, 800);
  assert.equal(allFileHashes.size, 800);
  assert.equal(extraFileHashes.size, 440);
  assert.ok(!seenSlugs.has('azolla-silkworm-integrated-pond'), 'Stale mismatched slug must not exist');
  assert.ok(seenSlugs.has('black-soldier-fly-larvae-feed'), 'Canonical black-soldier-fly-larvae-feed slug must exist');

  const sectionFolderMap: Record<string, string> = {
    soil: 'soils',
    animal: 'animals',
    organic: 'organic',
    inorganic: 'inorganic',
    technology: 'technologies',
  };
  for (const cfg of SECTION_EXPECTATIONS) {
    const folder = sectionFolderMap[cfg.section];
    for (const item of cfg.extraItems) {
      assert.ok(
        item.imageUrl === `/src/assets/images/${folder}/${item.slug}.jpg` ||
          item.imageUrl === `/src/assets/images/${folder}/${item.slug}.png`,
        `Image path mismatch for ${item.slug}: ${item.imageUrl}`
      );
    }
  }
});

function getImageDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buf.length) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1];
      offset += 2;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (offset + 2 > buf.length) break;
      const len = buf.readUInt16BE(offset);
      if (marker >= 0xc0 && marker <= 0xc3 && offset + 7 <= buf.length) {
        return { height: buf.readUInt16BE(offset + 3), width: buf.readUInt16BE(offset + 5) };
      }
      offset += len;
    }
  }
  return null;
}

test('syncAgricultureItems replaces stale slugs and updates drifted titles, summaries, and imageUrls even when row count matches', async () => {
  const testDb = createMockDb();
  const sample = INITIAL_AGRICULTURE_ITEMS.slice(0, 5);

  await syncAgricultureItems(testDb, sample);

  // Simulate an existing DB with the same count (5 rows) containing a legacy slug and drifted content
  await testDb.delete(agricultureItems).where(
    // delete 1 row and re-insert with stale slug + drifted fields on another row
    (await import('drizzle-orm')).eq(agricultureItems.slug, sample[4].slug)
  );
  await testDb.insert(agricultureItems).values({
    ...sample[4],
    slug: 'legacy-mismatched-slug',
  });
  await testDb
    .update(agricultureItems)
    .set({
      title: 'Outdated Drifted Title',
      summary: 'Outdated drifted summary text that no longer matches canonical data.',
      imageUrl: '/src/assets/images/wrong/path.jpg',
    })
    .where((await import('drizzle-orm')).eq(agricultureItems.slug, sample[0].slug));

  const res = await syncAgricultureItems(testDb, sample);
  assert.equal(res.deleted, 1);
  assert.equal(res.inserted, 1);
  assert.equal(res.updated, 1);

  const syncedRows = await testDb.select().from(agricultureItems);
  assert.equal(syncedRows.length, sample.length);
  const restoredFirst = syncedRows.find((r) => r.slug === sample[0].slug);
  assert.equal(restoredFirst?.title, sample[0].title);
  assert.equal(restoredFirst?.summary, sample[0].summary);
  assert.equal(restoredFirst?.imageUrl, sample[0].imageUrl);
  assert.ok(!syncedRows.some((r) => r.slug === 'legacy-mismatched-slug'));
  assert.ok(syncedRows.some((r) => r.slug === sample[4].slug));
});
