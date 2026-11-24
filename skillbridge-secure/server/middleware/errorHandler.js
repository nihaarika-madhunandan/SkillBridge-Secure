const errorHandler = (err, req, res, _next) => {
    console.error('Error:', {
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
        path: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userId: req.user?.id
    });

    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: 'Request payload is too large'
        });
    }

    if (err.name === 'SyntaxError' && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            error: 'Invalid JSON in request body'
        });
    }

    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            success: false,
            error: 'A record with this information already exists'
        });
    }

    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            success: false,
            error: 'Referenced record does not exist'
        });
    }

    if (err.code === 'ER_DATA_TOO_LONG') {
        return res.status(400).json({
            success: false,
            error: 'One or more fields contain data that is too long'
        });
    }

    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            error: 'Invalid authentication token'
        });
    }

    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            error: 'Authentication token has expired'
        });
    }

    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            success: false,
            error: 'File size exceeds the allowed limit'
        });
    }

    if (err.name === 'MulterError') {
        return res.status(400).json({
            success: false,
            error: `File upload error: ${err.message}`
        });
    }

    const statusCode = err.statusCode || err.status || 500;
    const message = process.env.NODE_ENV === 'production'
        ? 'An internal server error occurred'
        : err.message;

    res.status(statusCode).json({
        success: false,
        error: message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
};

export default errorHandler;
