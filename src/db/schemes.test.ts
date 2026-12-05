import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_SCHEMES } from './seedData';
import { INDIAN_STATES } from '../types';

test('INITIAL_SCHEMES contains exactly 100 schemes: 16 Central and 84 State (3 per Indian state)', () => {
  assert.equal(INITIAL_SCHEMES.length, 100, 'Expected exact total of 100 schemes');

  const central = INITIAL_SCHEMES.filter((s) => s.governmentLevel === 'Central');
  const stateSchemes = INITIAL_SCHEMES.filter((s) => s.governmentLevel === 'State');

  assert.equal(central.length, 16, 'Expected 16 Central Government schemes');
  assert.equal(INDIAN_STATES.length, 28, 'Expected 28 Indian States');
  assert.equal(stateSchemes.length, 84, 'Expected 84 State Government schemes');

  const countsByState = new Map<string, number>();
  for (const s of stateSchemes) {
    countsByState.set(s.stateName, (countsByState.get(s.stateName) || 0) + 1);
  }
  for (const state of INDIAN_STATES) {
    assert.equal(
      countsByState.get(state),
      3,
      `Expected exactly 3 State agricultural schemes for ${state}`
    );
  }
});

test('Every scheme has unique slug and name, complete details, department/status/referenceUrl, official PNG logo, and valid category', () => {
  const enJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'src', 'translations', 'locales', 'en.json'), 'utf8')
  ) as { schemeCategories: Record<string, string>; schemeStatuses: Record<string, string> };

  const slugs = new Set<string>();
  const normalizedNames = new Set<string>();
  const validStatuses = new Set(['Active', 'Discontinued', 'Temporarily Closed']);

  for (const scheme of INITIAL_SCHEMES) {
    assert.equal(slugs.has(scheme.slug), false, `Duplicate slug: ${scheme.slug}`);
    slugs.add(scheme.slug);

    const normName = scheme.name.trim().toLowerCase().replace(/\s+/g, ' ');
    assert.equal(normalizedNames.has(normName), false, `Duplicate scheme name: ${scheme.name}`);
    normalizedNames.add(normName);

    assert.ok(scheme.name.trim().length > 5, `Empty name for ${scheme.slug}`);
    assert.ok(scheme.shortName.trim().length > 1, `Empty shortName for ${scheme.slug}`);
    assert.ok(scheme.overview.trim().length > 20, `Short overview for ${scheme.slug}`);
    assert.ok(scheme.benefits.trim().length > 20, `Short benefits for ${scheme.slug}`);
    assert.ok(scheme.eligibilitySummary.trim().length > 20, `Short eligibilitySummary for ${scheme.slug}`);
    assert.ok(scheme.objectives.length >= 2, `Expected objectives for ${scheme.slug}`);
    assert.ok(scheme.requiredDocuments.length >= 3, `Expected documents for ${scheme.slug}`);
    assert.ok(scheme.applicationProcedure.length >= 3, `Expected application steps for ${scheme.slug}`);
    assert.ok(
      scheme.officialUrl.startsWith('https://'),
      `Official URL must use https:// for ${scheme.slug}: ${scheme.officialUrl}`
    );
    assert.ok(
      scheme.eligibilityRules.department && scheme.eligibilityRules.department.trim().length > 3,
      `Expected implementing department for ${scheme.slug}`
    );
    assert.ok(
      scheme.eligibilityRules.status && validStatuses.has(scheme.eligibilityRules.status),
      `Expected valid status for ${scheme.slug}`
    );
    assert.ok(
      scheme.eligibilityRules.referenceUrl && scheme.eligibilityRules.referenceUrl.startsWith('https://'),
      `Expected https:// referenceUrl for ${scheme.slug}`
    );
    assert.ok(
      Boolean(enJson.schemeCategories[scheme.category]),
      `Category "${scheme.category}" missing in en.json schemeCategories`
    );
    assert.equal(
      scheme.logoUrl,
      `/src/assets/images/schemes/${scheme.slug}.png`,
      `Expected official PNG logoUrl for ${scheme.slug}`
    );
    const diskPath = path.join(process.cwd(), scheme.logoUrl.replace(/^\//, ''));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Missing scheme logo file on disk for ${scheme.slug}: ${diskPath}`
    );
    const header = fs.readFileSync(diskPath).subarray(0, 8);
    assert.equal(
      header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47,
      true,
      `Expected valid PNG file for ${scheme.slug}`
    );
    assert.ok(
      Array.isArray(scheme.eligibilityRules.states) && scheme.eligibilityRules.states.length > 0,
      `Expected eligibilityRules.states for ${scheme.slug}`
    );
  }

  const schemeLogoDir = path.join(process.cwd(), 'src/assets/images/schemes');
  const files = fs.readdirSync(schemeLogoDir);
  assert.equal(
    files.filter((f) => f.endsWith('.svg')).length,
    0,
    'Expected all old placeholder SVG scheme logos to be removed'
  );
  assert.equal(
    files.filter((f) => f.endsWith('.png')).length,
    100,
    'Expected exact 1-to-1 PNG logo file count matching all 100 schemes'
  );
});
