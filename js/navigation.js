/**
 * e-Segregator HACCP MVP - Navigation Module
 * @module navigation
 * @description Page navigation and routing system
 */

const Navigation = {
    currentPage: 'welcome',
    history: [],
    pageCache: new Map(),
    pageLoadCallbacks: new Map(),

    init() {
        window.addEventListener('popstate', (e) => {
            const hash = window.location.hash.substring(1);
            if (hash && this.isValidPage(hash)) {
                this.showPage(hash, false);
            } else {
                this.showPage('welcome', false);
            }
        });

        const initialHash = window.location.hash.substring(1);
        if (initialHash && this.isValidPage(initialHash)) {
            this.showPage(initialHash, false);
        } else {
            this.showPage('welcome', false);
        }
    },

    isValidPage(pageId) {
        return CONFIG.VALID_PAGES.includes(pageId);
    },

    showPage(pageId, updateHistory = true) {
        console.log('[Navigation] Showing page:', pageId);

        if (!this.isValidPage(pageId)) {
            console.warn('[Navigation] Invalid page:', pageId);
            pageId = 'welcome';
        }

        const contentContainer = document.getElementById('content-container');
        const welcomePage = document.getElementById('welcome');
        const dashboardPage = document.getElementById('dashboard');

        if (welcomePage) welcomePage.classList.add(CONFIG.CSS.PAGE_HIDDEN);
        if (dashboardPage) dashboardPage.classList.add(CONFIG.CSS.PAGE_HIDDEN);

        if (contentContainer) contentContainer.innerHTML = '';

        if (pageId === 'welcome' || pageId === 'dashboard') {
            this.showStaticPage(pageId);
        } else {
            this.loadDynamicPage(pageId);
        }

        this.history.push(this.currentPage);
        this.currentPage = pageId;

        if (updateHistory && history.pushState) {
            history.pushState({ page: pageId }, '', '#' + pageId);
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });

        Utils.announce(`Strona: ${this.getPageTitle(pageId)}`);
    },

    showStaticPage(pageId) {
        const page = document.getElementById(pageId);
        if (page) {
            page.classList.remove(CONFIG.CSS.PAGE_HIDDEN);
            this.restartAnimation(page);
            this.loadPageData(pageId);
        }
    },

    loadDynamicPage(pageId) {
        const contentContainer = document.getElementById('content-container');
        const pageContent = PageTemplates.getPage(pageId);

        if (pageContent) {
            contentContainer.innerHTML = pageContent;
            this.restartAnimation(contentContainer.firstElementChild);
            this.loadPageData(pageId);
        }
    },

    restartAnimation(element) {
        if (!element) return;

        const animatedElement = element.querySelector(`.${CONFIG.CSS.FADE_IN_UP}`) || element;
        if (animatedElement.classList.contains(CONFIG.CSS.FADE_IN_UP)) {
            animatedElement.classList.remove(CONFIG.CSS.FADE_IN_UP);
            void animatedElement.offsetWidth;
            animatedElement.classList.add(CONFIG.CSS.FADE_IN_UP);
        }
    },

    async loadPageData(pageId) {
        const callback = this.pageLoadCallbacks.get(pageId);
        if (callback) {
            try {
                await callback();
            } catch (error) {
                console.error('[Navigation] Error loading page data:', error);
                Notifications.error('Błąd podczas ładowania danych strony');
            }
        }
    },

    onPageLoad(pageId, callback) {
        this.pageLoadCallbacks.set(pageId, callback);
    },

    goBack() {
        if (this.history.length > 0) {
            const previousPage = this.history.pop();
            this.showPage(previousPage, true);
        } else {
            this.showPage('dashboard', true);
        }
    },

    getPageTitle(pageId) {
        const titles = {
            'welcome': 'Strona główna',
            'dashboard': 'Panel główny',
            'rejestry': 'Rejestry i zapisy',
            'szkolenia': 'Szkolenia pracowników',
            'badania': 'Plan i rejestr badań'
        };
        return titles[pageId] || pageId;
    },

    getBreadcrumb() {
        const breadcrumb = [
            { label: 'Strona główna', page: 'welcome' }
        ];

        if (this.currentPage !== 'welcome') {
            breadcrumb.push({ label: 'Panel', page: 'dashboard' });
        }

        if (this.currentPage !== 'welcome' && this.currentPage !== 'dashboard') {
            breadcrumb.push({
                label: this.getPageTitle(this.currentPage),
                page: this.currentPage,
                active: true
            });
        }

        return breadcrumb;
    },

    renderBreadcrumb() {
        const items = this.getBreadcrumb();
        return `
            <nav class="breadcrumb" aria-label="Ścieżka nawigacji">
                <ol>
                    ${items.map((item, index) => `
                        <li ${item.active ? 'aria-current="page"' : ''}>
                            ${item.active
                                ? Utils.escapeHtml(item.label)
                                : `<a href="#${item.page}" onclick="Navigation.showPage('${item.page}'); return false;">${Utils.escapeHtml(item.label)}</a>`
                            }
                            ${index < items.length - 1 ? '<span class="breadcrumb-separator" aria-hidden="true">/</span>' : ''}
                        </li>
                    `).join('')}
                </ol>
            </nav>
        `;
    }
};

// Legacy support
function showPage(pageId) {
    Navigation.showPage(pageId);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Navigation;
}
