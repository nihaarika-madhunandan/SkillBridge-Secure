import { body, query, param } from 'express-validator';

export const validateRegistration = [
    body('full_name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters')
        .matches(/^[a-zA-Z\s'-]+$/)
        .withMessage('Full name contains invalid characters'),
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail()
        .isLength({ max: 255 })
        .withMessage('Email is too long'),
    body('password')
        .isLength({ min: 8, max: 128 })
        .withMessage('Password must be between 8 and 128 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase, one lowercase letter, and one number'),
    body('phone')
        .optional()
        .matches(/^\+?[\d\s\-()]{7,20}$/)
        .withMessage('Please provide a valid phone number'),
    body('college')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('College name is too long'),
    body('department')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Department name is too long'),
    body('year')
        .optional()
        .trim()
        .isIn(['1st', '2nd', '3rd', '4th', 'Graduate', 'Post Graduate'])
        .withMessage('Invalid year selection')
];

export const validateLogin = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    body('password')
        .notEmpty()
        .withMessage('Password is required')
        .isLength({ max: 128 })
        .withMessage('Password is too long')
];

export const validateForgotPassword = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail()
];

export const validateResetPassword = [
    body('token')
        .notEmpty()
        .withMessage('Reset token is required'),
    body('password')
        .isLength({ min: 8, max: 128 })
        .withMessage('Password must be between 8 and 128 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase, one lowercase letter, and one number')
];

export const validateProfileUpdate = [
    body('full_name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters')
        .matches(/^[a-zA-Z\s'-]+$/)
        .withMessage('Full name contains invalid characters'),
    body('phone')
        .optional()
        .matches(/^\+?[\d\s\-()]{7,20}$/)
        .withMessage('Please provide a valid phone number'),
    body('college')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('College name is too long'),
    body('department')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Department name is too long'),
    body('year')
        .optional()
        .trim()
        .isIn(['1st', '2nd', '3rd', '4th', 'Graduate', 'Post Graduate'])
        .withMessage('Invalid year selection'),
    body('skills')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Skills field is too long'),
    body('github')
        .optional()
        .trim()
        .isURL()
        .withMessage('Please provide a valid GitHub URL')
        .isLength({ max: 255 })
        .withMessage('GitHub URL is too long'),
    body('linkedin')
        .optional()
        .trim()
        .isURL()
        .withMessage('Please provide a valid LinkedIn URL')
        .isLength({ max: 255 })
        .withMessage('LinkedIn URL is too long')
];

export const validateProject = [
    body('title')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Title must be between 2 and 200 characters'),
    body('description')
        .trim()
        .isLength({ min: 10, max: 5000 })
        .withMessage('Description must be between 10 and 5000 characters'),
    body('technologies')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Technologies field is too long'),
    body('github_link')
        .optional()
        .trim()
        .isURL()
        .withMessage('Please provide a valid GitHub URL'),
    body('live_demo')
        .optional()
        .trim()
        .isURL()
        .withMessage('Please provide a valid live demo URL'),
    body('status')
        .optional()
        .isIn(['planned', 'in-progress', 'completed'])
        .withMessage('Invalid status value')
];

export const validateInternship = [
    body('company')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Company name must be between 2 and 200 characters'),
    body('role')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Role must be between 2 and 200 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 5000 })
        .withMessage('Description is too long'),
    body('technologies')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Technologies field is too long'),
    body('start_date')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid start date'),
    body('end_date')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid end date')
        .custom((value, { req }) => {
            if (req.body.start_date && value && new Date(value) < new Date(req.body.start_date)) {
                throw new Error('End date cannot be before start date');
            }
            return true;
        }),
    body('status')
        .optional()
        .isIn(['applied', 'ongoing', 'completed', 'rejected'])
        .withMessage('Invalid status value')
];

export const validateCertificate = [
    body('cert_name')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Certificate name must be between 2 and 200 characters'),
    body('organization')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Organization must be between 2 and 200 characters'),
    body('issue_date')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid issue date'),
    body('expiry_date')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid expiry date')
        .custom((value, { req }) => {
            if (req.body.issue_date && value && new Date(value) < new Date(req.body.issue_date)) {
                throw new Error('Expiry date cannot be before issue date');
            }
            return true;
        })
];

export const validateCyberLab = [
    body('platform')
        .isIn(['tryhackme', 'hackthebox', 'portswigger', 'overthewire', 'other'])
        .withMessage('Invalid platform selection'),
    body('lab_name')
        .trim()
        .isLength({ min: 2, max: 200 })
        .withMessage('Lab name must be between 2 and 200 characters'),
    body('difficulty')
        .isIn(['easy', 'medium', 'hard', 'insane'])
        .withMessage('Invalid difficulty level'),
    body('score')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Score must be a non-negative integer'),
    body('total_tasks')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Total tasks must be a non-negative integer'),
    body('completed_tasks')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Completed tasks must be a non-negative integer'),
    body('url')
        .optional()
        .trim()
        .isURL()
        .withMessage('Please provide a valid URL'),
    body('status')
        .optional()
        .isIn(['in-progress', 'completed'])
        .withMessage('Invalid status value')
];

export const validatePasswordReport = [
    body('password')
        .isLength({ min: 1, max: 128 })
        .withMessage('Password must be between 1 and 128 characters')
];

export const validateURLReport = [
    body('url')
        .trim()
        .isURL()
        .withMessage('Please provide a valid URL')
        .isLength({ max: 2000 })
        .withMessage('URL is too long')
];

export const validateIdParam = [
    param('id')
        .isInt({ min: 1 })
        .withMessage('Invalid ID parameter')
];

export const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
];
