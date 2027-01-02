import path from 'path';
import { fileURLToPath as __fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = __fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { connectDB, disconnectDB } from '../src/config/db.js';
import User from '../src/models/User.model.js';
import Profile from '../src/models/Profile.model.js';
import { ChatThread, Message } from '../src/models/Chat.model.js';
import Interest from '../src/models/Interest.model.js';
import Shortlist from '../src/models/Shortlist.model.js';
import SkipBlock from '../src/models/SkipBlock.model.js';
import Notification from '../src/models/Notification.model.js';
import ProfileView from '../src/models/ProfileView.model.js';
import Payment from '../src/models/Payment.model.js';
import DeletedAccountArchive from '../src/models/DeletedAccountArchive.model.js';

async function main() {
  const isConfirm = process.argv.includes('--confirm');
  const hoursArg = process.argv.find((a) => a.startsWith('--hours='));
  const hours = hoursArg ? Math.max(0.1, Number(hoursArg.split('=')[1]) || 1) : 1;
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  await connectDB();

  // Keep profiles/users created within the last `hours` hour(s)
  const keptProfiles = await Profile.find({ createdAt: { $gte: cutoff } })
    .select('_id userId fullName email phone createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const keptUserIds = new Set(
    keptProfiles.map((p) => (p.userId ? String(p.userId) : null)).filter(Boolean),
  );
  const recentUsersWithoutProfile = await User.find({ createdAt: { $gte: cutoff } })
    .select('_id name email phone createdAt')
    .lean();
  for (const u of recentUsersWithoutProfile) {
    keptUserIds.add(String(u._id));
  }

  const keptUserIdList = Array.from(keptUserIds);
  const keptProfileIdList = keptProfiles.map((p) => p._id);

  const usersToDelete = await User.find({ _id: { $nin: keptUserIdList } })
    .select('_id name email phone createdAt')
    .lean();
  const profilesToDelete = await Profile.find({
    _id: { $nin: keptProfileIdList },
    userId: { $nin: keptUserIdList },
  })
    .select('_id userId fullName email phone createdAt')
    .lean();

  const deleteUserIds = usersToDelete.map((u) => u._id);
  const deleteProfileIds = profilesToDelete.map((p) => p._id);

  console.log(`\nCutoff (${hours}h ago): ${cutoff.toISOString()}`);
  console.log(`KEEPING ${keptProfiles.length} profile(s) / ${keptUserIdList.length} user(s):`);
  for (const p of keptProfiles) {
    console.log(`  [KEEP] ${p.fullName || 'Unnamed'} (${p.email || p.phone || p._id}) createdAt=${p.createdAt?.toISOString()}`);
  }

  console.log(`\nTO DELETE: ${usersToDelete.length} user(s), ${profilesToDelete.length} profile(s)`);
  for (const p of profilesToDelete.slice(0, 20)) {
    console.log(`  [DEL] ${p.fullName || 'Unnamed'} (${p.email || p.phone || p._id}) createdAt=${p.createdAt?.toISOString()}`);
  }
  if (profilesToDelete.length > 20) {
    console.log(`  ... and ${profilesToDelete.length - 20} more profile(s)`);
  }

  if (!isConfirm) {
    console.log('\nDry run complete. No data was deleted.');
    console.log('To execute deletion, run: node scripts/cleanupOldProfiles.js --confirm');
    await disconnectDB();
    return;
  }

  const threads = await ChatThread.find({
    $or: [
      { userId: { $in: deleteUserIds } },
      { profileId: { $in: deleteProfileIds } },
    ],
  })
    .select('_id')
    .lean();
  const threadIds = threads.map((t) => t._id);

  const results = await Promise.all([
    Message.deleteMany({ threadId: { $in: threadIds } }),
    ChatThread.deleteMany({ _id: { $in: threadIds } }),
    Interest.deleteMany({
      $or: [
        { userId: { $in: deleteUserIds } },
        { profileId: { $in: deleteProfileIds } },
      ],
    }),
    Shortlist.deleteMany({
      $or: [
        { userId: { $in: deleteUserIds } },
        { profileId: { $in: deleteProfileIds } },
      ],
    }),
    SkipBlock.deleteMany({
      $or: [
        { userId: { $in: deleteUserIds } },
        { profileId: { $in: deleteProfileIds } },
      ],
    }),
    Notification.deleteMany({
      $or: [
        { userId: { $in: deleteUserIds } },
        { profileId: { $in: deleteProfileIds } },
      ],
    }),
    ProfileView.deleteMany({
      $or: [
        { viewerUserId: { $in: deleteUserIds } },
        { targetProfileId: { $in: deleteProfileIds } },
      ],
    }),
    Payment.deleteMany({ userId: { $in: deleteUserIds } }),
    DeletedAccountArchive.deleteMany({
      $or: [
        { originalUserId: { $in: deleteUserIds } },
        { originalProfileId: { $in: deleteProfileIds } },
      ],
    }),
    Profile.deleteMany({ _id: { $in: deleteProfileIds } }),
    User.deleteMany({ _id: { $in: deleteUserIds } }),
  ]);

  console.log('\nCleanup completed:');
  console.log(`  Deleted users: ${results[10].deletedCount}`);
  console.log(`  Deleted profiles: ${results[9].deletedCount}`);
  console.log(`  Deleted messages: ${results[0].deletedCount}, threads: ${results[1].deletedCount}`);
  console.log(`  Deleted interests: ${results[2].deletedCount}, shortlists: ${results[3].deletedCount}, skips/blocks: ${results[4].deletedCount}`);
  console.log(`  Deleted notifications: ${results[5].deletedCount}, views: ${results[6].deletedCount}, payments: ${results[7].deletedCount}, archives: ${results[8].deletedCount}`);

  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Cleanup failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
