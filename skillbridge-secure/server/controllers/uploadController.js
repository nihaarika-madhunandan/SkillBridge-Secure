import { getOne } from '../config/db.js';
import { fileURLToPath } from 'url';
import { dirname, resolve, sep } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const UPLOAD_ROOT = resolve(__dirname, '..', 'uploads');

const CATEGORY_ROOTS = Object.fromEntries(
  ['profile_photos', 'resumes', 'certificates', 'screenshots'].map((category) => [
    category,
    resolve(UPLOAD_ROOT, category),
  ])
);

const OWNERSHIP_POLICIES = {
  profile_photos: {
    sql: 'SELECT id AS user_id, profile_photo_public AS is_public FROM users WHERE profile_photo = ?',
    isPublic: (row) => Boolean(row.is_public),
  },
  resumes: {
    sql: 'SELECT id AS user_id FROM users WHERE resume_path = ?',
  },
  certificates: {
    sql: 'SELECT user_id FROM certificates WHERE file_path = ?',
  },
};

const resolveUploadPath = (category, filename) => {
  const root = CATEGORY_ROOTS[category];
  if (!root || !filename || !/^[A-Za-z0-9._-]+$/.test(filename) || filename.includes('..')) return null;
  const fullPath = resolve(root, filename);
  return fullPath.startsWith(root + sep) ? fullPath : null;
};

export const serveUpload = async (req, res) => {
  try {
    const { category, filename } = req.params;
    const fullPath = resolveUploadPath(category, filename);
    if (!fullPath) return res.status(404).json({ success: false, error: 'File not found' });

    let isPublic = category === 'screenshots';
    const policy = OWNERSHIP_POLICIES[category];
    if (policy) {
      const row = await getOne(policy.sql, [`uploads/${category}/${filename}`]);
      if (!row) return res.status(404).json({ success: false, error: 'File not found' });

      isPublic = policy.isPublic ? policy.isPublic(row) : false;
      const authorized = req.user && (Number(req.user.id) === Number(row.user_id) || req.user.role === 'admin');
      if (!authorized && !isPublic) return res.status(404).json({ success: false, error: 'File not found' });
    }

    res.setHeader('Cache-Control', isPublic ? 'public, max-age=300' : 'no-store');
    return res.sendFile(fullPath, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ success: false, error: 'File not found' });
      }
    });
  } catch {
    if (!res.headersSent) return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
