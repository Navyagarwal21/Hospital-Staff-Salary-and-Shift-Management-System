const express = require('express');
const router = express.Router();
const db = require('../database/db');

// GET /departments
router.get('/', async (req, res) => {
    try {
        const [departments] = await db.execute(
            `SELECT d.*, COUNT(s.id) AS staff_count
             FROM departments d
             LEFT JOIN staff s ON s.department_id = d.id AND s.status = 'active'
             GROUP BY d.id
             ORDER BY d.name`
        );
        res.render('departments', {
            departments,
            success: req.query.success || null,
            error: req.query.error || null
        });
    } catch (err) {
        console.error(err);
        res.render('departments', { departments: [], error: 'Failed to load departments.', success: null });
    }
});

// POST /departments (create)
router.post('/', async (req, res) => {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
        return res.redirect('/departments?error=Department+name+is+required.');
    }
    try {
        await db.execute('INSERT INTO departments (name, description) VALUES (?, ?)', [name.trim(), description || null]);
        res.redirect('/departments?success=Department+added+successfully.');
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.redirect('/departments?error=Department+name+already+exists.');
        }
        console.error(err);
        res.redirect('/departments?error=Failed+to+add+department.');
    }
});

// POST /departments/:id/update
router.post('/:id/update', async (req, res) => {
    const { name, description } = req.body;
    const { id } = req.params;
    if (!name || !name.trim()) {
        return res.redirect('/departments?error=Department+name+is+required.');
    }
    try {
        await db.execute('UPDATE departments SET name = ?, description = ? WHERE id = ?', [name.trim(), description || null, id]);
        res.redirect('/departments?success=Department+updated+successfully.');
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.redirect('/departments?error=Department+name+already+exists.');
        }
        console.error(err);
        res.redirect('/departments?error=Failed+to+update+department.');
    }
});

// POST /departments/:id/delete
router.post('/:id/delete', async (req, res) => {
    const { id } = req.params;
    try {
        await db.execute('DELETE FROM departments WHERE id = ?', [id]);
        res.redirect('/departments?success=Department+deleted+successfully.');
    } catch (err) {
        if (err.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.redirect('/departments?error=Cannot+delete+department+with+active+staff.');
        }
        console.error(err);
        res.redirect('/departments?error=Failed+to+delete+department.');
    }
});

module.exports = router;
