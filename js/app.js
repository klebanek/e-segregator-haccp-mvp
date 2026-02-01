/**
 * e-Segregator HACCP MVP - Main Application Controller
 * @module app
 * @description Application initialization and global event handlers
 */

const App = {
    version: '1.0.0-mvp',
    isOnline: navigator.onLine,

    async init() {
        console.log('[App] Initializing e-Segregator HACCP MVP v' + this.version);

        try {
            await storage.init();
            await Navigation.init();
            await DashboardKPI.init();
            await Reminders.init();

            this.registerEventListeners();
            this.registerKeyboardShortcuts();
            this.checkOnlineStatus();

            if ('serviceWorker' in navigator) {
                this.registerServiceWorker();
            }

            console.log('[App] Initialization complete');
        } catch (error) {
            console.error('[App] Initialization error:', error);
            Notifications.error('Błąd podczas inicjalizacji aplikacji');
        }
    },

    registerEventListeners() {
        window.addEventListener('online', () => this.handleOnlineStatus(true));
        window.addEventListener('offline', () => this.handleOnlineStatus(false));

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                this.refresh();
            }
        });

        window.addEventListener('hashchange', () => {
            Navigation.handleHashChange();
        });
    },

    registerKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
                return;
            }

            if (e.key === 'Escape') {
                Modal.close();
            }

            if (e.altKey) {
                switch (e.key) {
                    case 'd':
                        e.preventDefault();
                        Navigation.showPage('dashboard');
                        break;
                    case 'r':
                        e.preventDefault();
                        Navigation.showPage('rejestry');
                        break;
                    case 's':
                        e.preventDefault();
                        Navigation.showPage('szkolenia');
                        break;
                    case 'b':
                        e.preventDefault();
                        Navigation.showPage('badania');
                        break;
                }
            }
        });
    },

    async registerServiceWorker() {
        try {
            const registration = await navigator.serviceWorker.register('./sw.js');
            console.log('[App] Service Worker registered:', registration.scope);

            registration.addEventListener('updatefound', () => {
                const newWorker = registration.installing;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        Notifications.info('Dostępna nowa wersja aplikacji. Odśwież stronę.');
                    }
                });
            });
        } catch (error) {
            console.warn('[App] Service Worker registration failed:', error);
        }
    },

    checkOnlineStatus() {
        this.isOnline = navigator.onLine;
        this.updateOnlineIndicator();
    },

    handleOnlineStatus(online) {
        this.isOnline = online;
        this.updateOnlineIndicator();

        if (online) {
            Notifications.success('Połączenie przywrócone');
        } else {
            Notifications.warning('Tryb offline - dane zapisywane lokalnie');
        }
    },

    updateOnlineIndicator() {
        const indicator = document.getElementById('online-status');
        if (indicator) {
            indicator.className = this.isOnline ? 'status-online' : 'status-offline';
            indicator.title = this.isOnline ? 'Online' : 'Offline';
        }
    },

    async refresh() {
        const currentPage = Navigation.currentPage;
        if (currentPage === 'dashboard') {
            await DashboardKPI.render();
        }
        await Reminders.checkReminders();
    }
};

function showPage(pageId) {
    Navigation.showPage(pageId);
}

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = App;
}
