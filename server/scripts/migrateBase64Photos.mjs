import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Profile from '../src/models/Profile.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
const BASE_URL = 'http://localhost:5000';

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function saveDataUri(dataUri, prefix) {
  const m = String(dataUri || '').match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!m) return null;
  const rawExt = m[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt === 'svg+xml' ? 'svg' : rawExt;
  const filename = `${prefix}.${ext}`;
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(filePath, Buffer.from(m[2], 'base64'));
  return `${BASE_URL}/uploads/${filename}`;
}

async function main() {
  await connectDB();
  const profiles = await Profile.find({
    $or: [
      { photos: { $elemMatch: { $regex: '^data:image/' } } },
      { liveSelfiePhoto: { $regex: '^data:image/' } },
    ],
  });

  let updatedCount = 0;
  for (const p of profiles) {
    let dirty = false;
    const nextPhotos = (p.photos || []).map((item, idx) => {
      if (typeof item === 'string' && item.startsWith('data:image/')) {
        const url = saveDataUri(item, `migrated_${p._id}_${idx}`);
        if (url) {
          dirty = true;
          return url;
        }
      }
      return item;
    });

    if (typeof p.liveSelfiePhoto === 'string' && p.liveSelfiePhoto.startsWith('data:image/')) {
      const selfieUrl = saveDataUri(p.liveSelfiePhoto, `migrated_${p._id}_selfie`);
      if (selfieUrl) {
        p.liveSelfiePhoto = selfieUrl;
        dirty = true;
      }
    }

    if (dirty) {
      p.photos = nextPhotos;
      await p.save();
      updatedCount += 1;
      console.log(`Migrated base64 photos -> /uploads for ${p.fullName} (${p._id})`);
    }
  }

  console.log(`Done. Migrated ${updatedCount} profile(s).`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Migration failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
