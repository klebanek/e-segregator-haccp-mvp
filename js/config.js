/**
 * e-Segregator HACCP MVP - Configuration Module
 * @module config
 * @description Centralized configuration and constants
 */

const CONFIG = {
    // Application info
    APP: {
        NAME: 'e-Segregator HACCP MVP',
        SHORT_NAME: 'HACCP MVP',
        VERSION: '1.0.0',
        AUTHOR: 'INOVIT',
        CONTACT: {
            PHONE: '+48 575-757-638',
            EMAIL: 'kontakt@inovit.com.pl',
            WEBSITE: 'www.inovit.com.pl'
        }
    },

    // Storage configuration
    STORAGE: {
        DB_NAME: 'haccp-mvp-db',
        DB_VERSION: 1,
        LOCAL_STORAGE_KEY: 'haccp-mvp-data',
        STORES: [
            'temperatureLog',
            'deliveries',
            'tests',
            'trainings',
            'reminders'
        ]
    },

    // UI Configuration
    UI: {
        NOTIFICATION_DURATION: 3000,
        DEBOUNCE_DELAY: 300,
        ANIMATION_DURATION: 300,
        ITEMS_PER_PAGE: 10,
        MAX_FILE_SIZE: 10 * 1024 * 1024 // 10MB
    },

    // Validation rules
    VALIDATION: {
        MIN_NAME_LENGTH: 2,
        MAX_NAME_LENGTH: 100,
        MAX_DESCRIPTION_LENGTH: 1000,
        TEMPERATURE_RANGE: { MIN: -50, MAX: 150 },
        DATE_FORMAT: 'YYYY-MM-DD'
    },

    // Status options
    STATUS: {
        TRAINING: ['Planowane', 'Zrealizowane', 'Anulowane'],
        TEST: ['Aktualne', 'Do wykonania', 'Przeterminowane'],
        DELIVERY_QUALITY: ['Przyjęto', 'Przyjęto warunkowo', 'Odrzucono']
    },

    // Test types
    TEST_TYPES: ['Mikrobiologiczne', 'Fizykochemiczne', 'Wody', 'Powierzchni'],

    // Test frequencies
    TEST_FREQUENCIES: ['Codziennie', 'Tygodniowo', 'Miesięcznie', 'Kwartalnie', 'Rocznie'],

    // Valid pages for navigation (MVP only)
    VALID_PAGES: [
        'welcome',
        'dashboard',
        'rejestry',
        'szkolenia',
        'badania'
    ],

    // CSS Classes
    CSS: {
        PAGE_HIDDEN: 'page-hidden',
        FADE_IN_UP: 'fade-in-up',
        MODAL_ACTIVE: 'active',
        STATUS_COMPLETED: 'status-completed',
        STATUS_PENDING: 'status-pending',
        STATUS_OVERDUE: 'status-overdue',
        STATUS_WARNING: 'status-warning'
    },

    // Keyboard shortcuts
    KEYBOARD: {
        ESCAPE: 'Escape',
        ENTER: 'Enter',
        TAB: 'Tab'
    }
};

// Freeze config to prevent modifications
Object.freeze(CONFIG);
Object.freeze(CONFIG.APP);
Object.freeze(CONFIG.STORAGE);
Object.freeze(CONFIG.UI);
Object.freeze(CONFIG.VALIDATION);
Object.freeze(CONFIG.STATUS);
Object.freeze(CONFIG.CSS);
Object.freeze(CONFIG.KEYBOARD);

// Export for ES6 modules (future use)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
