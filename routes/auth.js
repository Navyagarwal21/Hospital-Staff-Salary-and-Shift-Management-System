const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database/db');

// GET /login
router.get('/login', (req, res) => {
    if (req.session && req.session.adminId) {
        return res.redirect('/dashboard');
    }
    res.render('login', { error: null });
});

// POST /login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.render('login', { error: 'Username and password are required.' });
    }
    try {
        const [rows] = await db.execute('SELECT * FROM admins WHERE username = ?', [username]);
        if (rows.length === 0) {
            return res.render('login', { error: 'Invalid username or password.' });
        }
        const admin = rows[0];
        const match = await bcrypt.compare(password, admin.password);
        if (!match) {
            return res.render('login', { error: 'Invalid username or password.' });
        }
        req.session.adminId = admin.id;
        req.session.adminUsername = admin.username;
        const returnTo = req.session.returnTo || '/dashboard';
        delete req.session.returnTo;
        res.redirect(returnTo);
    } catch (err) {
        console.error(err);
        res.render('login', { error: 'A server error occurred. Please try again.' });
    }
});

// GET /logout
router.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

module.exports = router;
