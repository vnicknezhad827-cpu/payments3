// js/08_main.js
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    function initializeApp(hasData) {
        const welcomeOverlay = document.getElementById('welcome-overlay');
        const navigationRibbon = document.querySelector('.ribbon-container.navigation-ribbon');
        const tabs = document.querySelector('.tabs');
        const dataMgmtWrapper = document.querySelector('.data-mgmt-wrapper');

        if (navigationRibbon) navigationRibbon.style.display = 'flex';
        if (tabs) tabs.style.display = 'flex';
        if (dataMgmtWrapper) dataMgmtWrapper.style.display = 'inline-flex';

        if (hasData) {
            console.log('✅ داده موجود است - نمایش کامل رابط کاربری');

            App.dossier.buildEmployeeProfiles();
            welcomeOverlay.style.display = 'none';

            const filterContainers = document.querySelectorAll('.filter-container');
            const tableContainers = document.querySelectorAll('.table-container');
            const actionBars = document.querySelectorAll('.tab-actions-bar');

            filterContainers.forEach(el => el.style.display = 'flex');
            tableContainers.forEach(el => el.style.display = 'block');
            actionBars.forEach(bar => bar.style.display = 'flex');

            const reportsTab = document.getElementById('tab-reports');
            const btnReports = document.getElementById('btn-reports');

            if (reportsTab) reportsTab.style.display = 'block';
            if (btnReports) {
                btnReports.style.opacity = '1';
                btnReports.style.cursor = 'pointer';
                btnReports.style.pointerEvents = 'auto';
            }

            App.salary.populateFilters();
            App.adhoc.populateFilters();
            App.salary.applyFilters();
            App.adhoc.applyFilters();

            if (App.state.get('globalMonthlyData').length > 0) {
                App.ui.buildCharts();
                App.ui.updateKpiCards();
            }

            App.ui.showTab('salary');

        } else {
            console.log('⚠️ داده موجود نیست - نمایش صفحه خوش‌آمدگویی');

            welcomeOverlay.style.display = 'flex';

            App.ui.showTab('salary');

            const filterContainers = document.querySelectorAll('.filter-container');
            const tableContainers = document.querySelectorAll('.table-container');

            filterContainers.forEach(el => el.style.display = 'none');
            tableContainers.forEach(el => el.style.display = 'none');

            const actionBars = document.querySelectorAll('.tab-actions-bar');
            actionBars.forEach(bar => bar.style.display = 'flex');

            const reportsTab = document.getElementById('tab-reports');
            if (reportsTab) reportsTab.style.display = 'none';

            const btnReports = document.getElementById('btn-reports');
            if (btnReports) {
                btnReports.style.opacity = '0.5';
                btnReports.style.cursor = 'not-allowed';
                btnReports.style.pointerEvents = 'none';
            }
        }
    }

    function setupEventListeners() {
        document.getElementById('btn-salary')?.addEventListener('click', () => App.ui.showTab('salary'));
        document.getElementById('btn-adhoc')?.addEventListener('click', () => App.ui.showTab('adhoc'));
        document.getElementById('btn-reports')?.addEventListener('click', () => App.ui.showTab('reports'));

        w.clearStoredData = () => {
            if (confirm("آیا میخواهید جلسه کاری فعلی را پاک کرده و از نو شروع کنید؟\nتغییرات ذخیره نشده از بین خواهند رفت.")) {
                sessionStorage.removeItem('payrollAppSessionData');
                window.location.href = '../start.html';
            }
        };

        document.getElementById('saveChangesBtn')?.addEventListener('click', () => {
            if (App.state.isDirty()) {
                App.state.exportDataForSaving();
            }
        });

        document.getElementById('limitsFileInput')?.addEventListener('change', (e) => App.importEngine.handleLimitsFile(e));
        document.getElementById('salaryFileInput')?.addEventListener('change', (e) => App.importEngine.openMappingModal(e));
        document.getElementById('filterSalaryLname')?.addEventListener('input', () => App.salary.applyFilters());
        document.getElementById('filterSalaryCompany')?.addEventListener('change', () => App.salary.applyFilters());
        document.getElementById('filterSalaryLevel')?.addEventListener('change', () => App.salary.applyFilters());
        document.getElementById('filterSalaryMonth')?.addEventListener('change', () => App.salary.applyFilters());
        document.getElementById('clearSalaryFilterBtn')?.addEventListener('click', () => App.salary.resetFilters());
        document.querySelector('#salaryTable thead')?.addEventListener('click', e => {
            const th = e.target.closest('th[data-sort-key]');
            if (th) App.salary.sortBy(th.dataset.sortKey);
        });
        document.getElementById('selectAllSalary')?.addEventListener('change', (e) => { App.salary.toggleSelectAll(e.target.checked); });
        document.getElementById('btnDeleteSelectedSalary')?.addEventListener('click', () => { App.salary.deleteSelectedRecords(); });
        document.querySelector('#salaryTable tbody')?.addEventListener('change', (e) => {
            if (e.target.classList.contains('row-checkbox')) { App.salary.updateDeleteButton(); }
        });
        const salaryComplianceFilterBtn = document.getElementById('salaryComplianceFilterBtn');
        const salaryComplianceDropdown = document.getElementById('salaryComplianceDropdown');
        if (salaryComplianceFilterBtn && salaryComplianceDropdown) {
            salaryComplianceFilterBtn.addEventListener('click', () => {
                salaryComplianceDropdown.classList.toggle('show');
                salaryComplianceFilterBtn.classList.toggle('active');
            });
            salaryComplianceDropdown.addEventListener('click', e => {
                const item = e.target.closest('.dropdown-item');
                if (item) {
                    e.preventDefault();
                    const checkbox = item.querySelector('input[type="checkbox"]');
                    if (checkbox) {
                        checkbox.checked = !checkbox.checked;
                        item.classList.toggle('selected', checkbox.checked);
                        App.ui.updateSalaryComplianceFilterText();
                        App.salary.applyFilters();
                    }
                }
            });
            document.addEventListener('click', (e) => {
                if (!salaryComplianceFilterBtn.contains(e.target) && !salaryComplianceDropdown.contains(e.target)) {
                    salaryComplianceDropdown.classList.remove('show');
                    salaryComplianceFilterBtn.classList.remove('active');
                }
            }, true);
        }
        document.getElementById('btnSingleAdHocPayment')?.addEventListener('click', () => App.adhoc.openSingleModal());
        document.getElementById('adhocFileInput')?.addEventListener('change', (e) => App.importEngine.openMappingModal(e));
        document.getElementById('filterAdHocLname')?.addEventListener('input', () => App.adhoc.applyFilters());
        document.getElementById('filterAdHocCompany')?.addEventListener('change', () => App.adhoc.applyFilters());
        document.getElementById('filterAdHocType')?.addEventListener('change', () => App.adhoc.applyFilters());
        document.getElementById('filterAdHocMonth')?.addEventListener('change', () => App.adhoc.applyFilters());
        document.getElementById('filterAdHocYear')?.addEventListener('change', () => App.adhoc.applyFilters());
        document.getElementById('clearAdHocFilterBtn')?.addEventListener('click', () => App.adhoc.resetFilters());
        document.querySelector('#adhocTable thead')?.addEventListener('click', e => {
            const th = e.target.closest('th[data-sort-key]');
            if (th) App.adhoc.sortBy(th.dataset.sortKey);
        });
        document.querySelector('#adhocTable tbody')?.addEventListener('click', e => {
            const deleteBtn = e.target.closest('.btn-delete-adhoc');
            if (deleteBtn && confirm('آیا از حذف این پرداخت اطمینان دارید؟')) {
                App.adhoc.deletePayment(deleteBtn.dataset.id);
            }
        });
        document.getElementById('closeSingleAdHocModal')?.addEventListener('click', () => App.adhoc.closeSingleModal());
        document.getElementById('cancelAdHocBtn')?.addEventListener('click', () => App.adhoc.closeSingleModal());
        document.getElementById('saveAdHocBtn')?.addEventListener('click', () => App.adhoc.saveSinglePayment());
        document.getElementById('addAdhocCompanyBtn')?.addEventListener('click', () => App.adhoc.addNewCompany());
        document.getElementById('addAdhocTypeBtn')?.addEventListener('click', () => App.adhoc.addNewPaymentType());
        document.querySelector('#noteModal .btn-save')?.addEventListener('click', () => App.ui.saveNote());
        document.querySelector('#noteModal .btn-cancel')?.addEventListener('click', () => App.ui.closeNoteModal());
        document.getElementById('noteModal')?.addEventListener('click', (e) => { if (e.target.id === 'noteModal') App.ui.closeNoteModal(); });
        document.getElementById('closeDossierBtn')?.addEventListener('click', () => App.dossier.close());
        document.getElementById('dossierFilterBtn')?.addEventListener('click', e => App.dossier.applyDateFilter(e.target.dataset.employeeKey));
        document.getElementById('dossierResetFilterBtn')?.addEventListener('click', e => App.dossier.resetDateFilter(e.target.dataset.employeeKey));
        document.getElementById('employeeDossierModal')?.addEventListener('click', (e) => { if (e.target.id === 'employeeDossierModal') App.dossier.close(); });
        document.body.addEventListener('click', e => {
            const dossierLink = e.target.closest('.dossier-link');
            if (dossierLink) { e.preventDefault(); App.dossier.open(dossierLink.dataset.employeeKey); }
            const noteIcon = e.target.closest('.note-icon');
            if (noteIcon) { App.ui.openNoteModal(noteIcon.dataset.noteKey); }
            const exportBtn = e.target.closest('#exportDossierBtn');
            if (exportBtn) { App.dossier.exportToExcel(exportBtn.dataset.employeeKey); }
            const printBtn = e.target.closest('#printDossierBtn');
            if (printBtn) { e.preventDefault(); printDossier(); }
            const legendItem = e.target.closest('.legend-item[data-chart-index]');
            if(legendItem && typeof w.toggleDossierLegendItem === 'function') { w.toggleDossierLegendItem(legendItem.dataset.chartIndex); }
            const editableCell = e.target.closest('td.editable');
            if (editableCell && !editableCell.classList.contains('editing')) {
                if (e.target.closest('svg')) {
                    e.preventDefault();
                    App.salary.startEditing(editableCell.dataset.recordId, editableCell.dataset.field, editableCell.dataset.value);
                }
            }
            const btnSave = e.target.closest('.btn-inline-save');
            if (btnSave) {
                e.preventDefault();
                const cell = btnSave.closest('td.editable');
                App.salary.saveEdit(cell.dataset.recordId, cell.dataset.field);
            }
            const btnCancel = e.target.closest('.btn-inline-cancel');
            if (btnCancel) {
                e.preventDefault();
                const cell = btnCancel.closest('td.editable');
                App.salary.cancelEdit(cell.dataset.recordId, cell.dataset.field);
            }
        });
        document.getElementById('closeMappingModal')?.addEventListener('click', () => App.importEngine.closeMappingModal());
        document.getElementById('addNewCompanyBtn')?.addEventListener('click', () => App.importEngine.addNewCompany());
        document.getElementById('processMappingBtn')?.addEventListener('click', () => App.importEngine.processAndImport());
        document.getElementById('monthSelect')?.addEventListener('change', () => App.importEngine.updateBasePayCheckboxesOnMonthChange());
        document.getElementById('finishConflictResolution')?.addEventListener('click', () => App.importEngine.finishConflictResolution());
        document.getElementById('resolveKeepAll')?.addEventListener('click', () => App.importEngine.resolveAllConflicts('keep'));
        document.getElementById('resolveReplaceAll')?.addEventListener('click', () => App.importEngine.resolveAllConflicts('replace'));
        
        window.addEventListener('beforeunload', (event) => {
            if (App.state.isDirty()) {
                const message = "شما تغییرات ذخیره نشده‌ای دارید. آیا مطمئن هستید که می‌خواهید خارج شوید؟";
                event.preventDefault();
                event.returnValue = message;
                return message;
            }
        });
    }

    function printDossier() {
        const modal = document.getElementById('employeeDossierModal');
        if (!modal || modal.style.display !== 'block') return;
        const chartContainer = document.querySelector('.dossier-chart-wrapper');
        const originalChartDisplay = chartContainer ? chartContainer.style.display : '';
        const originalTitle = document.title;
        const employeeName = document.getElementById('dossierName')?.textContent || 'پرونده کارمند';
        document.title = employeeName.replace('پرونده کامل: ', '');
        document.body.classList.add('is-printing');
        const printBtn = document.getElementById('printDossierBtn');
        const exportBtn = document.getElementById('exportDossierBtn');
        const closeBtn = document.querySelectorAll('.dossier-close-btn, .modal-close-btn-top-left');
        if (printBtn) printBtn.style.display = 'none';
        if (exportBtn) exportBtn.style.display = 'none';
        closeBtn.forEach(btn => btn.style.display = 'none');
        if (chartContainer) chartContainer.style.display = 'none';
        setTimeout(() => {
            window.print();
            setTimeout(() => {
                document.title = originalTitle;
                document.body.classList.remove('is-printing');
                if (printBtn) printBtn.style.display = '';
                if (exportBtn) exportBtn.style.display = '';
                closeBtn.forEach(btn => btn.style.display = '');
                if (chartContainer) chartContainer.style.display = originalChartDisplay;
            }, 500);
        }, 100);
    }

    App.main = {
        initializeApp,
        setupEventListeners
    };

    document.addEventListener('DOMContentLoaded', () => {
        const sessionDataString = sessionStorage.getItem('payrollAppSessionData');
        if (!sessionDataString) {
            alert("هیچ فایل داده‌ای بارگذاری نشده است. لطفاً ابتدا یک فایل را از صفحه شروع بارگذاری کنید.");
            window.location.href = '../start.html';
            return;
        }

        App.state.loadDataFromSession();
        
        let salaryData = App.state.get('globalMonthlyData');
        if (salaryData.length > 0) {
            let limits = App.state.get('limitsByYear');
            let updatedData = App.importEngine.processAllCompliance(salaryData, limits);
            App.state.set('globalMonthlyData', updatedData, { silent: true });
        }

        App.main.initializeApp(App.state.get('globalMonthlyData').length > 0 || App.state.get('globalAdHocData').length > 0);
        App.main.setupEventListeners();

        // ✅✅✅ فراخوانی init در مکان صحیح و امن ✅✅✅
        if (App.limitsManager && typeof App.limitsManager.init === 'function') {
            App.limitsManager.init();
        }

        if (sessionStorage.getItem('startNewProject') === 'true') {
            document.getElementById('salaryFileInput').click();
            sessionStorage.removeItem('startNewProject');
        }
    });

})(window);