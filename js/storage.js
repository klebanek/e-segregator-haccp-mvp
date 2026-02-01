/**
 * e-Segregator HACCP MVP - Storage Manager
 * Supports localStorage and IndexedDB with automatic sync
 */

class StorageManager {
    constructor() {
        this.dbName = 'haccp-mvp-db';
        this.dbVersion = 1;
        this.db = null;
        this.storageKey = 'haccp-mvp-data';
        this.initPromise = this.init();
    }

    async init() {
        try {
            await this.initIndexedDB();
            console.log('[Storage] IndexedDB initialized');
        } catch (error) {
            console.warn('[Storage] IndexedDB not available, using localStorage only', error);
        }
    }

    async ready() {
        await this.initPromise;
    }

    initIndexedDB() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) {
                reject(new Error('IndexedDB not supported'));
                return;
            }

            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const stores = ['temperatureLog', 'deliveries', 'tests', 'trainings', 'reminders'];

                stores.forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        const store = db.createObjectStore(storeName, { keyPath: 'id' });

                        if (storeName === 'temperatureLog') {
                            store.createIndex('date', 'date', { unique: false });
                            store.createIndex('device', 'device', { unique: false });
                        }
                        if (storeName === 'deliveries') {
                            store.createIndex('date', 'date', { unique: false });
                            store.createIndex('supplier', 'supplier', { unique: false });
                        }
                        if (storeName === 'reminders') {
                            store.createIndex('dueDate', 'dueDate', { unique: false });
                            store.createIndex('status', 'status', { unique: false });
                        }
                    }
                });
            };
        });
    }

    async save(storeName, data) {
        try {
            await this.ready();
            this.saveToLocalStorage(storeName, data);

            if (this.db) {
                await this.saveToIndexedDB(storeName, data);
            }

            console.log(`[Storage] Saved ${storeName}:`, Array.isArray(data) ? `${data.length} items` : 'object');
            return { success: true, message: 'Dane zapisane pomyślnie' };
        } catch (error) {
            console.error('[Storage] Save error:', error);
            return { success: false, message: 'Błąd podczas zapisywania', error };
        }
    }

    saveToLocalStorage(storeName, data) {
        const allData = this.getAllFromLocalStorage();
        allData[storeName] = data;
        allData.lastModified = new Date().toISOString();
        localStorage.setItem(this.storageKey, JSON.stringify(allData));
    }

    saveToIndexedDB(storeName, data) {
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readwrite');
                const store = transaction.objectStore(storeName);
                store.clear();

                const items = Array.isArray(data) ? data : [data];

                items.forEach((item, index) => {
                    const itemToSave = {
                        ...item,
                        id: item.id || index + 1,
                        timestamp: new Date().toISOString()
                    };
                    store.put(itemToSave);
                });

                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            } catch (error) {
                reject(error);
            }
        });
    }

    async load(storeName) {
        try {
            await this.ready();

            const localData = this.loadFromLocalStorage(storeName);

            if (localData !== null && localData !== undefined) {
                console.log(`[Storage] Loaded ${storeName} from localStorage`);
                return localData;
            }

            if (this.db) {
                const idbData = await this.loadFromIndexedDB(storeName);
                if (idbData && idbData.length > 0) {
                    console.log(`[Storage] Loaded ${storeName} from IndexedDB`);
                    this.saveToLocalStorage(storeName, idbData);
                    return idbData;
                }
            }

            console.log(`[Storage] No data found for ${storeName}`);
            return null;
        } catch (error) {
            console.error('[Storage] Load error:', error);
            return this.loadFromLocalStorage(storeName);
        }
    }

    loadFromLocalStorage(storeName) {
        const allData = this.getAllFromLocalStorage();
        return allData[storeName] !== undefined ? allData[storeName] : null;
    }

    loadFromIndexedDB(storeName) {
        return new Promise((resolve, reject) => {
            try {
                const transaction = this.db.transaction([storeName], 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();

                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            } catch (error) {
                reject(error);
            }
        });
    }

    getAllFromLocalStorage() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : {};
        } catch (error) {
            console.error('[Storage] Error parsing localStorage:', error);
            return {};
        }
    }

    async exportData() {
        try {
            const data = {
                version: '1.0.0',
                exportDate: new Date().toISOString(),
                localStorage: this.getAllFromLocalStorage(),
                indexedDB: {}
            };

            if (this.db) {
                const stores = ['temperatureLog', 'deliveries', 'tests', 'trainings', 'reminders'];

                for (const storeName of stores) {
                    data.indexedDB[storeName] = await this.loadFromIndexedDB(storeName);
                }
            }

            return data;
        } catch (error) {
            console.error('[Storage] Export error:', error);
            throw error;
        }
    }

    async importData(jsonData) {
        try {
            if (!jsonData || typeof jsonData !== 'object') {
                throw new Error('Invalid import data');
            }

            if (jsonData.localStorage) {
                localStorage.setItem(this.storageKey, JSON.stringify(jsonData.localStorage));
            }

            if (this.db && jsonData.indexedDB) {
                for (const [storeName, data] of Object.entries(jsonData.indexedDB)) {
                    if (Array.isArray(data) && data.length > 0) {
                        await this.saveToIndexedDB(storeName, data);
                    }
                }
            }

            return { success: true, message: 'Dane zaimportowane pomyślnie' };
        } catch (error) {
            console.error('[Storage] Import error:', error);
            return { success: false, message: 'Błąd podczas importowania', error };
        }
    }

    async clearAll() {
        try {
            localStorage.removeItem(this.storageKey);

            if (this.db) {
                const stores = ['temperatureLog', 'deliveries', 'tests', 'trainings', 'reminders'];

                for (const storeName of stores) {
                    await this.clearStore(storeName);
                }
            }

            return { success: true, message: 'Wszystkie dane zostały usunięte' };
        } catch (error) {
            console.error('[Storage] Clear error:', error);
            return { success: false, message: 'Błąd podczas usuwania danych', error };
        }
    }

    clearStore(storeName) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async getStats() {
        const stats = {
            localStorage: {
                used: 0,
                available: 5 * 1024 * 1024,
                items: 0
            },
            indexedDB: {
                stores: {},
                totalRecords: 0
            }
        };

        const data = localStorage.getItem(this.storageKey);
        if (data) {
            stats.localStorage.used = new Blob([data]).size;
            stats.localStorage.items = Object.keys(JSON.parse(data)).length;
        }

        if (this.db) {
            const stores = ['temperatureLog', 'deliveries', 'tests', 'trainings', 'reminders'];

            for (const storeName of stores) {
                const data = await this.loadFromIndexedDB(storeName);
                stats.indexedDB.stores[storeName] = Array.isArray(data) ? data.length : 0;
                stats.indexedDB.totalRecords += stats.indexedDB.stores[storeName];
            }
        }

        return stats;
    }

    async addItem(storeName, item) {
        try {
            await this.ready();

            const newItem = {
                ...item,
                id: item.id || Date.now(),
                timestamp: new Date().toISOString()
            };

            let data = await this.load(storeName);
            if (!Array.isArray(data)) {
                data = [];
            }
            data.push(newItem);
            await this.save(storeName, data);

            return newItem.id;
        } catch (error) {
            console.error('[Storage] Add item error:', error);
            throw error;
        }
    }

    async updateItem(storeName, id, updates) {
        try {
            await this.ready();

            let data = await this.load(storeName);
            if (!Array.isArray(data)) {
                throw new Error('Store does not contain an array');
            }

            const index = data.findIndex(item => item.id === id);
            if (index === -1) {
                throw new Error('Item not found');
            }

            data[index] = {
                ...data[index],
                ...updates,
                lastModified: new Date().toISOString()
            };

            await this.save(storeName, data);
            return data[index];
        } catch (error) {
            console.error('[Storage] Update item error:', error);
            throw error;
        }
    }

    async deleteItem(storeName, id) {
        try {
            await this.ready();

            let data = await this.load(storeName);
            if (!Array.isArray(data)) {
                throw new Error('Store does not contain an array');
            }

            const index = data.findIndex(item => item.id === id);
            if (index === -1) {
                throw new Error('Item not found');
            }

            data.splice(index, 1);
            await this.save(storeName, data);
        } catch (error) {
            console.error('[Storage] Delete item error:', error);
            throw error;
        }
    }

    async getItem(storeName, id) {
        try {
            const data = await this.load(storeName);
            if (!Array.isArray(data)) {
                return data && data.id === id ? data : null;
            }
            return data.find(item => item.id === id) || null;
        } catch (error) {
            console.error('[Storage] Get item error:', error);
            return null;
        }
    }
}

// Create global storage instance
const storage = new StorageManager();
