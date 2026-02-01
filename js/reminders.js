/**
 * e-Segregator HACCP MVP - Reminders Module
 * @module reminders
 * @description System for managing reminders and notifications
 */

const Reminders = {
    storeName: 'reminders',
    checkInterval: 60000,
    intervalId: null,
    notificationPermission: 'default',

    types: {
        TEMPERATURE: { id: 'temperature', label: 'Pomiar temperatury', icon: 'fa-thermometer-half', color: '#17a2b8' },
        TRAINING: { id: 'training', label: 'Szkolenie', icon: 'fa-graduation-cap', color: '#28a745' },
        TEST: { id: 'test', label: 'Badanie laboratoryjne', icon: 'fa-flask', color: '#6f42c1' },
        DELIVERY: { id: 'delivery', label: 'Dostawa', icon: 'fa-truck', color: '#fd7e14' },
        CUSTOM: { id: 'custom', label: 'Inne', icon: 'fa-bell', color: '#6c757d' }
    },

    async init() {
        console.log('[Reminders] Initializing...');
        await this.requestNotificationPermission();
        this.startPeriodicCheck();
        await this.checkReminders();
        console.log('[Reminders] Initialized');
    },

    async requestNotificationPermission() {
        if (!('Notification' in window)) {
            console.warn('[Reminders] Notifications not supported');
            return;
        }

        if (Notification.permission === 'granted') {
            this.notificationPermission = 'granted';
        } else if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            this.notificationPermission = permission;
        } else {
            this.notificationPermission = 'denied';
        }
    },

    startPeriodicCheck() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }
        this.intervalId = setInterval(() => {
            this.checkReminders();
        }, this.checkInterval);
    },

    async load() {
        const reminders = await storage.load(this.storeName) || [];
        return reminders;
    },

    async save(reminders) {
        await storage.save(this.storeName, reminders);
    },

    async add(reminder) {
        const reminders = await this.load();

        const newReminder = {
            id: Utils.generateId(),
            type: reminder.type || 'custom',
            title: reminder.title,
            description: reminder.description || '',
            datetime: reminder.datetime,
            repeat: reminder.repeat || 'none',
            enabled: true,
            notified: false,
            createdAt: new Date().toISOString()
        };

        reminders.push(newReminder);
        await this.save(reminders);

        Notifications.success('Przypomnienie zostało dodane');
        return newReminder;
    },

    async update(id, updates) {
        const reminders = await this.load();
        const index = reminders.findIndex(r => r.id === id);

        if (index !== -1) {
            reminders[index] = { ...reminders[index], ...updates };
            await this.save(reminders);
            return true;
        }
        return false;
    },

    async delete(id) {
        let reminders = await this.load();
        reminders = reminders.filter(r => r.id !== id);
        await this.save(reminders);
    },

    async checkReminders() {
        const reminders = await this.load();
        const now = new Date();
        let updated = false;

        for (const reminder of reminders) {
            if (!reminder.enabled || reminder.notified) continue;

            const reminderTime = new Date(reminder.datetime);

            if (reminderTime <= now && (now - reminderTime) < 5 * 60 * 1000) {
                await this.triggerReminder(reminder);
                reminder.notified = true;
                updated = true;

                if (reminder.repeat !== 'none') {
                    const nextTime = this.calculateNextTime(reminderTime, reminder.repeat);
                    reminder.datetime = nextTime.toISOString();
                    reminder.notified = false;
                }
            }
        }

        if (updated) {
            await this.save(reminders);
        }
    },

    calculateNextTime(currentTime, repeat) {
        const next = new Date(currentTime);

        switch (repeat) {
            case 'daily':
                next.setDate(next.getDate() + 1);
                break;
            case 'weekly':
                next.setDate(next.getDate() + 7);
                break;
            case 'monthly':
                next.setMonth(next.getMonth() + 1);
                break;
        }

        return next;
    },

    async triggerReminder(reminder) {
        const typeInfo = this.types[reminder.type.toUpperCase()] || this.types.CUSTOM;

        Notifications.show(reminder.title, 'info', {
            title: 'Przypomnienie',
            duration: 0,
            icon: `fas ${typeInfo.icon}`
        });

        if (this.notificationPermission === 'granted') {
            try {
                new Notification('e-Segregator HACCP - Przypomnienie', {
                    body: reminder.title,
                    icon: './icons/icon-192x192.svg',
                    tag: `reminder-${reminder.id}`,
                    requireInteraction: true
                });
            } catch (error) {
                console.warn('[Reminders] Browser notification failed:', error);
            }
        }
    },

    async getUpcoming(days = 7) {
        const reminders = await this.load();
        const now = new Date();
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() + days);

        return reminders
            .filter(r => {
                if (!r.enabled) return false;
                const reminderTime = new Date(r.datetime);
                return reminderTime >= now && reminderTime <= cutoff;
            })
            .sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    },

    async getActiveCount() {
        const reminders = await this.load();
        return reminders.filter(r => r.enabled).length;
    },

    async updateBadge() {
        const count = await this.getActiveCount();
        const badge = document.getElementById('reminders-badge');

        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        }
    },

    showAddForm() {
        const typeOptions = Object.values(this.types)
            .map(t => `<option value="${t.id}">${t.label}</option>`)
            .join('');

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0);
        const defaultDateTime = tomorrow.toISOString().slice(0, 16);

        Modal.open({
            title: 'Nowe przypomnienie',
            content: `
                <form id="reminder-form">
                    <div class="form-group">
                        <label for="reminder-type">Typ przypomnienia</label>
                        <select id="reminder-type" name="type" class="form-control">
                            ${typeOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="reminder-title">Tytuł <span class="required">*</span></label>
                        <input type="text" id="reminder-title" name="title" class="form-control" placeholder="np. Pomiar temperatury lodówki" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="reminder-datetime">Data i godzina <span class="required">*</span></label>
                            <input type="datetime-local" id="reminder-datetime" name="datetime" class="form-control" value="${defaultDateTime}" required>
                        </div>
                        <div class="form-group">
                            <label for="reminder-repeat">Powtarzaj</label>
                            <select id="reminder-repeat" name="repeat" class="form-control">
                                <option value="none">Nie powtarzaj</option>
                                <option value="daily">Codziennie</option>
                                <option value="weekly">Co tydzień</option>
                                <option value="monthly">Co miesiąc</option>
                            </select>
                        </div>
                    </div>
                </form>
            `,
            footer: `
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Anuluj</button>
                <button type="submit" form="reminder-form" class="btn btn-success">
                    <i class="fas fa-plus"></i> Dodaj
                </button>
            `,
            onOpen: () => {
                document.getElementById('reminder-form').onsubmit = async (e) => {
                    e.preventDefault();
                    const formData = new FormData(e.target);
                    const data = Object.fromEntries(formData.entries());

                    if (!data.title) {
                        Notifications.warning('Wprowadź tytuł przypomnienia');
                        return;
                    }

                    await this.add(data);
                    Modal.close();
                    this.display();
                };
            }
        });
    },

    async display() {
        const listContainer = document.getElementById('reminders-list');
        if (!listContainer) return;

        const reminders = await this.load();
        const upcoming = await this.getUpcoming(7);

        await this.updateBadge();

        const formatDateTime = (datetime) => {
            const d = new Date(datetime);
            return `${Utils.formatDate(d)} ${d.toTimeString().substring(0, 5)}`;
        };

        const renderReminder = (r) => {
            const typeInfo = this.types[r.type.toUpperCase()] || this.types.CUSTOM;
            const isOverdue = new Date(r.datetime) < new Date();

            return `
                <div class="reminder-item ${isOverdue ? 'overdue' : ''} ${!r.enabled ? 'disabled' : ''}">
                    <div class="reminder-icon" style="background-color: ${typeInfo.color}">
                        <i class="fas ${typeInfo.icon}"></i>
                    </div>
                    <div class="reminder-content">
                        <div class="reminder-title">${Utils.escapeHtml(r.title)}</div>
                        <div class="reminder-time">
                            <i class="far fa-clock"></i> ${formatDateTime(r.datetime)}
                        </div>
                    </div>
                    <button class="btn btn-small btn-icon" onclick="Reminders.confirmDelete('${r.id}'); event.stopPropagation();" title="Usuń">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        };

        let html = '';

        if (upcoming.length > 0) {
            html += `
                <div class="reminders-section-title">
                    <i class="fas fa-calendar-alt"></i> Nadchodzące (${upcoming.length})
                </div>
                ${upcoming.map(renderReminder).join('')}
            `;
        }

        if (reminders.length === 0) {
            html = `
                <div class="reminders-empty">
                    <i class="fas fa-bell-slash"></i>
                    <p>Brak przypomnień</p>
                    <small>Kliknij "Nowe" aby dodać</small>
                </div>
            `;
        } else if (upcoming.length === 0) {
            html = `
                <div class="reminders-empty">
                    <i class="fas fa-check-circle"></i>
                    <p>Wszystko zrobione!</p>
                    <small>Brak aktywnych przypomnień</small>
                </div>
            `;
        }

        listContainer.innerHTML = html;
    },

    async confirmDelete(id) {
        const confirmed = await Modal.confirm('Czy na pewno chcesz usunąć to przypomnienie?');

        if (confirmed) {
            await this.delete(id);
            Notifications.success('Przypomnienie zostało usunięte');
            this.display();
        }
    },

    async generateFromData() {
        const loading = Notifications.loading('Generowanie przypomnień...');
        let added = 0;

        try {
            const trainings = await storage.load('trainings') || [];
            for (const training of trainings) {
                if (training.status === 'Planowane' && training.date) {
                    const reminderDate = new Date(training.date);
                    reminderDate.setDate(reminderDate.getDate() - 1);
                    reminderDate.setHours(9, 0, 0, 0);

                    if (reminderDate > new Date()) {
                        await this.add({
                            type: 'training',
                            title: `Szkolenie: ${training.topic}`,
                            description: `Przypomnienie o planowanym szkoleniu`,
                            datetime: reminderDate.toISOString()
                        });
                        added++;
                    }
                }
            }

            const tests = await storage.load('tests') || [];
            for (const test of tests) {
                if (test.nextTest) {
                    const reminderDate = new Date(test.nextTest);
                    reminderDate.setDate(reminderDate.getDate() - 7);
                    reminderDate.setHours(9, 0, 0, 0);

                    if (reminderDate > new Date()) {
                        await this.add({
                            type: 'test',
                            title: `Badanie ${test.type}: ${test.material}`,
                            description: `Zbliża się termin badania laboratoryjnego`,
                            datetime: reminderDate.toISOString()
                        });
                        added++;
                    }
                }
            }

            loading.success(`Dodano ${added} przypomnień`);

        } catch (error) {
            console.error('[Reminders] Generation error:', error);
            loading.error('Błąd podczas generowania przypomnień');
        }
    }
};

function showReminders() {
    Reminders.showPanel();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Reminders;
}
