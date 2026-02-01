/**
 * e-Segregator HACCP MVP - CSV Export Module
 * @module csv-export
 * @description Export data to CSV format
 */

const CsvExport = {
    modules: {
        temperatureLog: {
            name: 'Rejestr temperatury',
            columns: [
                { key: 'date', header: 'Data' },
                { key: 'time', header: 'Godzina' },
                { key: 'device', header: 'Urządzenie' },
                { key: 'temperature', header: 'Temperatura (°C)' },
                { key: 'norm', header: 'Norma' },
                { key: 'status', header: 'Status' },
                { key: 'notes', header: 'Uwagi' },
                { key: 'signature', header: 'Podpis' }
            ]
        },
        deliveries: {
            name: 'Rejestr dostaw',
            columns: [
                { key: 'date', header: 'Data dostawy' },
                { key: 'supplier', header: 'Dostawca' },
                { key: 'product', header: 'Produkt' },
                { key: 'quantity', header: 'Ilość' },
                { key: 'temperature', header: 'Temperatura' },
                { key: 'expiryDate', header: 'Termin ważności' },
                { key: 'quality', header: 'Ocena jakości' },
                { key: 'notes', header: 'Uwagi' }
            ]
        },
        trainings: {
            name: 'Szkolenia',
            columns: [
                { key: 'topic', header: 'Temat' },
                { key: 'date', header: 'Data' },
                { key: 'trainer', header: 'Prowadzący' },
                { key: 'participants', header: 'Uczestnicy' },
                { key: 'status', header: 'Status' }
            ]
        },
        tests: {
            name: 'Badania',
            columns: [
                { key: 'type', header: 'Typ badania' },
                { key: 'material', header: 'Materiał' },
                { key: 'frequency', header: 'Częstotliwość' },
                { key: 'lab', header: 'Laboratorium' },
                { key: 'lastTest', header: 'Ostatnie badanie' },
                { key: 'nextTest', header: 'Następne badanie' },
                { key: 'status', header: 'Status' }
            ]
        }
    },

    showExportDialog() {
        const moduleOptions = Object.entries(this.modules).map(([key, config]) => `
            <label class="csv-export-option">
                <input type="checkbox" name="csv-module" value="${key}" checked>
                <span>${config.name}</span>
            </label>
        `).join('');

        Modal.open({
            title: 'Eksport do CSV',
            content: `
                <div class="csv-export-dialog">
                    <div class="csv-export-section">
                        <h4><i class="fas fa-list"></i> Wybierz moduły do eksportu</h4>
                        <div class="csv-export-options">
                            ${moduleOptions}
                        </div>
                    </div>
                    <div class="csv-export-info">
                        <i class="fas fa-info-circle"></i>
                        <p>Dane zostaną wyeksportowane do osobnych plików CSV.</p>
                    </div>
                </div>
            `,
            footer: `
                <button class="btn btn-secondary" onclick="Modal.close()">Anuluj</button>
                <button class="btn btn-success" onclick="CsvExport.exportSelected()">
                    <i class="fas fa-file-csv"></i> Eksportuj CSV
                </button>
            `,
            size: 'medium'
        });
    },

    async exportSelected() {
        const checkboxes = document.querySelectorAll('input[name="csv-module"]:checked');
        const selectedModules = Array.from(checkboxes).map(cb => cb.value);

        if (selectedModules.length === 0) {
            Notifications.warning('Wybierz przynajmniej jeden moduł do eksportu');
            return;
        }

        Modal.close();
        const loading = Notifications.loading('Eksportowanie danych CSV...');

        try {
            for (const moduleKey of selectedModules) {
                await this.exportModule(moduleKey);
            }
            loading.success(`Wyeksportowano ${selectedModules.length} moduł(ów) do CSV`);
        } catch (error) {
            console.error('[CsvExport] Export error:', error);
            loading.error('Błąd podczas eksportu CSV');
        }
    },

    async exportModule(moduleKey) {
        const config = this.modules[moduleKey];
        if (!config) {
            throw new Error(`Unknown module: ${moduleKey}`);
        }

        const data = await storage.load(moduleKey);
        if (!data || !Array.isArray(data) || data.length === 0) {
            Notifications.info(`Brak danych do eksportu: ${config.name}`);
            return;
        }

        let csv = '\uFEFF';
        csv += config.columns.map(col => this.escapeCSV(col.header)).join(';') + '\n';

        data.forEach(item => {
            const row = config.columns.map(col => {
                const value = item[col.key];
                return this.escapeCSV(this.formatValue(value));
            });
            csv += row.join(';') + '\n';
        });

        const filename = `haccp-${moduleKey}-${Utils.getCurrentDate()}.csv`;
        this.downloadCSV(csv, filename);
    },

    formatValue(value) {
        if (value === null || value === undefined) return '';
        if (Array.isArray(value)) return value.join(', ');
        return String(value);
    },

    escapeCSV(value) {
        if (value === null || value === undefined) return '';
        const str = String(value);
        if (str.includes(';') || str.includes('"') || str.includes('\n')) {
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    },

    downloadCSV(content, filename) {
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    },

    async quickExport(moduleKey) {
        const loading = Notifications.loading('Eksportowanie...');
        try {
            await this.exportModule(moduleKey);
            loading.success('Eksport CSV zakończony');
        } catch (error) {
            loading.error('Błąd eksportu');
        }
    }
};

function showCsvExportDialog() {
    CsvExport.showExportDialog();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CsvExport;
}
