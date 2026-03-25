const crypto = require('crypto');

function generateCsrfToken(req) {
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    return req.session.csrfToken;
}

function csrfMiddleware(req, res, next) {
    const token = generateCsrfToken(req);
    res.locals.csrfToken = token;
    next();
}

function verifyCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }
    const sessionToken = req.session && req.session.csrfToken;
    const bodyToken = req.body && req.body._csrf;
    if (!sessionToken || !bodyToken || sessionToken !== bodyToken) {
        return res.status(403).send('Forbidden: invalid CSRF token.');
    }
    next();
}

module.exports = { csrfMiddleware, verifyCsrf };
