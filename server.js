require('dotenv').config();
const express = require('express');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const path = require('path');

const authRoutes = require('./routes/auth');
const departmentRoutes = require('./routes/departments');
const staffRoutes = require('./routes/staff');
const attendanceRoutes = require('./routes/attendance');
const payrollRoutes = require('./routes/payroll');
const { requireAuth } = require('./middleware/auth');
const { csrfMiddleware, verifyCsrf } = require('./middleware/csrf');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'hospital-mgmt-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 8, // 8 hours
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
    }
}));

// Rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: 'Too many requests from this IP, please try again after 15 minutes.',
    standardHeaders: true,
    legacyHeaders: false
});
app.use('/login', authLimiter);

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500,
    standardHeaders: true,
    legacyHeaders: false
});
app.use(['/departments', '/staff', '/attendance', '/payroll', '/dashboard'], apiLimiter);

// Make session user available in all views
app.use((req, res, next) => {
    res.locals.adminUsername = req.session.adminUsername || null;
    next();
});

// CSRF protection
app.use(csrfMiddleware);
app.use(verifyCsrf);

// Routes
app.use('/', authRoutes);
app.get('/', (req, res) => res.redirect('/dashboard'));
app.get('/dashboard', requireAuth, async (req, res) => {
    const db = require('./database/db');
    try {
        const [[{ staffCount }]] = await db.execute("SELECT COUNT(*) AS staffCount FROM staff WHERE status = 'active'");
        const [[{ deptCount }]] = await db.execute('SELECT COUNT(*) AS deptCount FROM departments');
        const today = new Date().toISOString().split('T')[0];
        const [[{ presentToday }]] = await db.execute(
            "SELECT COUNT(*) AS presentToday FROM attendance WHERE attendance_date = ? AND status = 'present'", [today]
        );
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        const [[{ totalPayroll }]] = await db.execute(
            'SELECT COALESCE(SUM(net_salary), 0) AS totalPayroll FROM salary_records WHERE month = ? AND year = ?',
            [currentMonth, currentYear]
        );
        const [recentPayroll] = await db.execute(
            `SELECT sr.*, s.name AS staff_name, d.name AS department_name
             FROM salary_records sr
             JOIN staff s ON sr.staff_id = s.id
             JOIN departments d ON s.department_id = d.id
             ORDER BY sr.generated_at DESC LIMIT 5`
        );
        res.render('dashboard', { staffCount, deptCount, presentToday, totalPayroll, recentPayroll, today });
    } catch (err) {
        console.error(err);
        res.render('dashboard', { staffCount: 0, deptCount: 0, presentToday: 0, totalPayroll: 0, recentPayroll: [], today: '' });
    }
});

app.use('/departments', requireAuth, departmentRoutes);
app.use('/staff', requireAuth, staffRoutes);
app.use('/attendance', requireAuth, attendanceRoutes);
app.use('/payroll', requireAuth, payrollRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).render('404');
});

app.listen(PORT, () => {
    console.log(`Hospital Management System running at http://localhost:${PORT}`);
});

module.exports = app;
