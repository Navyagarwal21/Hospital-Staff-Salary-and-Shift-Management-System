const express = require('express');
const router = express.Router();
const db = require('../database/db');

// GET /attendance
router.get('/', async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const selectedDate = req.query.date || today;

        const [staffList] = await db.execute(
            `SELECT s.id, s.name, s.role, d.name AS department_name,
                    a.status AS att_status, a.overtime_hours, a.shift_id AS att_shift_id,
                    a.notes, sh.name AS shift_name
             FROM staff s
             LEFT JOIN departments d ON s.department_id = d.id
             LEFT JOIN attendance a ON a.staff_id = s.id AND a.attendance_date = ?
             LEFT JOIN shifts sh ON a.shift_id = sh.id
             WHERE s.status = 'active'
             ORDER BY s.name`,
            [selectedDate]
        );

        const [shifts] = await db.execute('SELECT * FROM shifts ORDER BY name');

        res.render('attendance', {
            staffList,
            shifts,
            selectedDate,
            success: req.query.success || null,
            error: req.query.error || null
        });
    } catch (err) {
        console.error(err);
        res.render('attendance', { staffList: [], shifts: [], selectedDate: '', error: 'Failed to load attendance.', success: null });
    }
});

// POST /attendance (save attendance for a date)
router.post('/', async (req, res) => {
    const { attendance_date, staff_id, status, shift_id, overtime_hours, notes } = req.body;

    if (!attendance_date) {
        return res.redirect('/attendance?error=Attendance+date+is+required.');
    }

    // staff_id, status, etc. may be arrays if multiple staff
    const staffIds = Array.isArray(staff_id) ? staff_id : [staff_id];
    const statuses = Array.isArray(status) ? status : [status];
    const shiftIds = Array.isArray(shift_id) ? shift_id : [shift_id];
    const overtimeHours = Array.isArray(overtime_hours) ? overtime_hours : [overtime_hours];
    const notesList = Array.isArray(notes) ? notes : [notes];

    try {
        for (let i = 0; i < staffIds.length; i++) {
            const sid = staffIds[i];
            const st = statuses[i] || 'present';
            const shId = shiftIds[i] || null;
            const ot = parseFloat(overtimeHours[i]) || 0;
            const note = notesList[i] || null;

            await db.execute(
                `INSERT INTO attendance (staff_id, attendance_date, status, shift_id, overtime_hours, notes)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE status = VALUES(status), shift_id = VALUES(shift_id),
                 overtime_hours = VALUES(overtime_hours), notes = VALUES(notes)`,
                [sid, attendance_date, st, shId || null, ot, note]
            );
        }
        res.redirect(`/attendance?date=${attendance_date}&success=Attendance+saved+successfully.`);
    } catch (err) {
        console.error(err);
        res.redirect(`/attendance?date=${attendance_date}&error=Failed+to+save+attendance.`);
    }
});

module.exports = router;
