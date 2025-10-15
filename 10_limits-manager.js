// js/10_limits-manager.js (V5 - Corrected and Unified)
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    let currentEditing = { year: null, level: null };
    const DOM = {};

    function cacheDOM() {
        DOM.modal = document.getElementById('limitsManagementModal');
        DOM.closeBtn = document.getElementById('closeLimitsModalBtn');
        DOM.yearSelect = document.getElementById('limitsYearSelect');
        DOM.tableHeaderTitle = document.getElementById('limitsTableHeader');
        DOM.tableThead = document.querySelector('#limitsManagementTable thead');
        DOM.tableTbody = document.querySelector('#limitsManagementTable tbody');
        DOM.addNewLevelBtn = document.getElementById('addNewLevelBtn');
        DOM.addNewLimitsYearBtn = document.getElementById('addNewLimitsYearBtn');

        DOM.levelFormModal = document.getElementById('levelFormModal');
        DOM.levelForm = document.getElementById('levelForm');
        DOM.levelFormTitle = document.getElementById('levelFormTitle');
        DOM.levelFormBody = document.querySelector('#levelFormModal .modal-body');
        DOM.closeLevelFormBtn = document.getElementById('closeLevelFormModal');
        DOM.cancelLevelFormBtn = document.getElementById('cancelLevelFormBtn');
    }

    function openModalEl(el) { if (el) el.classList.add('is-open'); }
    function closeModalEl(el) { if (el) el.classList.remove('is-open'); }

    function openLimitsModal() {
        if (!DOM.modal) cacheDOM();
        if (!DOM.modal) { console.error('limitsManagementModal not found'); return; }
        populateYearFilter();
        openModalEl(DOM.modal);
    }

    function closeLimitsModal() {
        closeModalEl(DOM.modal);
    }

    function populateYearFilter() {
        const limitsByYear = App.state.get('limitsByYear');
        const years = Object.keys(limitsByYear).sort((a, b) => b - a);
        DOM.yearSelect.innerHTML = '';
        if (years.length === 0) {
            DOM.yearSelect.innerHTML = '<option value="">سقفی تعریف نشده</option>';
            DOM.yearSelect.disabled = true;
            renderTableForYear(null);
            return;
        }
        DOM.yearSelect.disabled = false;
        years.forEach(year => DOM.yearSelect.innerHTML += `<option value="${year}">${year}</option>`);
        renderTableForYear(DOM.yearSelect.value);
    }

    function renderTableForYear(year) {
        if (!year || !DOM.tableThead || !DOM.tableTbody) {
            DOM.tableHeaderTitle.textContent = 'هیچ سقفی تعریف نشده است';
            if (DOM.tableThead) DOM.tableThead.innerHTML = '';
            if (DOM.tableTbody) DOM.tableTbody.innerHTML = `<tr><td colspan="7" class="empty-state">برای شروع، یک ساختار سقف برای سال جدید اضافه کنید.</td></tr>`;
            return;
        }
        DOM.tableHeaderTitle.textContent = `سقف‌های تعریف شده برای سال ${year}`;
        const limitsByYear = App.state.get('limitsByYear');
        const yearData = limitsByYear[year] || {};
        const customSortOrder = ["مدیرعامل هلدینگ درجه ۱", "معاون هلدینگ درجه ۱", "مدیر مستقل هلدینگ درجه ۱", "مدیر تابعه هلدینگ درجه ۱", "روسا و سایر کارکنان هلدینگ درجه ۱", "مدیرعامل شرکت درجه ۱", "مدیر مستقل شرکت درجه ۱", "روسا و سایر کارکنان شرکت درجه ۱", "مدیرعامل هلدینگ درجه ۲", "معاون هلدینگ درجه ۲", "مدیر مستقل هلدینگ درجه ۲", "مدیر تابعه هلدینگ درجه ۲", "روسا و سایر کارکنان هلدینگ درجه ۲", "مدیرعامل شرکت درجه ۲", "مدیر مستقل شرکت درجه ۲", "روسا و سایر کارکنان شرکت درجه ۲", "مدیرعامل شرکت درجه ۳", "عضو موظف", "مدیر مستقل شرکت درجه ۳", "روسا و سایر کارکنان شرکت درجه ۳", "سرحفار", "حفار"];
        const levels = Object.keys(yearData).sort((a, b) => {
            const indexA = customSortOrder.indexOf(a.trim());
            const indexB = customSortOrder.indexOf(b.trim());
            if (indexA !== -1 && indexB !== -1) return indexA - indexB;
            if (indexA !== -1) return -1;
            if (indexB !== -1) return 1;
            return a.localeCompare(b, 'fa');
        });
        const headerLabels = ["سطح", "سقف حقوق پایه", "سقف حقوق و مزایا", "سقف کارانه", "خالص بدون ماموریت", "خالص با ماموریت"];
        DOM.tableThead.innerHTML = `<tr>${headerLabels.map(label => `<th>${label}</th>`).join('')}<th>عملیات</th></tr>`;

        if (levels.length === 0) {
            DOM.tableTbody.innerHTML = `<tr><td colspan="7" class="empty-state">هیچ سطحی برای سال ${year} تعریف نشده است. یک سطح جدید اضافه کنید.</td></tr>`;
            return;
        }
        let tbodyHtml = '';
        levels.forEach(levelName => {
            const levelData = yearData[levelName];
            tbodyHtml += `<tr data-level-name="${levelName}">
                <td><strong>${levelName}</strong></td>
                <td>${App.utils.formatPersianNumber(levelData.limit_base_30)}</td>
                <td>${App.utils.formatPersianNumber(levelData.limit_allowance)}</td>
                <td>${App.utils.formatPersianNumber(levelData.limit_bonus)}</td>
                <td>${App.utils.formatPersianNumber(levelData.limit_net_no_mission)}</td>
                <td>${App.utils.formatPersianNumber(levelData.limit_net_with_mission)}</td>
                <td class="actions-cell">
                    <button class="c-btn--icon edit" title="ویرایش سطح"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg></button>
                    <button class="c-btn--icon delete" title="حذف سطح"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.067-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg></button>
                </td>
            </tr>`;
        });
        DOM.tableTbody.innerHTML = tbodyHtml;
    }

    function openLevelForm(year, levelName = null) {
        if (!DOM.levelFormModal) cacheDOM();
        if (!DOM.levelFormModal) { console.error('levelFormModal not found'); return; }
        currentEditing = { year, level: levelName };
        const isEditing = levelName !== null;
        DOM.levelFormTitle.textContent = isEditing ? `ویرایش سطح: ${levelName}` : `افزودن سطح جدید برای سال ${year}`;
        const limitsByYear = App.state.get('limitsByYear');
        const levelData = isEditing ? limitsByYear[year][levelName] : {};
        const fields = [
            { key: 'level', label: 'نام سطح', required: true, type: 'text' }, 
            { key: 'limit_base_30', label: 'سقف حقوق پایه (۳۰ روزه)', required: true, type: 'text' }, 
            { key: 'limit_allowance', label: 'سقف حقوق و مزایا', required: true, type: 'text' }, 
            { key: 'limit_bonus', label: 'سقف کارانه', required: true, type: 'text' }, 
            { key: 'limit_net_no_mission', label: 'سقف خالص بدون ماموریت', required: true, type: 'text' }, 
            { key: 'limit_net_with_mission', label: 'سقف خالص با ماموریت', required: true, type: 'text' }
        ];
        let formHtml = '';
        fields.forEach(field => {
            const value = isEditing ? (field.key === 'level' ? levelName : levelData[field.key]) : '';
            const valueFormatted = (field.key !== 'level' && value) ? App.utils.formatNumberWithComma(value) : value;
            formHtml += `<div class="form-group"><label for="field-${field.key}">${field.label} ${field.required ? '*' : ''}</label><input type="${field.type}" id="field-${field.key}" name="${field.key}" value="${valueFormatted}" ${field.key === 'level' && isEditing ? 'readonly' : ''} required></div>`;
        });
        DOM.levelFormBody.innerHTML = formHtml;
        fields.filter(f => f.type === 'text' && f.key !== 'level').forEach(f => App.ui.applyNumberFormatting(document.getElementById(`field-${f.key}`)));
        openModalEl(DOM.levelFormModal);
    }

    function closeLevelForm() {
        if (DOM.levelForm) DOM.levelForm.reset();
        closeModalEl(DOM.levelFormModal);
    }

    function handleFormSubmit(event) {
        event.preventDefault();
        const formData = new FormData(DOM.levelForm);
        const newLevelData = {};
        let newLevelName = '';
        for (let [key, value] of formData.entries()) {
            if (key === 'level') newLevelName = value.trim();
            else newLevelData[key] = App.utils.parseNumberWithComma(value);
        }
        if (!newLevelName) { alert('نام سطح نمی‌تواند خالی باشد.'); return; }
        const limitsByYear = App.state.get('limitsByYear');
        const isEditing = currentEditing.level !== null;
        if (!isEditing && limitsByYear[currentEditing.year] && limitsByYear[currentEditing.year][newLevelName]) { alert(`سطح "${newLevelName}" از قبل برای سال ${currentEditing.year} وجود دارد.`); return; }
        if (isEditing && newLevelName !== currentEditing.level) delete limitsByYear[currentEditing.year][currentEditing.level];
        if (!limitsByYear[currentEditing.year]) limitsByYear[currentEditing.year] = {};
        limitsByYear[currentEditing.year][newLevelName] = newLevelData;
        App.state.set('limitsByYear', limitsByYear);
        App.ui.showLoading('در حال به‌روزرسانی وضعیت تخطی‌ها...');
        setTimeout(() => {
            const updatedData = App.importEngine.processAllCompliance(App.state.get('globalMonthlyData'), limitsByYear);
            App.state.set('globalMonthlyData', updatedData, { silent: true });
            App.ui.hideLoading();
            closeLevelForm(); // Corrected call
            renderTableForYear(currentEditing.year);
            alert('تغییرات با موفقیت ذخیره شد.');
        }, 50);
    }

    function handleTableClicks(event) {
        const target = event.target.closest('button.c-btn--icon');
        if (!target) return;
        const row = target.closest('tr');
        if (!row) return;
        const levelName = row.dataset.levelName;
        const currentYear = DOM.yearSelect.value;
        if (target.classList.contains('edit')) {
            openLevelForm(currentYear, levelName);
        }
        if (target.classList.contains('delete')) {
            if (confirm(`آیا از حذف سطح "${levelName}" برای سال ${currentYear} اطمینان دارید؟`)) {
                // TODO: Implement delete logic
                alert(`سطح "${levelName}" حذف خواهد شد.`);
            }
        }
    }

    function handleAddNewYear() {
        const newYear = prompt("لطفاً سال جدید را وارد کنید (مثال: 1405):");
        if (newYear && /^\d{4}$/.test(newYear)) {
            // TODO: Implement add new year logic
            alert(`سقف‌های سال ${newYear} ایجاد خواهد شد.`);
        } else if (newYear) {
            alert("فرمت سال وارد شده صحیح نیست.");
        }
    }

    App.limitsManager = {
        init: function() {
            cacheDOM();
            console.log('✅ Limits Manager Initialized! modal exists:', !!DOM.modal);

            if (!DOM.modal) return;

            DOM.closeBtn?.addEventListener('click', closeLimitsModal);
            DOM.yearSelect?.addEventListener('change', (e) => renderTableForYear(e.target.value));
            DOM.addNewLevelBtn?.addEventListener('click', () => {
                const y = DOM.yearSelect?.value;
                if (y) openLevelForm(y); else alert('لطفاً ابتدا یک سال انتخاب کنید.');
            });
            DOM.addNewLimitsYearBtn?.addEventListener('click', handleAddNewYear);

            DOM.tableTbody?.addEventListener('click', handleTableClicks);

            DOM.levelForm?.addEventListener('submit', handleFormSubmit);
            DOM.closeLevelFormBtn?.addEventListener('click', closeLevelForm);
            DOM.cancelLevelFormBtn?.addEventListener('click', closeLevelForm);
        },
        openModal: openLimitsModal,
        closeModal: closeLimitsModal
    };

})(window);