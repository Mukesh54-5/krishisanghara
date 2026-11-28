import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { farmerProfiles, users } from './schema.ts';

export interface SyncSupabaseUserInput {
  uid: string;
  email: string;
  fullName?: string | null;
  mobileNumber?: string | null;
}

export async function ensureFarmerProfile(userId: number, fullName: string) {
  const existing = await db
    .select()
    .from(farmerProfiles)
    .where(eq(farmerProfiles.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const [created] = await db
    .insert(farmerProfiles)
    .values({
      userId,
      fullName,
    })
    .onConflictDoNothing({ target: farmerProfiles.userId })
    .returning();

  if (created) return created;

  const fallback = await db
    .select()
    .from(farmerProfiles)
    .where(eq(farmerProfiles.userId, userId))
    .limit(1);
  return fallback[0] ?? null;
}

/**
 * Synchronizes a verified Supabase Auth user with public.users & farmer_profiles
 * without duplicating profiles or overwriting existing user IDs, roles, or farm data.
 */
export async function syncSupabaseAuthUser(input: SyncSupabaseUserInput) {
  try {
    const normalizedEmail = input.email.trim().toLowerCase();
    const cleanedName = input.fullName?.trim() || undefined;
    const cleanedMobile = input.mobileNumber?.trim() || undefined;

    // 1. Match by Supabase Auth UUID
    const byUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);

    if (byUid.length > 0) {
      const current = byUid[0];
      const nextPatch: Partial<{ fullName: string; mobileNumber: string; email: string }> = {};
      if (cleanedName && (!current.fullName || current.fullName === normalizedEmail.split('@')[0])) {
        nextPatch.fullName = cleanedName;
      }
      if (cleanedMobile && !current.mobileNumber) {
        nextPatch.mobileNumber = cleanedMobile;
      }
      if (normalizedEmail && current.email !== normalizedEmail) {
        nextPatch.email = normalizedEmail;
      }

      const resolvedUser =
        Object.keys(nextPatch).length > 0
          ? (
              await db
                .update(users)
                .set(nextPatch)
                .where(eq(users.id, current.id))
                .returning()
            )[0] ?? current
          : current;

      await ensureFarmerProfile(resolvedUser.id, resolvedUser.fullName);
      return resolvedUser;
    }

    // 2. Match existing legacy/email account by normalized email and migrate uid cleanly
    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (byEmail.length > 0) {
      const existing = byEmail[0];
      const updated = await db
        .update(users)
        .set({
          uid: input.uid,
          fullName: existing.fullName || cleanedName || normalizedEmail.split('@')[0] || 'Farmer User',
          ...(cleanedMobile && !existing.mobileNumber ? { mobileNumber: cleanedMobile } : {}),
        })
        .where(eq(users.id, existing.id))
        .returning();

      const resolvedUser = updated[0] ?? existing;
      await ensureFarmerProfile(resolvedUser.id, resolvedUser.fullName);
      return resolvedUser;
    }

    // 3. Provision a new farmer row and initial farmer_profiles record
    const displayName =
      cleanedName || normalizedEmail.split('@')[0] || 'Farmer User';
    const inserted = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: normalizedEmail,
        fullName: displayName,
        ...(cleanedMobile ? { mobileNumber: cleanedMobile } : {}),
        role: 'farmer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: normalizedEmail },
      })
      .returning();

    const userRecord = inserted[0];
    await ensureFarmerProfile(userRecord.id, userRecord.fullName);
    return userRecord;
  } catch (error) {
    console.error('Supabase database user sync failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
