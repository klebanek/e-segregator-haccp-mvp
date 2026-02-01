/**
 * e-Segregator HACCP MVP - CRUD Manager Module
 * @module crud
 * @description CRUD operations for MVP data types
 */

const CrudManager = {
    sortState: {},
    filterState: {},
    pageState: {},
    cache: {},

    // ==================== DELIVERIES ====================

    deliveries: {
        storeName: 'deliveries',

        async load() {
            const data = await storage.load(this.storeName) || [];
            CrudManager.cache.deliveries = data;
            return data;
        },

        async display() {
            const data = await this.load();
            const tbody = document.getElementById('deliveries-tbody');
            if (!tbody) return;

            const filtered = CrudManager.applyFilters(data, 'deliveries');
            const sorted = CrudManager.applySort(filtered, 'deliveries');
            const { items, html: paginationHtml } = CrudManager.paginate(sorted, 'deliveries');

            tbody.innerHTML = items.length === 0
                ? '<tr><td colspan="8" class="empty-state">Brak dostaw do wyświetlenia</td></tr>'
                : items.map(d => `
                    <tr>
                        <td>${Utils.escapeHtml(d.date || '')}</td>
                        <td>${Utils.escapeHtml(d.supplier || '')}</td>
                        <td>${Utils.escapeHtml(d.product || '')}</td>
                        <td>${Utils.escapeHtml(d.quantity || '')}</td>
                        <td>${Utils.escapeHtml(d.temperature || '-')}</td>
                        <td>${Utils.escapeHtml(d.expiryDate || '-')}</td>
                        <td><span class="status ${CrudManager.getQualityClass(d.quality)}">${Utils.escapeHtml(d.quality || 'Przyjęto')}</span></td>
                        <td>
                            <button class="btn btn-small" onclick="CrudManager.deliveries.view(${d.id})">
                                <i class="fas fa-eye"></i> Szczegóły
                            </button>
                        </td>
                    </tr>
                `).join('');

            const paginationContainer = document.getElementById('deliveries-pagination');
            if (paginationContainer) paginationContainer.innerHTML = paginationHtml;

            CrudManager.setupTableFeatures('deliveries');
        },

        async add() {
            const formHtml = this.getFormHtml();
            const result = await Modal.form('Nowa dostawa surowca', formHtml, {
                validation: (data) => {
                    const errors = {};
                    if (!Validators.required(data.date)) errors.date = ['Data dostawy jest wymagana'];
                    if (!Validators.required(data.supplier)) errors.supplier = ['Dostawca jest wymagany'];
                    if (!Validators.required(data.product)) errors.product = ['Produkt jest wymagany'];
                    if (!Validators.required(data.quantity)) errors.quantity = ['Ilość jest wymagana'];
                    return Object.keys(errors).length > 0 ? errors : true;
                }
            });

            if (result) {
                const data = await this.load();
                const newItem = { id: Date.now(), ...result, timestamp: new Date().toISOString() };
                data.push(newItem);
                await storage.save(this.storeName, data);
                Notifications.success('Dostawa została dodana');
                this.display();
            }
        },

        async view(id) {
            const data = await this.load();
            const d = data.find(item => item.id === id);
            if (!d) {
                Notifications.error('Nie znaleziono dostawy');
                return;
            }

            Modal.open({
                title: `Dostawa - ${Utils.escapeHtml(d.supplier || '')}`,
                content: `
                    <div class="detail-grid">
                        <div class="detail-item"><label>Data</label><span>${Utils.escapeHtml(d.date || '-')}</span></div>
                        <div class="detail-item"><label>Dostawca</label><span>${Utils.escapeHtml(d.supplier || '-')}</span></div>
                        <div class="detail-item"><label>Produkt</label><span>${Utils.escapeHtml(d.product || '-')}</span></div>
                        <div class="detail-item"><label>Ilość</label><span>${Utils.escapeHtml(d.quantity || '-')}</span></div>
                        <div class="detail-item"><label>Temperatura</label><span>${Utils.escapeHtml(d.temperature || '-')}</span></div>
                        <div class="detail-item"><label>Termin ważności</label><span>${Utils.escapeHtml(d.expiryDate || '-')}</span></div>
                        <div class="detail-item"><label>Ocena</label><span class="status ${CrudManager.getQualityClass(d.quality)}">${Utils.escapeHtml(d.quality || 'Przyjęto')}</span></div>
                    </div>
                    ${d.notes ? `<div class="detail-notes"><label>Uwagi</label><p>${Utils.escapeHtml(d.notes)}</p></div>` : ''}
                `,
                footer: `
                    <button class="btn btn-danger" onclick="CrudManager.deliveries.delete(${d.id})"><i class="fas fa-trash"></i> Usuń</button>
                    <button class="btn" onclick="CrudManager.deliveries.edit(${d.id})"><i class="fas fa-edit"></i> Edytuj</button>
                    <button class="btn btn-secondary" onclick="Modal.close()">Zamknij</button>
                `
            });
        },

        async edit(id) {
            const data = await this.load();
            const item = data.find(d => d.id === id);
            if (!item) {
                Notifications.error('Nie znaleziono dostawy');
                return;
            }

            const formHtml = this.getFormHtml(item);
            const result = await Modal.form(`Edytuj dostawę - ${Utils.escapeHtml(item.supplier || '')}`, formHtml);

            if (result) {
                const idx = data.findIndex(d => d.id === id);
                if (idx !== -1) {
                    data[idx] = { ...data[idx], ...result, lastModified: new Date().toISOString() };
                    await storage.save(this.storeName, data);
                    Notifications.success('Dostawa została zaktualizowana');
                    this.display();
                }
            }
        },

        async delete(id) {
            if (await Modal.confirm('Czy na pewno chcesz usunąć tę dostawę?')) {
                let data = await this.load();
                data = data.filter(d => d.id !== id);
                await storage.save(this.storeName, data);
                Modal.close();
                Notifications.success('Dostawa została usunięta');
                this.display();
            }
        },

        getFormHtml(item = {}) {
            return `
                <div class="form-row">
                    <div class="form-group">
                        <label for="delivery-date">Data dostawy <span class="required">*</span></label>
                        <input type="date" id="delivery-date" name="date" class="form-control" value="${item.date || Utils.getCurrentDate()}" required>
                    </div>
                    <div class="form-group">
                        <label for="delivery-supplier">Dostawca <span class="required">*</span></label>
                        <input type="text" id="delivery-supplier" name="supplier" class="form-control" value="${Utils.escapeHtml(item.supplier || '')}" placeholder="Nazwa dostawcy" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="delivery-product">Produkt <span class="required">*</span></label>
                        <input type="text" id="delivery-product" name="product" class="form-control" value="${Utils.escapeHtml(item.product || '')}" placeholder="Nazwa produktu" required>
                    </div>
                    <div class="form-group">
                        <label for="delivery-quantity">Ilość <span class="required">*</span></label>
                        <input type="text" id="delivery-quantity" name="quantity" class="form-control" value="${Utils.escapeHtml(item.quantity || '')}" placeholder="np. 10 kg, 5 szt." required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="delivery-temperature">Temperatura przy odbiorze</label>
                        <input type="text" id="delivery-temperature" name="temperature" class="form-control" value="${Utils.escapeHtml(item.temperature || '')}" placeholder="np. 4°C">
                    </div>
                    <div class="form-group">
                        <label for="delivery-expiry">Termin ważności</label>
                        <input type="date" id="delivery-expiry" name="expiryDate" class="form-control" value="${item.expiryDate || ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label for="delivery-quality">Ocena jakości</label>
                    <select id="delivery-quality" name="quality" class="form-control">
                        ${CONFIG.STATUS.DELIVERY_QUALITY.map(q => `<option value="${q}" ${item.quality === q ? 'selected' : ''}>${q}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="delivery-notes">Uwagi</label>
                    <textarea id="delivery-notes" name="notes" class="form-control" rows="2" placeholder="Dodatkowe uwagi...">${Utils.escapeHtml(item.notes || '')}</textarea>
                </div>
            `;
        }
    },

    // ==================== TEMPERATURE ====================

    temperature: {
        storeName: 'temperatureLog',

        async load() {
            const data = await storage.load(this.storeName) || [];
            CrudManager.cache.temperatureLog = data;
            return data;
        },

        async display() {
            const data = await this.load();
            const tbody = document.getElementById('temperature-log');
            if (!tbody) return;

            const filtered = CrudManager.applyFilters(data, 'temperature');
            const sorted = CrudManager.applySort(filtered, 'temperature');
            const { items, html: paginationHtml } = CrudManager.paginate(sorted, 'temperature');

            tbody.innerHTML = items.length === 0
                ? '<tr><td colspan="9" class="empty-state">Brak zapisów temperatury</td></tr>'
                : items.map(r => `
                    <tr>
                        <td>${Utils.escapeHtml(r.date || '')}</td>
                        <td>${Utils.escapeHtml(r.time || '')}</td>
                        <td>${Utils.escapeHtml(r.device || '')}</td>
                        <td>${Utils.escapeHtml(r.temperature || '')}</td>
                        <td>${Utils.escapeHtml(r.norm || '')}</td>
                        <td><span class="status ${r.status === 'OK' ? 'status-completed' : 'status-warning'}">${Utils.escapeHtml(r.status || 'OK')}</span></td>
                        <td>${Utils.escapeHtml(r.notes || '-')}</td>
                        <td>${Utils.escapeHtml(r.signature || '')}</td>
                        <td>
                            <button class="btn btn-small btn-danger" onclick="CrudManager.temperature.delete(${r.id})" aria-label="Usuń pomiar">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');

            const paginationContainer = document.getElementById('temperature-pagination');
            if (paginationContainer) paginationContainer.innerHTML = paginationHtml;

            CrudManager.setupTableFeatures('temperature');
        },

        async add() {
            const formHtml = `
                <div class="form-row">
                    <div class="form-group">
                        <label for="temp-date">Data <span class="required">*</span></label>
                        <input type="date" id="temp-date" name="date" class="form-control" value="${Utils.getCurrentDate()}" required>
                    </div>
                    <div class="form-group">
                        <label for="temp-time">Godzina <span class="required">*</span></label>
                        <input type="time" id="temp-time" name="time" class="form-control" value="${Utils.getCurrentTime()}" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="temp-device">Urządzenie <span class="required">*</span></label>
                        <input type="text" id="temp-device" name="device" class="form-control" placeholder="np. Lodówka 1" required>
                    </div>
                    <div class="form-group">
                        <label for="temp-temperature">Temperatura (°C) <span class="required">*</span></label>
                        <input type="number" id="temp-temperature" name="temperature" class="form-control" step="0.1" placeholder="np. 4.5" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="temp-norm">Norma</label>
                        <input type="text" id="temp-norm" name="norm" class="form-control" placeholder="np. 0-4°C">
                    </div>
                    <div class="form-group">
                        <label for="temp-status">Status</label>
                        <select id="temp-status" name="status" class="form-control">
                            <option value="OK">OK</option>
                            <option value="Przekroczenie">Przekroczenie</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label for="temp-notes">Uwagi</label>
                    <input type="text" id="temp-notes" name="notes" class="form-control" placeholder="Opcjonalne uwagi">
                </div>
                <div class="form-group">
                    <label for="temp-signature">Inicjały</label>
                    <input type="text" id="temp-signature" name="signature" class="form-control" placeholder="np. JK" maxlength="5">
                </div>
            `;

            const result = await Modal.form('Nowy pomiar temperatury', formHtml, {
                validation: (data) => {
                    const errors = {};
                    if (!Validators.required(data.device)) errors.device = ['Urządzenie jest wymagane'];
                    if (!Validators.required(data.temperature)) errors.temperature = ['Temperatura jest wymagana'];
                    if (!Validators.temperature(data.temperature)) errors.temperature = ['Nieprawidłowa wartość temperatury'];
                    return Object.keys(errors).length > 0 ? errors : true;
                }
            });

            if (result) {
                const data = await this.load();
                const newItem = { id: Date.now(), ...result, timestamp: new Date().toISOString() };
                data.push(newItem);
                await storage.save(this.storeName, data);
                Notifications.success('Pomiar został dodany');
                this.display();
            }
        },

        async delete(id) {
            if (await Modal.confirm('Czy na pewno chcesz usunąć ten pomiar?')) {
                let data = await this.load();
                data = data.filter(r => r.id !== id);
                await storage.save(this.storeName, data);
                Notifications.success('Pomiar został usunięty');
                this.display();
            }
        }
    },

    // ==================== TRAININGS ====================

    trainings: {
        storeName: 'trainings',

        async load() {
            const data = await storage.load(this.storeName) || [];
            CrudManager.cache.trainings = data;
            return data;
        },

        async display() {
            const data = await this.load();
            const tbody = document.getElementById('trainings-tbody');
            if (!tbody) return;

            const filtered = CrudManager.applyFilters(data, 'trainings');
            const sorted = CrudManager.applySort(filtered, 'trainings');
            const { items, html: paginationHtml } = CrudManager.paginate(sorted, 'trainings');

            tbody.innerHTML = items.length === 0
                ? '<tr><td colspan="6" class="empty-state">Brak szkoleń</td></tr>'
                : items.map(t => `
                    <tr>
                        <td>${Utils.escapeHtml(t.topic)}</td>
                        <td>${Utils.escapeHtml(t.date)}</td>
                        <td>${Utils.escapeHtml(t.trainer || '-')}</td>
                        <td>${Utils.escapeHtml(t.participants || '0')}</td>
                        <td><span class="status ${CrudManager.getTrainingStatusClass(t.status)}">${Utils.escapeHtml(t.status)}</span></td>
                        <td>
                            <button class="btn btn-small" onclick="CrudManager.trainings.view(${t.id})">
                                <i class="fas fa-eye"></i> Szczegóły
                            </button>
                        </td>
                    </tr>
                `).join('');

            const paginationContainer = document.getElementById('trainings-pagination');
            if (paginationContainer) paginationContainer.innerHTML = paginationHtml;

            CrudManager.setupTableFeatures('trainings');
        },

        async add() {
            const formHtml = this.getFormHtml();
            const result = await Modal.form('Nowe szkolenie', formHtml, {
                validation: (data) => {
                    const errors = {};
                    if (!Validators.required(data.topic)) errors.topic = ['Temat jest wymagany'];
                    if (!Validators.required(data.date)) errors.date = ['Data jest wymagana'];
                    return Object.keys(errors).length > 0 ? errors : true;
                }
            });

            if (result) {
                const data = await this.load();
                const newItem = { id: Date.now(), ...result, timestamp: new Date().toISOString() };
                data.push(newItem);
                await storage.save(this.storeName, data);
                Notifications.success('Szkolenie zostało dodane');
                this.display();
            }
        },

        async view(id) {
            const data = await this.load();
            const t = data.find(item => item.id === id);
            if (!t) {
                Notifications.error('Nie znaleziono szkolenia');
                return;
            }

            Modal.open({
                title: 'Szczegóły szkolenia',
                content: `
                    <div class="detail-grid">
                        <div class="detail-item"><label>Temat</label><span>${Utils.escapeHtml(t.topic)}</span></div>
                        <div class="detail-item"><label>Data</label><span>${Utils.escapeHtml(t.date)}</span></div>
                        <div class="detail-item"><label>Prowadzący</label><span>${Utils.escapeHtml(t.trainer || '-')}</span></div>
                        <div class="detail-item"><label>Uczestnicy</label><span>${Utils.escapeHtml(t.participants || '0')}</span></div>
                        <div class="detail-item"><label>Status</label><span class="status ${CrudManager.getTrainingStatusClass(t.status)}">${Utils.escapeHtml(t.status)}</span></div>
                    </div>
                    ${t.notes ? `<div class="detail-notes"><label>Uwagi</label><p>${Utils.escapeHtml(t.notes)}</p></div>` : ''}
                `,
                footer: `
                    <button class="btn btn-danger" onclick="CrudManager.trainings.delete(${t.id})"><i class="fas fa-trash"></i> Usuń</button>
                    <button class="btn" onclick="CrudManager.trainings.edit(${t.id})"><i class="fas fa-edit"></i> Edytuj</button>
                    <button class="btn btn-secondary" onclick="Modal.close()">Zamknij</button>
                `
            });
        },

        async edit(id) {
            const data = await this.load();
            const item = data.find(t => t.id === id);
            if (!item) {
                Notifications.error('Nie znaleziono szkolenia');
                return;
            }

            const formHtml = this.getFormHtml(item);
            const result = await Modal.form('Edytuj szkolenie', formHtml);

            if (result) {
                const idx = data.findIndex(t => t.id === id);
                if (idx !== -1) {
                    data[idx] = { ...data[idx], ...result, lastModified: new Date().toISOString() };
                    await storage.save(this.storeName, data);
                    Modal.close();
                    Notifications.success('Szkolenie zostało zaktualizowane');
                    this.display();
                }
            }
        },

        async delete(id) {
            if (await Modal.confirm('Czy na pewno chcesz usunąć to szkolenie?')) {
                let data = await this.load();
                data = data.filter(t => t.id !== id);
                await storage.save(this.storeName, data);
                Modal.close();
                Notifications.success('Szkolenie zostało usunięte');
                this.display();
            }
        },

        getFormHtml(item = {}) {
            return `
                <div class="form-group">
                    <label for="training-topic">Temat szkolenia <span class="required">*</span></label>
                    <input type="text" id="training-topic" name="topic" class="form-control" value="${Utils.escapeHtml(item.topic || '')}" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="training-date">Data <span class="required">*</span></label>
                        <input type="date" id="training-date" name="date" class="form-control" value="${item.date || ''}" required>
                    </div>
                    <div class="form-group">
                        <label for="training-trainer">Prowadzący</label>
                        <input type="text" id="training-trainer" name="trainer" class="form-control" value="${Utils.escapeHtml(item.trainer || '')}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="training-participants">Liczba uczestników</label>
                        <input type="number" id="training-participants" name="participants" class="form-control" min="0" value="${item.participants || '0'}">
                    </div>
                    <div class="form-group">
                        <label for="training-status">Status</label>
                        <select id="training-status" name="status" class="form-control">
                            ${CONFIG.STATUS.TRAINING.map(s => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label for="training-notes">Uwagi</label>
                    <textarea id="training-notes" name="notes" class="form-control" rows="2">${Utils.escapeHtml(item.notes || '')}</textarea>
                </div>
            `;
        }
    },

    // ==================== TESTS ====================

    tests: {
        storeName: 'tests',

        async load() {
            const data = await storage.load(this.storeName) || [];
            CrudManager.cache.tests = data;
            return data;
        },

        async display() {
            const data = await this.load();
            const tbody = document.getElementById('tests-tbody');
            if (!tbody) return;

            const filtered = CrudManager.applyFilters(data, 'tests');
            const sorted = CrudManager.applySort(filtered, 'tests');
            const { items, html: paginationHtml } = CrudManager.paginate(sorted, 'tests');

            tbody.innerHTML = items.length === 0
                ? '<tr><td colspan="8" class="empty-state">Brak badań</td></tr>'
                : items.map(t => `
                    <tr>
                        <td>${Utils.escapeHtml(t.type)}</td>
                        <td>${Utils.escapeHtml(t.material)}</td>
                        <td>${Utils.escapeHtml(t.frequency)}</td>
                        <td>${Utils.escapeHtml(t.lab || '-')}</td>
                        <td>${Utils.escapeHtml(t.lastTest || '-')}</td>
                        <td>${Utils.escapeHtml(t.nextTest || '-')}</td>
                        <td><span class="status ${CrudManager.getTestStatusClass(t.status)}">${Utils.escapeHtml(t.status)}</span></td>
                        <td>
                            <button class="btn btn-small" onclick="CrudManager.tests.view(${t.id})">
                                <i class="fas fa-eye"></i> Szczegóły
                            </button>
                        </td>
                    </tr>
                `).join('');

            const paginationContainer = document.getElementById('tests-pagination');
            if (paginationContainer) paginationContainer.innerHTML = paginationHtml;

            CrudManager.setupTableFeatures('tests');
        },

        async add() {
            const formHtml = this.getFormHtml();
            const result = await Modal.form('Nowe badanie', formHtml, {
                validation: (data) => {
                    const errors = {};
                    if (!Validators.required(data.material)) errors.material = ['Materiał jest wymagany'];
                    return Object.keys(errors).length > 0 ? errors : true;
                }
            });

            if (result) {
                const data = await this.load();
                const newItem = { id: Date.now(), ...result, timestamp: new Date().toISOString() };
                data.push(newItem);
                await storage.save(this.storeName, data);
                Notifications.success('Badanie zostało dodane');
                this.display();
            }
        },

        async view(id) {
            const data = await this.load();
            const t = data.find(item => item.id === id);
            if (!t) {
                Notifications.error('Nie znaleziono badania');
                return;
            }

            Modal.open({
                title: 'Szczegóły badania',
                content: `
                    <div class="detail-grid">
                        <div class="detail-item"><label>Typ</label><span>${Utils.escapeHtml(t.type)}</span></div>
                        <div class="detail-item"><label>Materiał</label><span>${Utils.escapeHtml(t.material)}</span></div>
                        <div class="detail-item"><label>Częstotliwość</label><span>${Utils.escapeHtml(t.frequency)}</span></div>
                        <div class="detail-item"><label>Laboratorium</label><span>${Utils.escapeHtml(t.lab || '-')}</span></div>
                        <div class="detail-item"><label>Ostatnie</label><span>${Utils.escapeHtml(t.lastTest || '-')}</span></div>
                        <div class="detail-item"><label>Następne</label><span>${Utils.escapeHtml(t.nextTest || '-')}</span></div>
                        <div class="detail-item"><label>Status</label><span class="status ${CrudManager.getTestStatusClass(t.status)}">${Utils.escapeHtml(t.status)}</span></div>
                    </div>
                `,
                footer: `
                    <button class="btn btn-danger" onclick="CrudManager.tests.delete(${t.id})"><i class="fas fa-trash"></i> Usuń</button>
                    <button class="btn" onclick="CrudManager.tests.edit(${t.id})"><i class="fas fa-edit"></i> Edytuj</button>
                    <button class="btn btn-secondary" onclick="Modal.close()">Zamknij</button>
                `
            });
        },

        async edit(id) {
            const data = await this.load();
            const item = data.find(t => t.id === id);
            if (!item) {
                Notifications.error('Nie znaleziono badania');
                return;
            }

            const formHtml = this.getFormHtml(item);
            const result = await Modal.form('Edytuj badanie', formHtml);

            if (result) {
                const idx = data.findIndex(t => t.id === id);
                if (idx !== -1) {
                    data[idx] = { ...data[idx], ...result, lastModified: new Date().toISOString() };
                    await storage.save(this.storeName, data);
                    Modal.close();
                    Notifications.success('Badanie zostało zaktualizowane');
                    this.display();
                }
            }
        },

        async delete(id) {
            if (await Modal.confirm('Czy na pewno chcesz usunąć to badanie?')) {
                let data = await this.load();
                data = data.filter(t => t.id !== id);
                await storage.save(this.storeName, data);
                Modal.close();
                Notifications.success('Badanie zostało usunięte');
                this.display();
            }
        },

        getFormHtml(item = {}) {
            return `
                <div class="form-row">
                    <div class="form-group">
                        <label for="test-type">Typ badania <span class="required">*</span></label>
                        <select id="test-type" name="type" class="form-control">
                            ${CONFIG.TEST_TYPES.map(t => `<option value="${t}" ${item.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="test-material">Materiał <span class="required">*</span></label>
                        <input type="text" id="test-material" name="material" class="form-control" value="${Utils.escapeHtml(item.material || '')}" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="test-frequency">Częstotliwość</label>
                        <select id="test-frequency" name="frequency" class="form-control">
                            ${CONFIG.TEST_FREQUENCIES.map(f => `<option value="${f}" ${item.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="test-lab">Laboratorium</label>
                        <input type="text" id="test-lab" name="lab" class="form-control" value="${Utils.escapeHtml(item.lab || '')}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="test-last">Ostatnie badanie</label>
                        <input type="date" id="test-last" name="lastTest" class="form-control" value="${item.lastTest || ''}">
                    </div>
                    <div class="form-group">
                        <label for="test-next">Następne badanie</label>
                        <input type="date" id="test-next" name="nextTest" class="form-control" value="${item.nextTest || ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label for="test-status">Status</label>
                    <select id="test-status" name="status" class="form-control">
                        ${CONFIG.STATUS.TEST.map(s => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                </div>
            `;
        }
    },

    // ==================== HELPER METHODS ====================

    getQualityClass(quality) {
        const map = {
            'Przyjęto': 'status-completed',
            'Przyjęto warunkowo': 'status-pending',
            'Odrzucono': 'status-overdue'
        };
        return map[quality] || 'status-completed';
    },

    getTrainingStatusClass(status) {
        const map = {
            'Zrealizowane': 'status-completed',
            'Planowane': 'status-pending',
            'Anulowane': 'status-overdue'
        };
        return map[status] || 'status-pending';
    },

    getTestStatusClass(status) {
        const map = {
            'Aktualne': 'status-completed',
            'Do wykonania': 'status-pending',
            'Przeterminowane': 'status-overdue'
        };
        return map[status] || 'status-pending';
    },

    applyFilters(data, tableName) {
        const filters = this.filterState[tableName] || {};
        let filtered = [...data];

        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            filtered = filtered.filter(item =>
                Object.values(item).some(val =>
                    String(val).toLowerCase().includes(searchLower)
                )
            );
        }

        Object.entries(filters).forEach(([key, value]) => {
            if (key !== 'search' && value) {
                filtered = filtered.filter(item => item[key] === value);
            }
        });

        return filtered;
    },

    applySort(data, tableName) {
        const sort = this.sortState[tableName];
        if (!sort) return data;

        return [...data].sort((a, b) => {
            let aVal = a[sort.column] || '';
            let bVal = b[sort.column] || '';

            if (typeof aVal === 'string') aVal = aVal.toLowerCase();
            if (typeof bVal === 'string') bVal = bVal.toLowerCase();

            if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
            return 0;
        });
    },

    paginate(data, tableName) {
        const page = this.pageState[tableName] || 1;
        const perPage = CONFIG.UI.ITEMS_PER_PAGE;
        const totalPages = Math.ceil(data.length / perPage);
        const start = (page - 1) * perPage;
        const items = data.slice(start, start + perPage);

        const html = totalPages > 1 ? this.renderPagination(page, totalPages, tableName) : '';

        return { items, html, totalPages, currentPage: page };
    },

    renderPagination(currentPage, totalPages, tableName) {
        const pages = [];
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
                pages.push(i);
            } else if (pages[pages.length - 1] !== '...') {
                pages.push('...');
            }
        }

        return `
            <nav class="pagination" aria-label="Nawigacja stron">
                <button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="CrudManager.goToPage('${tableName}', ${currentPage - 1})" aria-label="Poprzednia strona">
                    <i class="fas fa-chevron-left"></i>
                </button>
                ${pages.map(p => p === '...'
                    ? '<span class="pagination-ellipsis">...</span>'
                    : `<button class="pagination-btn ${p === currentPage ? 'active' : ''}" onclick="CrudManager.goToPage('${tableName}', ${p})" aria-label="Strona ${p}" ${p === currentPage ? 'aria-current="page"' : ''}>${p}</button>`
                ).join('')}
                <button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="CrudManager.goToPage('${tableName}', ${currentPage + 1})" aria-label="Następna strona">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </nav>
        `;
    },

    goToPage(tableName, page) {
        this.pageState[tableName] = page;
        this.refreshTable(tableName);
    },

    refreshTable(tableName) {
        const tableMap = {
            'deliveries': this.deliveries,
            'temperature': this.temperature,
            'trainings': this.trainings,
            'tests': this.tests
        };

        if (tableMap[tableName]) {
            tableMap[tableName].display();
        }
    },

    setupTableFeatures(tableName) {
        const table = document.querySelector(`#${tableName.replace(/([A-Z])/g, '-$1').toLowerCase()}-table, #${tableName}-table`);
        if (table) {
            table.querySelectorAll('th[data-sort]').forEach(th => {
                th.style.cursor = 'pointer';
                th.onclick = () => {
                    const column = th.dataset.sort;
                    const currentSort = this.sortState[tableName];
                    const direction = currentSort?.column === column && currentSort?.direction === 'asc' ? 'desc' : 'asc';
                    this.sortState[tableName] = { column, direction };
                    this.refreshTable(tableName);
                };
            });
        }

        const searchInput = document.querySelector(`#${tableName}-search, #${tableName.replace(/([A-Z])/g, '-$1').toLowerCase()}-search`);
        if (searchInput) {
            searchInput.oninput = Utils.debounce((e) => {
                this.filterState[tableName] = this.filterState[tableName] || {};
                this.filterState[tableName].search = e.target.value;
                this.pageState[tableName] = 1;
                this.refreshTable(tableName);
            }, CONFIG.UI.DEBOUNCE_DELAY);
        }

        document.querySelectorAll(`[id^="${tableName}-filter"], [id^="${tableName.replace(/([A-Z])/g, '-$1').toLowerCase()}-filter"]`).forEach(select => {
            select.onchange = (e) => {
                const filterKey = select.id.split('-').pop();
                this.filterState[tableName] = this.filterState[tableName] || {};
                this.filterState[tableName][filterKey] = e.target.value;
                this.pageState[tableName] = 1;
                this.refreshTable(tableName);
            };
        });
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CrudManager;
}
