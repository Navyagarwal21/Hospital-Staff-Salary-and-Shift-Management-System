// Hospital Staff Management System - Main JS

document.addEventListener('DOMContentLoaded', function () {

    // Inject CSRF token into all forms
    const csrfMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfMeta) {
        const csrfToken = csrfMeta.getAttribute('content');
        document.querySelectorAll('form').forEach(form => {
            if (!form.querySelector('input[name="_csrf"]')) {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = '_csrf';
                input.value = csrfToken;
                form.prepend(input);
            }
        });
    }

    // Auto-dismiss alerts after 4 seconds
    const alerts = document.querySelectorAll('.alert-auto-dismiss');
    alerts.forEach(alert => {
        setTimeout(() => {
            const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
            bsAlert.close();
        }, 4000);
    });

    // Confirm delete dialogs
    document.querySelectorAll('.form-delete').forEach(form => {
        form.addEventListener('submit', function (e) {
            const label = this.dataset.label || 'this item';
            if (!confirm(`Are you sure you want to delete ${label}? This action cannot be undone.`)) {
                e.preventDefault();
            }
        });
    });

    // Highlight active sidebar link
    const currentPath = window.location.pathname;
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        const href = link.getAttribute('href');
        if (href && currentPath.startsWith(href) && href !== '/') {
            link.classList.add('active');
        } else if (href === '/dashboard' && currentPath === '/dashboard') {
            link.classList.add('active');
        }
    });

    // Populate edit modals with data attributes
    document.querySelectorAll('[data-bs-target]').forEach(btn => {
        btn.addEventListener('click', function () {
            const target = document.querySelector(this.dataset.bsTarget);
            if (!target) return;
            const data = this.dataset;
            Object.keys(data).forEach(key => {
                if (key === 'bsTarget' || key === 'bsToggle') return;
                const field = target.querySelector(`[name="${key}"]`);
                if (field) {
                    field.value = data[key];
                }
            });
            // Update form action if provided
            if (data.formAction) {
                const form = target.querySelector('form');
                if (form) form.action = data.formAction;
            }
        });
    });
});
