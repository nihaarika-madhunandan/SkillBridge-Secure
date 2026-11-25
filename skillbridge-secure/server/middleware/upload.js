import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join, extname } from 'path';
import { existsSync, mkdirSync, openSync, readSync, closeSync, unlinkSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const BASE_DIR = join(__dirname, '..');

const MIME_EXTENSIONS = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'image/gif': ['.gif'],
    'application/pdf': ['.pdf']
};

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

const extensionFor = (mime) => (MIME_EXTENSIONS[mime] || [''])[0];

const getStorage = (subdir) => {
    const dest = join(BASE_DIR, 'uploads', subdir);
    ensureDir(dest);

    return multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, dest);
        },
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
            cb(null, `${subdir}-${uniqueSuffix}${extensionFor(file.mimetype)}`);
        }
    });
};

export const getUploadPath = (file) => {
    if (!file) return null;
    const normalized = String(file.path).replace(/\\/g, '/');
    const markerIndex = normalized.lastIndexOf('/uploads/');
    if (markerIndex !== -1) return normalized.slice(markerIndex + 1);
    return normalized.replace(/^\/+/, '');
};

const fileFilter = (allowedTypes) => {
    return (req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        const allowedExts = MIME_EXTENSIONS[file.mimetype] || [];
        if (allowedTypes.includes(file.mimetype) && allowedExts.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'), false);
        }
    };
};

const hasMatchingMagicBytes = (filePath, mime) => {
    let fd;
    try {
        fd = openSync(filePath, 'r');
        const buffer = Buffer.alloc(16);
        const bytesRead = readSync(fd, buffer, 0, buffer.length, 0);
        if (bytesRead < 5) return false;

        if (mime === 'image/png') {
            return buffer[0] === 0x89 && buffer.toString('ascii', 1, 4) === 'PNG';
        }
        if (mime === 'image/jpeg') {
            return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        }
        if (mime === 'image/gif') {
            return buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a';
        }
        if (mime === 'image/webp') {
            return bytesRead >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
        }
        if (mime === 'application/pdf') {
            return buffer.toString('ascii', 0, 5) === '%PDF-';
        }
        return false;
    } catch {
        return false;
    } finally {
        if (fd !== undefined) {
            try { closeSync(fd); } catch {}
        }
    }
};

export const verifyUploadedFile = (req, res, next) => {
    if (!req.file) return next();

    if (!hasMatchingMagicBytes(req.file.path, req.file.mimetype)) {
        try { unlinkSync(req.file.path); } catch {}
        return res.status(415).json({ success: false, error: 'Unsupported file content' });
    }

    next();
};

export const uploadProfilePhoto = multer({
    storage: getStorage('profile_photos'),
    limits: { fileSize: MAX_SIZES.profilePhoto, files: 1 },
    fileFilter: fileFilter(ALLOWED_IMAGE_TYPES)
}).single('photo');

export const uploadResume = multer({
    storage: getStorage('resumes'),
    limits: { fileSize: MAX_SIZES.resume, files: 1 },
    fileFilter: fileFilter(ALLOWED_DOC_TYPES)
}).single('resume');

export const uploadCertificate = multer({
    storage: getStorage('certificates'),
    limits: { fileSize: MAX_SIZES.certificate, files: 1 },
    fileFilter: fileFilter(ALLOWED_DOC_TYPES)
}).single('file');

export const uploadScreenshot = multer({
    storage: getStorage('screenshots'),
    limits: { fileSize: MAX_SIZES.screenshot, files: 1 },
    fileFilter: fileFilter(ALLOWED_SCREENSHOT_TYPES)
}).single('screenshot');

export const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        switch (err.code) {
            case 'LIMIT_FILE_SIZE':
                return res.status(413).json({ success: false, error: 'File size exceeds the allowed limit' });
            case 'LIMIT_UNEXPECTED_FILE':
                return res.status(400).json({ success: false, error: 'Unexpected upload field' });
            default:
                return res.status(400).json({ success: false, error: 'Invalid upload request' });
        }
    }

    if (err.message && err.message.includes('Invalid file type')) {
        return res.status(415).json({ success: false, error: 'Invalid file type' });
    }

    next(err);
};
