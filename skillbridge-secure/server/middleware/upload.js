import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join, extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const BASE_DIR = join(__dirname, '..');

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ALLOWED_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MAX_SIZES = {
    profilePhoto: 2 * 1024 * 1024,
    resume: 5 * 1024 * 1024,
    certificate: 5 * 1024 * 1024,
    screenshot: 3 * 1024 * 1024
};

const ensureDir = (dirPath) => {
    if (!existsSync(dirPath)) {
        mkdirSync(dirPath, { recursive: true });
    }
};

const getStorage = (subdir) => {
    const dest = join(BASE_DIR, 'uploads', subdir);
    ensureDir(dest);

    return multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, dest);
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
            const ext = extname(file.originalname).toLowerCase();
            cb(null, `${subdir}-${uniqueSuffix}${ext}`);
        }
    });
};

const fileFilter = (allowedTypes) => {
    return (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: ${allowedTypes.join(', ')}`), false);
        }
    };
};

export const uploadProfilePhoto = multer({
    storage: getStorage('profile_photos'),
    limits: { fileSize: MAX_SIZES.profilePhoto },
    fileFilter: fileFilter(ALLOWED_IMAGE_TYPES)
}).single('profile_photo');

export const uploadResume = multer({
    storage: getStorage('resumes'),
    limits: { fileSize: MAX_SIZES.resume },
    fileFilter: fileFilter(ALLOWED_DOC_TYPES)
}).single('resume');

export const uploadCertificate = multer({
    storage: getStorage('certificates'),
    limits: { fileSize: MAX_SIZES.certificate },
    fileFilter: fileFilter(ALLOWED_DOC_TYPES)
}).single('certificate');

export const uploadScreenshot = multer({
    storage: getStorage('screenshots'),
    limits: { fileSize: MAX_SIZES.screenshot },
    fileFilter: fileFilter(ALLOWED_SCREENSHOT_TYPES)
}).single('screenshot');

const upload = multer({
    storage: getStorage('certificates'),
    limits: { fileSize: MAX_SIZES.certificate },
    fileFilter: fileFilter(ALLOWED_DOC_TYPES)
});

export default upload;

export const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        switch (err.code) {
            case 'LIMIT_FILE_SIZE':
                return res.status(413).json({ error: 'File too large. Please check the size limit.' });
            case 'LIMIT_UNEXPECTED_FILE':
                return res.status(400).json({ error: 'Unexpected field name in file upload.' });
            default:
                return res.status(400).json({ error: `Upload error: ${err.message}` });
        }
    }

    if (err.message && err.message.includes('Invalid file type')) {
        return res.status(415).json({ error: err.message });
    }

    next(err);
};
