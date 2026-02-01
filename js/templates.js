/**
 * e-Segregator HACCP MVP - Page Templates Module
 * @module templates
 * @description HTML templates for dynamic pages
 */

const PageTemplates = {
    getPage(pageId) {
        const pages = {
            'rejestry': this.registers,
            'szkolenia': this.trainings,
            'badania': this.tests
        };

        const template = pages[pageId];
        return template ? template() : null;
    },

    pageHeader(title, icon = '') {
        return `
            <div class="page-header">
                <h2 class="page-title">
                    ${icon ? `<i class="${Utils.escapeHtml(icon)}" aria-hidden="true"></i> ` : ''}
                    ${Utils.escapeHtml(title)}
                </h2>
                <button class="back-btn" onclick="Navigation.showPage('dashboard')" aria-label="Powrót do panelu">
                    <i class="fas fa-arrow-left" aria-hidden="true"></i> Panel
                </button>
            </div>
            ${Navigation.renderBreadcrumb()}
        `;
    },

    registers() {
        return `
            <div id="rejestry" class="content-page fade-in-up">
                ${PageTemplates.pageHeader('Rejestry i zapisy', 'fas fa-clipboard-list')}

                <div class="form-section">
                    <div class="section-header">
                        <h4><i class="fas fa-thermometer-half" aria-hidden="true"></i> Rejestr kontroli temperatury</h4>
                        <div class="table-controls">
                            <input type="date" id="temp-filter-date" class="form-control" aria-label="Filtruj po dacie">
                            <input type="search" id="temp-search" class="form-control search-input" placeholder="Szukaj urządzenia..." aria-label="Szukaj urządzenia">
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="data-table sortable" id="temperature-table" role="grid">
                            <thead>
                                <tr>
                                    <th scope="col" data-sort="date">Data</th>
                                    <th scope="col" data-sort="time">Godzina</th>
                                    <th scope="col" data-sort="device">Urządzenie</th>
                                    <th scope="col" data-sort="temperature">Temperatura (°C)</th>
                                    <th scope="col">Norma</th>
                                    <th scope="col" data-sort="status">Status</th>
                                    <th scope="col">Uwagi</th>
                                    <th scope="col">Podpis</th>
                                    <th scope="col">Akcje</th>
                                </tr>
                            </thead>
                            <tbody id="temperature-log"></tbody>
                        </table>
                    </div>

                    <div class="pagination-container" id="temperature-pagination"></div>

                    <button class="btn btn-success" onclick="CrudManager.temperature.add()">
                        <i class="fas fa-plus" aria-hidden="true"></i> Dodaj pomiar
                    </button>
                </div>

                <div class="form-section">
                    <div class="section-header">
                        <h4><i class="fas fa-truck" aria-hidden="true"></i> Rejestr dostaw surowca</h4>
                        <div class="table-controls">
                            <input type="date" id="delivery-filter-date" class="form-control" aria-label="Filtruj po dacie">
                            <input type="search" id="delivery-search" class="form-control search-input" placeholder="Szukaj dostawcy/produktu..." aria-label="Szukaj dostawy">
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="data-table sortable" id="deliveries-table" role="grid">
                            <thead>
                                <tr>
                                    <th scope="col" data-sort="date">Data dostawy</th>
                                    <th scope="col" data-sort="supplier">Dostawca</th>
                                    <th scope="col" data-sort="product">Produkt</th>
                                    <th scope="col">Ilość</th>
                                    <th scope="col">Temperatura</th>
                                    <th scope="col" data-sort="expiryDate">Termin ważności</th>
                                    <th scope="col" data-sort="quality">Ocena jakości</th>
                                    <th scope="col">Akcje</th>
                                </tr>
                            </thead>
                            <tbody id="deliveries-tbody"></tbody>
                        </table>
                    </div>

                    <div class="pagination-container" id="deliveries-pagination"></div>

                    <button class="btn" onclick="CrudManager.deliveries.add()">
                        <i class="fas fa-plus" aria-hidden="true"></i> Dodaj dostawę
                    </button>
                </div>
            </div>
        `;
    },

    trainings() {
        return `
            <div id="szkolenia" class="content-page fade-in-up">
                ${PageTemplates.pageHeader('Szkolenia pracowników', 'fas fa-graduation-cap')}

                <div class="form-section">
                    <div class="section-header">
                        <h4><i class="fas fa-calendar-alt" aria-hidden="true"></i> Plan szkoleń</h4>
                        <div class="table-controls">
                            <input type="search" id="trainings-search" class="form-control search-input" placeholder="Szukaj szkolenia..." aria-label="Szukaj szkolenia">
                            <select id="trainings-filter" class="form-control filter-select" aria-label="Filtruj po statusie">
                                <option value="">Wszystkie statusy</option>
                                ${CONFIG.STATUS.TRAINING.map(s => `<option value="${s}">${s}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="data-table sortable" id="trainings-table" role="grid">
                            <thead>
                                <tr>
                                    <th scope="col" data-sort="topic">Temat szkolenia</th>
                                    <th scope="col" data-sort="date">Data planowana</th>
                                    <th scope="col" data-sort="trainer">Prowadzący</th>
                                    <th scope="col" data-sort="participants">Uczestnicy</th>
                                    <th scope="col" data-sort="status">Status</th>
                                    <th scope="col">Akcje</th>
                                </tr>
                            </thead>
                            <tbody id="trainings-tbody"></tbody>
                        </table>
                    </div>

                    <div class="pagination-container" id="trainings-pagination"></div>
                </div>

                <button class="btn" onclick="CrudManager.trainings.add()">
                    <i class="fas fa-plus" aria-hidden="true"></i> Dodaj szkolenie
                </button>
            </div>
        `;
    },

    tests() {
        return `
            <div id="badania" class="content-page fade-in-up">
                ${PageTemplates.pageHeader('Plan i rejestr badań', 'fas fa-flask')}

                <div class="form-section">
                    <div class="section-header">
                        <h4><i class="fas fa-vial" aria-hidden="true"></i> Plan badań</h4>
                        <div class="table-controls">
                            <select id="tests-filter-type" class="form-control filter-select" aria-label="Filtruj po typie">
                                <option value="">Wszystkie typy</option>
                                ${CONFIG.TEST_TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}
                            </select>
                            <select id="tests-filter-status" class="form-control filter-select" aria-label="Filtruj po statusie">
                                <option value="">Wszystkie statusy</option>
                                ${CONFIG.STATUS.TEST.map(s => `<option value="${s}">${s}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <div class="table-responsive">
                        <table class="data-table sortable" id="tests-table" role="grid">
                            <thead>
                                <tr>
                                    <th scope="col" data-sort="type">Typ badania</th>
                                    <th scope="col" data-sort="material">Materiał</th>
                                    <th scope="col" data-sort="frequency">Częstotliwość</th>
                                    <th scope="col" data-sort="lab">Laboratorium</th>
                                    <th scope="col" data-sort="lastTest">Ostatnie badanie</th>
                                    <th scope="col" data-sort="nextTest">Następne badanie</th>
                                    <th scope="col" data-sort="status">Status</th>
                                    <th scope="col">Akcje</th>
                                </tr>
                            </thead>
                            <tbody id="tests-tbody"></tbody>
                        </table>
                    </div>

                    <div class="pagination-container" id="tests-pagination"></div>
                </div>

                <button class="btn" onclick="CrudManager.tests.add()">
                    <i class="fas fa-vial" aria-hidden="true"></i> Dodaj badanie
                </button>
            </div>
        `;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = PageTemplates;
}
