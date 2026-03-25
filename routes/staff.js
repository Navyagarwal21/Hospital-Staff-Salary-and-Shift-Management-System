const express = require('express');
const router = express.Router();
const db = require('../database/db');

// GET /staff
router.get('/', async (req, res) => {
    try {
        const [staff] = await db.execute(
            `SELECT s.*, d.name AS department_name, sh.name AS shift_name
             FROM staff s
             LEFT JOIN departments d ON s.department_id = d.id
             LEFT JOIN shifts sh ON s.shift_id = sh.id
             ORDER BY s.name`
        );
        const [departments] = await db.execute('SELECT * FROM departments ORDER BY name');
        const [shifts] = await db.execute('SELECT * FROM shifts ORDER BY name');
        res.render('staff', {
            staff,
            departments,
            shifts,
            success: req.query.success || null,
            error: req.query.error || null
        });
    } catch (err) {
        console.error(err);
        res.render('staff', { staff: [], departments: [], shifts: [], error: 'Failed to load staff.', success: null });
    }
});

// POST /staff (create)
router.post('/', async (req, res) => {
    const { name, role, department_id, shift_id, basic_salary, joining_date, phone, email } = req.body;
    if (!name || !role || !department_id || !basic_salary || !joining_date) {
        return res.redirect('/staff?error=Name,+role,+department,+salary+and+joining+date+are+required.');
    }
    try {
        await db.execute(
            `INSERT INTO staff (name, role, department_id, shift_id, basic_salary, joining_date, phone, email)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name.trim(), role.trim(), department_id, shift_id || null, basic_salary, joining_date, phone || null, email || null]
        );
        res.redirect('/staff?success=Staff+member+added+successfully.');
    } catch (err) {
        console.error(err);
        res.redirect('/staff?error=Failed+to+add+staff+member.');
    }
});

// POST /staff/:id/update
router.post('/:id/update', async (req, res) => {
    const { name, role, department_id, shift_id, basic_salary, joining_date, phone, email, status } = req.body;
    const { id } = req.params;
    if (!name || !role || !department_id || !basic_salary || !joining_date) {
        return res.redirect('/staff?error=Name,+role,+department,+salary+and+joining+date+are+required.');
    }
    try {
        await db.execute(
            `UPDATE staff SET name = ?, role = ?, department_id = ?, shift_id = ?,
             basic_salary = ?, joining_date = ?, phone = ?, email = ?, status = ?
             WHERE id = ?`,
            [name.trim(), role.trim(), department_id, shift_id || null, basic_salary,
             joining_date, phone || null, email || null, status || 'active', id]
        );
        res.redirect('/staff?success=Staff+member+updated+successfully.');
    } catch (err) {
        console.error(err);
        res.redirect('/staff?error=Failed+to+update+staff+member.');
    }
});

// POST /staff/:id/delete
router.post('/:id/delete', async (req, res) => {
    const { id } = req.params;
    try {
        await db.execute('DELETE FROM staff WHERE id = ?', [id]);
        res.redirect('/staff?success=Staff+member+deleted+successfully.');
    } catch (err) {
        console.error(err);
        res.redirect('/staff?error=Failed+to+delete+staff+member.');
    }
});

module.exports = router;
