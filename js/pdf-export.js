/**
 * e-Segregator HACCP MVP - PDF Export Module
 * @module pdf-export
 * @description Generate PDF reports from application data
 */

const PDFExport = {
    doc: null,
    y: 0,
    fontLoaded: false,

    settings: {
        margin: 20,
        lineHeight: 7,
        pageWidth: 210,
        pageHeight: 297,
        fontSize: {
            title: 18,
            subtitle: 14,
            heading: 12,
            normal: 10,
            small: 8
        },
        colors: {
            primary: [0, 79, 93],
            secondary: [0, 115, 128],
            success: [40, 167, 69],
            warning: [255, 193, 7],
            danger: [220, 53, 69],
            text: [51, 51, 51],
            gray: [128, 128, 128]
        }
    },

    async init() {
        if (typeof jspdf === 'undefined' && typeof jsPDF === 'undefined') {
            await this.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
            await this.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js');
        }
    },

    async loadPolishFont(doc) {
        if (this.fontLoaded && this.fontData) {
            doc.addFileToVFS('Roboto-Regular.ttf', this.fontData);
            doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
            doc.addFileToVFS('Roboto-Bold.ttf', this.fontDataBold || this.fontData);
            doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');
            return;
        }

        try {
            const fontUrl = 'https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Me5Q.ttf';
            const fontBoldUrl = 'https://fonts.gstatic.com/s/roboto/v30/KFOlCnqEu92Fr1MmWUlvAw.ttf';

            const [response, responseBold] = await Promise.all([
                fetch(fontUrl),
                fetch(fontBoldUrl)
            ]);

            const fontBuffer = await response.arrayBuffer();
            const fontBoldBuffer = await responseBold.arrayBuffer();

            this.fontData = this.arrayBufferToBase64(fontBuffer);
            this.fontDataBold = this.arrayBufferToBase64(fontBoldBuffer);

            doc.addFileToVFS('Roboto-Regular.ttf', this.fontData);
            doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
            doc.addFileToVFS('Roboto-Bold.ttf', this.fontDataBold);
            doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');

            this.fontLoaded = true;
        } catch (error) {
            console.warn('[PDFExport] Failed to load Roboto font:', error);
        }
    },

    arrayBufferToBase64(buffer) {
        let binary = '';
        const bytes = new Uint8Array(buffer);
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    },

    loadScript(src) {
        return new Promise((resolve, reject) => {
            const existing = document.querySelector(\`script[src="\${src}"]\`);
            if (existing) { resolve(); return; }
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    },

    async createDocument(orientation = 'portrait') {
        const { jsPDF } = window.jspdf;
        this.doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
        await this.loadPolishFont(this.doc);
        if (this.fontLoaded) { this.doc.setFont('Roboto', 'normal'); }
        this.y = this.settings.margin;
    },

    addHeader(title) {
        const { margin, pageWidth, colors, fontSize } = this.settings;
        this.doc.setFillColor(...colors.primary);
        this.doc.rect(0, 0, pageWidth, 35, 'F');
        this.doc.setTextColor(255, 255, 255);
        this.doc.setFontSize(fontSize.title);
        this.doc.setFont(this.fontLoaded ? 'Roboto' : 'helvetica', 'bold');
        this.doc.text('e-Segregator HACCP', margin, 15);
        this.doc.setFontSize(fontSize.small);
        this.doc.setFont(this.fontLoaded ? 'Roboto' : 'helvetica', 'normal');
        this.doc.text('MVP - System HACCP', margin, 22);
        this.doc.setFontSize(fontSize.subtitle);
        this.doc.setFont(this.fontLoaded ? 'Roboto' : 'helvetica', 'bold');
        this.doc.text(title, margin, 30);
        this.doc.setFontSize(fontSize.small);
        this.doc.text(\`Wygenerowano: \${Utils.formatDateTime(new Date())}\`, pageWidth - margin, 30, { align: 'right' });
        this.y = 45;
    },

    addFooter(pageNumber, totalPages) {
        const { margin, pageWidth, pageHeight, colors, fontSize } = this.settings;
        this.doc.setDrawColor(...colors.gray);
        this.doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
        this.doc.setFontSize(fontSize.small);
        this.doc.setTextColor(...colors.gray);
        this.doc.text(\`e-Segregator HACCP MVP | Strona \${pageNumber} z \${totalPages}\`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    },

    checkNewPage(requiredSpace = 20) {
        if (this.y + requiredSpace > this.settings.pageHeight - 25) {
            this.doc.addPage();
            this.y = this.settings.margin;
            return true;
        }
        return false;
    },

    addHeading(text) {
        this.checkNewPage(15);
        const { margin, colors, fontSize } = this.settings;
        this.doc.setFillColor(...colors.secondary);
        this.doc.rect(margin, this.y - 5, 3, 10, 'F');
        this.doc.setFontSize(fontSize.heading);
        this.doc.setTextColor(...colors.primary);
        this.doc.setFont(this.fontLoaded ? 'Roboto' : 'helvetica', 'bold');
        this.doc.text(text, margin + 6, this.y);
        this.y += 10;
    },

    addTable(headers, data, options = {}) {
        const { margin, colors } = this.settings;
        const fontName = this.fontLoaded ? 'Roboto' : 'helvetica';
        this.doc.autoTable({
            startY: this.y,
            head: [headers],
            body: data,
            margin: { left: margin, right: margin },
            headStyles: { fillColor: colors.primary, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, font: fontName },
            bodyStyles: { fontSize: 8, textColor: colors.text, font: fontName },
            alternateRowStyles: { fillColor: [248, 250, 251] },
            styles: { cellPadding: 3, overflow: 'linebreak', font: fontName },
            ...options
        });
        this.y = this.doc.lastAutoTable.finalY + 10;
    },

    async exportTemperature() {
        const loading = Notifications.loading('Generowanie raportu PDF...');
        try {
            await this.init();
            await this.createDocument();
            const data = await storage.load('temperatureLog') || [];
            this.addHeader('Rejestr kontroli temperatury');
            this.addHeading('Pomiary temperatury');
            const headers = ['Data', 'Godzina', 'Urządzenie', 'Temp. (°C)', 'Norma', 'Status', 'Podpis'];
            const tableData = data.map(r => [r.date || '-', r.time || '-', r.device || '-', r.temperature || '-', r.norm || '-', r.status || 'OK', r.signature || '-']);
            this.addTable(headers, tableData);
            const totalPages = this.doc.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) { this.doc.setPage(i); this.addFooter(i, totalPages); }
            this.doc.save(\`HACCP_Temperatura_\${Utils.getCurrentDate()}.pdf\`);
            loading.success('Raport PDF został wygenerowany');
        } catch (error) { console.error('[PDFExport] Error:', error); loading.error('Błąd podczas generowania PDF'); }
    },

    async exportDeliveries() {
        const loading = Notifications.loading('Generowanie raportu PDF...');
        try {
            await this.init();
            await this.createDocument('landscape');
            const deliveries = await storage.load('deliveries') || [];
            this.addHeader('Rejestr dostaw surowca');
            this.addHeading('Lista dostaw');
            const headers = ['Data', 'Dostawca', 'Produkt', 'Ilość', 'Temp.', 'Termin ważności', 'Ocena', 'Uwagi'];
            const data = deliveries.map(d => [d.date || '-', d.supplier || '-', d.product || '-', d.quantity || '-', d.temperature || '-', d.expiryDate || '-', d.quality || 'Przyjęto', d.notes || '-']);
            this.addTable(headers, data);
            const totalPages = this.doc.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) { this.doc.setPage(i); this.addFooter(i, totalPages); }
            this.doc.save(\`HACCP_Dostawy_\${Utils.getCurrentDate()}.pdf\`);
            loading.success('Raport PDF został wygenerowany');
        } catch (error) { console.error('[PDFExport] Error:', error); loading.error('Błąd podczas generowania PDF'); }
    },

    async exportTrainings() {
        const loading = Notifications.loading('Generowanie raportu PDF...');
        try {
            await this.init();
            await this.createDocument();
            const trainings = await storage.load('trainings') || [];
            this.addHeader('Rejestr szkoleń pracowników');
            this.addHeading('Plan szkoleń');
            const headers = ['Temat', 'Data', 'Prowadzący', 'Uczestnicy', 'Status'];
            const data = trainings.map(t => [t.topic || '-', t.date || '-', t.trainer || '-', t.participants || '0', t.status || '-']);
            this.addTable(headers, data);
            const totalPages = this.doc.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) { this.doc.setPage(i); this.addFooter(i, totalPages); }
            this.doc.save(\`HACCP_Szkolenia_\${Utils.getCurrentDate()}.pdf\`);
            loading.success('Raport PDF został wygenerowany');
        } catch (error) { console.error('[PDFExport] Error:', error); loading.error('Błąd podczas generowania PDF'); }
    },

    async exportTests() {
        const loading = Notifications.loading('Generowanie raportu PDF...');
        try {
            await this.init();
            await this.createDocument();
            const tests = await storage.load('tests') || [];
            this.addHeader('Plan i rejestr badań');
            this.addHeading('Lista badań');
            const headers = ['Typ', 'Materiał', 'Częstotliwość', 'Laboratorium', 'Ostatnie', 'Następne', 'Status'];
            const data = tests.map(t => [t.type || '-', t.material || '-', t.frequency || '-', t.lab || '-', t.lastTest || '-', t.nextTest || '-', t.status || '-']);
            this.addTable(headers, data);
            const totalPages = this.doc.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) { this.doc.setPage(i); this.addFooter(i, totalPages); }
            this.doc.save(\`HACCP_Badania_\${Utils.getCurrentDate()}.pdf\`);
            loading.success('Raport PDF został wygenerowany');
        } catch (error) { console.error('[PDFExport] Error:', error); loading.error('Błąd podczas generowania PDF'); }
    },

    showExportDialog() {
        Modal.open({
            title: 'Eksport do PDF',
            content: \`
                <div class="export-options">
                    <p class="help-text">Wybierz raport do wygenerowania:</p>
                    <div class="export-grid">
                        <button class="export-option" onclick="PDFExport.exportTemperature(); Modal.close();">
                            <i class="fas fa-thermometer-half"></i><span>Rejestr temperatury</span>
                        </button>
                        <button class="export-option" onclick="PDFExport.exportDeliveries(); Modal.close();">
                            <i class="fas fa-truck"></i><span>Rejestr dostaw</span>
                        </button>
                        <button class="export-option" onclick="PDFExport.exportTrainings(); Modal.close();">
                            <i class="fas fa-graduation-cap"></i><span>Szkolenia</span>
                        </button>
                        <button class="export-option" onclick="PDFExport.exportTests(); Modal.close();">
                            <i class="fas fa-flask"></i><span>Badania</span>
                        </button>
                    </div>
                </div>
            \`,
            footer: \`<button class="btn btn-secondary" onclick="Modal.close()">Anuluj</button>\`,
            size: 'medium'
        });
    }
};

function showPdfExportDialog() { PDFExport.showExportDialog(); }

if (typeof module !== 'undefined' && module.exports) { module.exports = PDFExport; }
