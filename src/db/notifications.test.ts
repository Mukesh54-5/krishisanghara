import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockDb } from './mockDb.ts';
import { schemes, users } from './schema.ts';
import {
  buildSchemeEventKey,
  buildShortNotificationDescription,
  clearAllNotificationsForUser,
  computeSchemeContentSignature,
  dismissNotificationForUser,
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
  recordSchemeNotification,
  seedBaselineSchemeNotifications,
} from './notifications.ts';

async function seedMockSchemeAndUsers() {
  const mockDb = createMockDb();

  const [userA] = await mockDb
    .insert(users)
    .values({
      uid: 'uid-farmer-a',
      email: 'farmer.a@example.com',
      passwordHash: 'hash-a',
      fullName: 'Farmer A',
      role: 'farmer',
    })
    .returning();

  const [userB] = await mockDb
    .insert(users)
    .values({
      uid: 'uid-farmer-b',
      email: 'farmer.b@example.com',
      passwordHash: 'hash-b',
      fullName: 'Farmer B',
      role: 'farmer',
    })
    .returning();

  const [scheme1] = await mockDb
    .insert(schemes)
    .values({
      slug: 'pm-kisan-test',
      name: 'PM-KISAN Test Scheme',
      shortName: 'PM-KISAN',
      governmentLevel: 'Central',
      stateName: 'All India',
      category: 'Income Support',
      targetCategories: ['Small (1-2 ha)', 'Marginal (< 1 ha)'],
      overview: 'Direct income support for landholding farmer families.',
      objectives: ['Provide annual financial support to farming households'],
      benefits: 'Rs. 6,000 per year transferred in three equal installments of Rs. 2,000.',
      eligibilitySummary: 'All cultivable landholding farmer families.',
      eligibilityRules: { notes: ['Must hold cultivable farmland'] },
      requiredDocuments: ['Aadhaar Card', 'Land Record'],
      applicationProcedure: ['Apply via PM-KISAN portal'],
      officialUrl: 'https://pmkisan.gov.in/',
      lastVerifiedDate: '2026-03-01',
      isPopular: true,
    })
    .returning();

  return { mockDb, userA, userB, scheme1 };
}

test('buildShortNotificationDescription trims long text cleanly at word boundary', () => {
  const shortDesc = buildShortNotificationDescription({
    benefits: 'Direct cash subsidy of Rs. 6,000 annually for eligible farming households.',
    overview: 'Fallback overview',
  });
  assert.equal(shortDesc, 'Direct cash subsidy of Rs. 6,000 annually for eligible farming households.');

  const longBenefits = 'Subsidized drip irrigation equipment '.repeat(10).trim();
  const clamped = buildShortNotificationDescription({
    benefits: longBenefits,
    overview: 'Short overview',
  });
  assert.ok(clamped.length <= 156);
  assert.ok(clamped.endsWith('…'));
});

test('seedBaselineSchemeNotifications seeds without duplicates on repeated invocations', async () => {
  const { mockDb, userA } = await seedMockSchemeAndUsers();

  await seedBaselineSchemeNotifications(mockDb);
  await seedBaselineSchemeNotifications(mockDb);

  const list = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(list.notifications.length, 1);
  assert.equal(list.unreadCount, 1);
  assert.equal(list.notifications[0].eventType, 'created');
  assert.equal(list.notifications[0].schemeSlug, 'pm-kisan-test');
});

test('recordSchemeNotification creates unique alerts for new schemes and updated revisions, skipping identical updates', async () => {
  const { mockDb, userA, scheme1 } = await seedMockSchemeAndUsers();

  await seedBaselineSchemeNotifications(mockDb);

  // Duplicate 'created' for same slug returns null
  const dupCreated = await recordSchemeNotification({
    targetDb: mockDb,
    scheme: scheme1,
    eventType: 'created',
  });
  assert.equal(dupCreated, null);

  // First update with changed benefits records an 'updated' notification
  const updatedScheme = {
    ...scheme1,
    benefits: 'Enhanced Rs. 8,000 annual income support in four installments.',
    lastVerifiedDate: '2026-03-10',
  };
  const firstUpdate = await recordSchemeNotification({
    targetDb: mockDb,
    scheme: updatedScheme,
    eventType: 'updated',
    announcementDate: '2026-03-10',
  });
  assert.ok(firstUpdate);
  assert.equal(firstUpdate.eventType, 'updated');
  assert.equal(firstUpdate.announcementDate, '2026-03-10');
  assert.equal(
    firstUpdate.eventKey,
    buildSchemeEventKey(
      updatedScheme.slug,
      'updated',
      computeSchemeContentSignature(updatedScheme)
    )
  );

  // Identical update again should not emit a duplicate notification
  const duplicateUpdate = await recordSchemeNotification({
    targetDb: mockDb,
    scheme: updatedScheme,
    eventType: 'updated',
    announcementDate: '2026-03-10',
  });
  assert.equal(duplicateUpdate, null);

  const list = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(list.notifications.length, 2);
  assert.equal(list.unreadCount, 2);
});

test('per-user read, dismiss, and clear-all notification states persist and stay isolated between users', async () => {
  const { mockDb, userA, userB, scheme1 } = await seedMockSchemeAndUsers();
  await seedBaselineSchemeNotifications(mockDb);

  const secondScheme = {
    id: 2,
    slug: 'solar-pump-subsidy',
    name: 'Solar Pump Subsidy Scheme',
    shortName: 'PM-KUSUM',
    overview: 'Solar agricultural water pump installation subsidy.',
    benefits: 'Up to 60% subsidy for standalone solar agricultural pumps.',
    lastVerifiedDate: '2026-03-08',
    isPopular: true,
  };
  await recordSchemeNotification({
    targetDb: mockDb,
    scheme: secondScheme,
    eventType: 'created',
    announcementDate: '2026-03-08',
  });

  const initialA = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(initialA.notifications.length, 2);
  assert.equal(initialA.unreadCount, 2);

  // Mark one notification read for User A
  await markNotificationRead(mockDb, userA.id, buildSchemeEventKey(scheme1.slug, 'created'));
  const afterReadA = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(afterReadA.unreadCount, 1);
  assert.equal(afterReadA.notifications.length, 2);

  // User B should still have 2 unread
  const initialB = await listNotificationsForUser(mockDb, userB.id);
  assert.equal(initialB.unreadCount, 2);

  // Dismiss one notification for User A
  await dismissNotificationForUser(
    mockDb,
    userA.id,
    buildSchemeEventKey(secondScheme.slug, 'created')
  );
  const afterDismissA = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(afterDismissA.notifications.length, 1);
  assert.equal(afterDismissA.unreadCount, 0);

  // Clear all for User B
  await clearAllNotificationsForUser(mockDb, userB.id);
  const afterClearB = await listNotificationsForUser(mockDb, userB.id);
  assert.equal(afterClearB.notifications.length, 0);
  assert.equal(afterClearB.unreadCount, 0);

  // Mark remaining as read + clear all for User A
  await markAllNotificationsRead(mockDb, userA.id);
  await clearAllNotificationsForUser(mockDb, userA.id);
  const afterClearA = await listNotificationsForUser(mockDb, userA.id);
  assert.equal(afterClearA.notifications.length, 0);
});
