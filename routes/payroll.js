const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Helper: get working days in a month (Mon-Sat, 26 days standard, or count from attendance)
function getWorkingDaysInMonth(year, month) {
    const daysInMonth = new Date(year, month, 0).getDate();
    let workingDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
        const day = new Date(year, month - 1, d).getDay();
        if (day !== 0) workingDays++; // Exclude Sundays
    }
    return workingDays;
}

// GET /payroll - show payroll generation form and existing records
router.get('/', async (req, res) => {
    try {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;

        const selectedMonth = parseInt(req.query.month) || currentMonth;
        const selectedYear = parseInt(req.query.year) || currentYear;

        const [records] = await db.execute(
            `SELECT sr.*, s.name AS staff_name, s.role, d.name AS department_name
             FROM salary_records sr
             JOIN staff s ON sr.staff_id = s.id
             JOIN departments d ON s.department_id = d.id
             WHERE sr.month = ? AND sr.year = ?
             ORDER BY s.name`,
            [selectedMonth, selectedYear]
        );

        const [staffList] = await db.execute(
            `SELECT s.id, s.name FROM staff s WHERE s.status = 'active' ORDER BY s.name`
        );

        const years = [];
        for (let y = currentYear - 2; y <= currentYear + 1; y++) years.push(y);

        res.render('payroll', {
            records,
            staffList,
            selectedMonth,
            selectedYear,
            years,
            success: req.query.success || null,
            error: req.query.error || null
        });
    } catch (err) {
        console.error(err);
        res.render('payroll', { records: [], staffList: [], selectedMonth: 1, selectedYear: 2025, years: [], error: 'Failed to load payroll.', success: null });
    }
});

// POST /payroll/generate - generate payroll for a month
router.post('/generate', async (req, res) => {
    const { month, year } = req.body;
    const m = parseInt(month);
    const y = parseInt(year);

    if (!m || !y || m < 1 || m > 12) {
        return res.redirect(`/payroll?month=${m}&year=${y}&error=Invalid+month+or+year.`);
    }

    try {
        // Get all active staff
        const [staffList] = await db.execute(
            `SELECT s.*, d.name AS department_name
             FROM staff s
             JOIN departments d ON s.department_id = d.id
             WHERE s.status = 'active'`
        );

        const workingDays = getWorkingDaysInMonth(y, m);

        for (const staff of staffList) {
            // Get attendance for the month
            const [attRows] = await db.execute(
                `SELECT status, overtime_hours
                 FROM attendance
                 WHERE staff_id = ? AND MONTH(attendance_date) = ? AND YEAR(attendance_date) = ?`,
                [staff.id, m, y]
            );

            let daysPresent = 0;
            let daysAbsent = 0;
            let totalOvertimeHours = 0;

            for (const att of attRows) {
                if (att.status === 'present') daysPresent++;
                else if (att.status === 'half_day') daysPresent += 0.5;
                else if (att.status === 'absent') daysAbsent++;
                totalOvertimeHours += parseFloat(att.overtime_hours) || 0;
            }

            const basicSalary = parseFloat(staff.basic_salary);
            // Per day salary
            const perDaySalary = basicSalary / workingDays;
            // Earned basic (based on attendance)
            const earnedBasic = perDaySalary * daysPresent;
            // Overtime pay: overtime rate = 1.5x hourly rate (8 hrs/day)
            const hourlyRate = basicSalary / (workingDays * 8);
            const overtimePay = totalOvertimeHours * hourlyRate * 1.5;
            // Absence deduction
            const absenceDeduction = perDaySalary * daysAbsent;
            // Net salary
            const netSalary = earnedBasic + overtimePay;

            await db.execute(
                `INSERT INTO salary_records
                 (staff_id, month, year, basic_salary, total_working_days, days_present, days_absent,
                  total_overtime_hours, overtime_pay, deductions, net_salary)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 basic_salary = VALUES(basic_salary),
                 total_working_days = VALUES(total_working_days),
                 days_present = VALUES(days_present),
                 days_absent = VALUES(days_absent),
                 total_overtime_hours = VALUES(total_overtime_hours),
                 overtime_pay = VALUES(overtime_pay),
                 deductions = VALUES(deductions),
                 net_salary = VALUES(net_salary),
                 generated_at = CURRENT_TIMESTAMP`,
                [staff.id, m, y, basicSalary, workingDays, daysPresent, daysAbsent,
                 totalOvertimeHours, overtimePay.toFixed(2), absenceDeduction.toFixed(2), netSalary.toFixed(2)]
            );
        }

        res.redirect(`/payroll?month=${m}&year=${y}&success=Payroll+generated+successfully+for+${staffList.length}+staff+members.`);
    } catch (err) {
        console.error(err);
        res.redirect(`/payroll?month=${month}&year=${year}&error=Failed+to+generate+payroll.`);
    }
});

// GET /payroll/report/:staffId - view individual salary history
router.get('/report/:staffId', async (req, res) => {
    const { staffId } = req.params;
    try {
        const [staffRows] = await db.execute(
            `SELECT s.*, d.name AS department_name, sh.name AS shift_name
             FROM staff s
             LEFT JOIN departments d ON s.department_id = d.id
             LEFT JOIN shifts sh ON s.shift_id = sh.id
             WHERE s.id = ?`,
            [staffId]
        );
        if (staffRows.length === 0) {
            return res.redirect('/payroll?error=Staff+member+not+found.');
        }
        const staff = staffRows[0];

        const [records] = await db.execute(
            `SELECT * FROM salary_records WHERE staff_id = ? ORDER BY year DESC, month DESC`,
            [staffId]
        );

        res.render('salary_report', { staff, records, error: null });
    } catch (err) {
        console.error(err);
        res.redirect('/payroll?error=Failed+to+load+salary+report.');
    }
});

module.exports = router;
