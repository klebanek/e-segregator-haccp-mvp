/**
 * e-Segregator HACCP MVP - Dashboard KPI Module
 * @module dashboard-kpi
 * @description Real-time KPI dashboard with metrics
 */

const DashboardKPI = {
    async init() {
        console.log('[DashboardKPI] Initializing...');
    },

    async render() {
        const container = document.getElementById('kpi-container');
        if (!container) return;

        const metrics = await this.calculateMetrics();

        container.innerHTML = `
            <div class="kpi-header">
                <h3><i class="fas fa-chart-line" aria-hidden="true"></i> Panel KPI</h3>
                <button class="btn btn-small btn-secondary" onclick="DashboardKPI.refresh()" aria-label="Odśwież dane">
                    <i class="fas fa-sync-alt"></i> Odśwież
                </button>
            </div>

            <div class="kpi-grid">
                ${this.renderMetricCard('overdue-tests', 'Przeterminowane badania', metrics.overdueTests, 'fas fa-flask', this.getOverdueStatus(metrics.overdueTests))}
                ${this.renderMetricCard('pending-trainings', 'Planowane szkolenia', metrics.pendingTrainings, 'fas fa-graduation-cap', 'info')}
                ${this.renderMetricCard('temp-alerts', 'Alerty temperaturowe', metrics.tempAlerts, 'fas fa-thermometer-half', this.getAlertStatus(metrics.tempAlerts))}
                ${this.renderMetricCard('active-reminders', 'Aktywne przypomnienia', metrics.activeReminders, 'fas fa-bell', 'info')}
            </div>

            <div class="kpi-alerts-section">
                <h4><i class="fas fa-exclamation-circle"></i> Alerty wymagające uwagi</h4>
                <div class="kpi-alerts-list" id="kpi-alerts-list">
                    ${this.renderAlerts(metrics.alerts)}
                </div>
            </div>
        `;
    },

    renderMetricCard(id, label, value, icon, status) {
        return `
            <div class="kpi-card kpi-card-${status}" id="kpi-${id}">
                <div class="kpi-icon">
                    <i class="${icon}" aria-hidden="true"></i>
                </div>
                <div class="kpi-content">
                    <span class="kpi-value">${value}</span>
                    <span class="kpi-label">${label}</span>
                </div>
            </div>
        `;
    },

    renderAlerts(alerts) {
        if (!alerts || alerts.length === 0) {
            return `
                <div class="kpi-no-alerts">
                    <i class="fas fa-check-circle"></i>
                    <p>Brak alertów - system działa prawidłowo</p>
                </div>
            `;
        }

        return alerts.map(alert => `
            <div class="kpi-alert kpi-alert-${alert.severity}">
                <div class="kpi-alert-icon">
                    <i class="${this.getAlertIcon(alert.type)}" aria-hidden="true"></i>
                </div>
                <div class="kpi-alert-content">
                    <strong>${alert.title}</strong>
                    <p>${alert.message}</p>
                </div>
                <div class="kpi-alert-action">
                    ${alert.action ? `<button class="btn btn-small" onclick="${alert.action.handler}">${alert.action.label}</button>` : ''}
                </div>
            </div>
        `).join('');
    },

    async calculateMetrics() {
        const metrics = {
            overdueTests: 0,
            pendingTrainings: 0,
            tempAlerts: 0,
            activeReminders: 0,
            alerts: []
        };

        try {
            const [tests, trainings, temperatureLog, reminders] = await Promise.all([
                storage.load('tests') || [],
                storage.load('trainings') || [],
                storage.load('temperatureLog') || [],
                storage.load('reminders') || []
            ]);

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Tests analysis
            if (Array.isArray(tests)) {
                tests.forEach(test => {
                    if (test.nextTest) {
                        const nextTestDate = new Date(test.nextTest);
                        if (nextTestDate < today) {
                            metrics.overdueTests++;
                        }
                    }
                    if (test.status === 'Przeterminowane') {
                        metrics.overdueTests++;
                    }
                });

                if (metrics.overdueTests > 0) {
                    metrics.alerts.push({
                        type: 'test',
                        severity: 'danger',
                        title: `${metrics.overdueTests} przeterminowanych badań`,
                        message: 'Należy pilnie wykonać badania laboratoryjne',
                        action: { label: 'Zobacz', handler: "showPage('badania')" }
                    });
                }
            }

            // Trainings analysis
            if (Array.isArray(trainings)) {
                trainings.forEach(training => {
                    if (training.status === 'Planowane') {
                        metrics.pendingTrainings++;
                    }
                });
            }

            // Temperature alerts
            if (Array.isArray(temperatureLog)) {
                const recentLogs = temperatureLog.slice(-50);
                recentLogs.forEach(log => {
                    if (log.status === 'Poza normą' || log.status === 'Przekroczenie') {
                        metrics.tempAlerts++;
                    }
                });

                if (metrics.tempAlerts > 0) {
                    metrics.alerts.push({
                        type: 'temperature',
                        severity: 'warning',
                        title: `${metrics.tempAlerts} alertów temperaturowych`,
                        message: 'Wykryto odchylenia w ostatnich pomiarach',
                        action: { label: 'Zobacz', handler: "showPage('rejestry')" }
                    });
                }
            }

            // Active reminders
            if (Array.isArray(reminders)) {
                reminders.forEach(reminder => {
                    if (reminder.status !== 'completed') {
                        metrics.activeReminders++;
                    }
                });
            }

        } catch (error) {
            console.error('[DashboardKPI] Error calculating metrics:', error);
        }

        return metrics;
    },

    getOverdueStatus(count) {
        if (count === 0) return 'success';
        return 'danger';
    },

    getAlertStatus(count) {
        if (count === 0) return 'success';
        if (count <= 3) return 'warning';
        return 'danger';
    },

    getAlertIcon(type) {
        const icons = {
            'test': 'fas fa-flask',
            'temperature': 'fas fa-thermometer-half',
            'training': 'fas fa-graduation-cap',
            'reminder': 'fas fa-bell'
        };
        return icons[type] || 'fas fa-exclamation-circle';
    },

    async refresh() {
        const refreshBtn = document.querySelector('#kpi-container .btn');
        if (refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Odświeżanie...';
            refreshBtn.disabled = true;
        }

        await this.render();

        if (typeof Notifications !== 'undefined') {
            Notifications.success('Panel KPI został odświeżony');
        }
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DashboardKPI;
}
