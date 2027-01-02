import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.model.js';
import Profile from '../src/models/Profile.model.js';
import { SEED_PROFILES } from '../src/seeds/seedProfiles.js';

async function main() {
  await connectDB();

  const females = SEED_PROFILES.filter((p) => p.gender === 'Female').slice(0, 10);
  const males = SEED_PROFILES.filter((p) => p.gender === 'Male').slice(0, 10);
  const selected = [...females, ...males];

  const passwordHash = await bcrypt.hash('TestUser@123', 10);
  let createdCount = 0;

  for (let i = 0; i < selected.length; i += 1) {
    const p = selected[i];
    const slug = p.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    const email = `${slug}.${p.seedKey}@thelaventra.test`;
    const phone = `98${String(10000000 + i).padStart(8, '0')}`;
    const e164Phone = `+91${phone}`;

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: p.fullName,
        email,
        phone,
        e164Phone,
        dialCode: '+91',
        password: passwordHash,
        passwordHash,
        isEmailVerified: true,
        isPhoneVerified: true,
        subscriptionTier: i % 3 === 0 ? 'gold' : 'free',
        subscriptionStatus: i % 3 === 0 ? 'active' : 'free',
      });
    }

    const { seedKey: _seedKey, ...profileFields } = p;
    await Profile.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          ...profileFields,
          userId: user._id,
          email,
          phone,
          isDemoSeed: false,
          onboardingCompleted: true,
          consentAccepted: true,
          verificationStatus: 'verified',
          relationshipGoal: p.relationshipGoal || (i % 2 === 0 ? 'A long-term relationship' : 'Marriage'),
          showRelationshipGoal: true,
          lastActiveAt: new Date(Date.now() - i * 5 * 60 * 1000),
          lastActive: i < 4 ? 'Online now' : `Active ${i * 5}m ago`,
          online: i < 4,
          photos: Array.isArray(p.photos) && p.photos.length > 0 ? p.photos : [],
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    createdCount += 1;
  }

  console.log(`Seeded ${createdCount} non-demo profiles (${females.length} Female, ${males.length} Male).`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
