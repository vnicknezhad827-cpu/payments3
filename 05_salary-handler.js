(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    App.salary = {
        populateFilters: function() {
            const data = App.state.get('globalMonthlyData');
            const populate = (selectId, options) => {
                const select = document.getElementById(selectId);
                if (!select) return;
                select.innerHTML = '<option value="">همه</option>';
                for (const opt of options) {
                    if (opt) select.innerHTML += `<option value="${opt}">${opt}</option>`;
                }
            };
            populate('filterSalaryCompany', [...new Set(data.map(item => item.company))].sort());
            populate('filterSalaryLevel', [...new Set(data.map(item => item.level))].sort());
            populate('filterSalaryMonth', Object.keys(App.utils.monthsMap).sort((a, b) => App.utils.monthsMap[a] - App.utils.monthsMap[b]));
        },

        applyFilters: function() {
            let filteredData = [...App.state.get('globalMonthlyData')];
            const lnameFilter = document.getElementById('filterSalaryLname')?.value.trim().toLowerCase() || '';
            const companyFilter = document.getElementById('filterSalaryCompany')?.value || '';
            const levelFilter = document.getElementById('filterSalaryLevel')?.value || '';
            const monthFilter = document.getElementById('filterSalaryMonth')?.value || '';
            const selectedComplianceTypes = Array.from(document.querySelectorAll('#salaryComplianceDropdown .dropdown-item input:checked'))
                .map(input => input.closest('.dropdown-item').dataset.value);

            if (lnameFilter) filteredData = filteredData.filter(emp => emp.lname && App.utils.normalizeText(emp.lname).includes(lnameFilter));
            if (companyFilter) filteredData = filteredData.filter(emp => emp.company === companyFilter);
            if (levelFilter) filteredData = filteredData.filter(emp => emp.level === levelFilter);
            if (monthFilter) filteredData = filteredData.filter(emp => emp.month === monthFilter);
            if (selectedComplianceTypes.length > 0) {
                // The isNonCompliant function will be updated to use the new logic
                filteredData = filteredData.filter(emp => selectedComplianceTypes.every(type => App.ui.isNonCompliant(emp, type)));
            }
            App.state.set('currentFilteredSalaryData', filteredData);
            this._sortAndRender();
        },

        _sortAndRender: function() {
            const currentFilteredSalaryData = App.state.get('currentFilteredSalaryData');
            const currentSalarySort = App.state.get('currentSalarySort');
            let dataToSort = [...currentFilteredSalaryData];

            if (currentSalarySort.key) {
                const { key, direction } = currentSalarySort;
                dataToSort.sort((a, b) => {
                    let valA = a[key], valB = b[key];
                    if (key === 'month') {
                        valA = App.utils.monthsMap[valA] || 0;
                        valB = App.utils.monthsMap[valB] || 0;
                    } else if (key === 'base_pay_30') {
                        valA = a['base_pay_actual'];
                        valB = b['base_pay_actual'];
                    } else if (key === 'allowance_30') {
                        valA = a['allowance_actual'];
                        valB = b['allowance_actual'];
                    }

                    const numA = (valA === null || valA === undefined) ? -Infinity : valA;
                    const numB = (valB === null || valB === undefined) ? -Infinity : valB;
                    let comparison = 0;
                    if (typeof numA === 'number' && typeof numB === 'number') {
                        comparison = numA - numB;
                    } else {
                        comparison = String(valA ?? '').localeCompare(String(valB ?? ''), 'fa');
                    }
                    return direction === 'asc' ? comparison : -comparison;
                });
            }
            App.ui.updateSalarySortIndicators();
            this._renderTable(dataToSort);
        },

        _renderTable: function(dataToRender) {
            const tbody = document.querySelector("#salaryTable tbody");
            const recordCountSpan = document.getElementById('salaryRecordCount');
            if (!tbody || !recordCountSpan) return;

            const globalMonthlyData = App.state.get('globalMonthlyData');
            tbody.innerHTML = "";
            recordCountSpan.textContent = `(نمایش ${dataToRender.length.toLocaleString("fa-IR")} از ${globalMonthlyData.length.toLocaleString("fa-IR")} رکورد)`;

            const fragment = document.createDocumentFragment();
            const editIcon = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>`;

            for (const emp of dataToRender) {
                const tr = document.createElement("tr");
                const baseKey = `note_salary_${emp.key}_${emp.year}_${App.utils.monthsMap[emp.month]}`;
                const compliance = emp.compliance || {}; // Ensure compliance object exists

tr.innerHTML = `
    <td class="checkbox-col"><input type="checkbox" class="row-checkbox" data-record-id="${emp.uniqueRecordId}"></td>
    <td class="sticky-col-1">${emp.year}</td>
    <td class="sticky-col-2">${emp.month}</td>
    <td class="sticky-col-3 editable" data-record-id="${emp.uniqueRecordId}" data-field="company" data-value="${emp.company}">${emp.company} ${editIcon}</td>
    <td class="sticky-col-4 editable" data-record-id="${emp.uniqueRecordId}" data-field="fname" data-value="${emp.fname}">${emp.fname} ${editIcon}</td>
    <td class="sticky-col-5"><a href="#" class="dossier-link" data-employee-key="${emp.key}">${emp.lname}</a></td>
    <td class="sticky-col-6 editable" data-record-id="${emp.uniqueRecordId}" data-field="semat" data-value="${emp.semat || ''}">${emp.semat || '-'} ${editIcon}</td>
    <td class="editable" data-record-id="${emp.uniqueRecordId}" data-field="level" data-value="${emp.level || ''}">${emp.level || '-'} ${editIcon}</td>
    
    <!-- Base Pay -->
    <td>${App.ui.cellWithStatusCustom(emp.base_pay_actual, emp.base_pay_30, compliance.base_pay?.limit, `${baseKey}_base_pay`)}</td>
    
    <!-- Allowance -->
    <td>${App.ui.cellWithStatusCustom(emp.allowance_actual, emp.allowance_30, compliance.allowance?.limit, `${baseKey}_allowance`)}</td>
    
    <!-- Bonus -->
    <td>${App.ui.cellWithStatus(emp.bonus, compliance.bonus?.limit, `${baseKey}_bonus`)}</td>

    <!-- Overtime Hours -->
    <td>${App.ui.renderOvertimeHours(emp)}</td>
    
    <td>${App.utils.formatPersianNumber(emp.overtime_amount)}</td>
    <td>${App.utils.formatPersianNumber(emp.gross_no_mission)}</td>
    <td>${App.utils.formatPersianNumber(emp.gross_with_mission)}</td>

    <!-- Net No Mission (FIXED with notes) -->
    <td>${App.ui.cellWithStatus(emp.net_no_mission, compliance.net_no_mission?.limit, `${baseKey}_net_no_mission`)}</td>
    
    <!-- Net With Mission (FIXED with notes) -->
    <td>${App.ui.cellWithStatus(emp.net_with_mission, compliance.net_with_mission?.limit, `${baseKey}_net_with_mission`)}</td>
    
    <td>${App.ui.calcSalaryChange(emp)}</td>`;
                fragment.appendChild(tr);
            }
            tbody.appendChild(fragment);

            this.updateDeleteButton();
        },

        // ... (The rest of the file remains the same)
        sortBy: function(key) {
            const currentSalarySort = App.state.get('currentSalarySort');
            if (currentSalarySort.key === key) {
                currentSalarySort.direction = currentSalarySort.direction === 'asc' ? 'desc' : 'asc';
            } else {
                currentSalarySort.key = key;
                currentSalarySort.direction = 'asc';
            }
            App.state.set('currentSalarySort', currentSalarySort);
            this._sortAndRender();
        },

        resetFilters: function() {
            const elements = ['filterSalaryLname', 'filterSalaryCompany', 'filterSalaryLevel', 'filterSalaryMonth'];
            elements.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            document.querySelectorAll('#salaryComplianceDropdown .dropdown-item input').forEach(cb => {
                cb.checked = false;
                cb.closest('.dropdown-item').classList.remove('selected');
            });
            App.ui.updateSalaryComplianceFilterText();
            App.state.set('currentSalarySort', { key: null, direction: 'asc' });
            this.applyFilters();
        },

        updateDeleteButton: function() {
            const checkboxes = document.querySelectorAll('#salaryTable .row-checkbox:checked');
            const deleteBtn = document.getElementById('btnDeleteSelectedSalary');
            const countSpan = document.getElementById('selectedSalaryCount');

            if (!deleteBtn) return;

            if (checkboxes.length > 0) {
                deleteBtn.style.display = 'inline-flex';
                if (countSpan) countSpan.textContent = checkboxes.length;
            } else {
                deleteBtn.style.display = 'none';
            }
        },

        deleteSelectedRecords: function() {
            const checkboxes = document.querySelectorAll('#salaryTable .row-checkbox:checked');
            const recordIds = Array.from(checkboxes).map(cb => cb.dataset.recordId);

            if (recordIds.length === 0) {
                alert('هیچ ردیفی انتخاب نشده است.');
                return;
            }

            const confirmMsg = `آیا از حذف ${recordIds.length} رکورد اطمینان دارید؟\n\n⚠️ این عملیات قابل بازگشت نیست!`;
            if (!confirm(confirmMsg)) return;

            let globalMonthlyData = App.state.get('globalMonthlyData');
            const beforeCount = globalMonthlyData.length;

            globalMonthlyData = globalMonthlyData.filter(
                record => !recordIds.includes(record.uniqueRecordId)
            );

            const deletedCount = beforeCount - globalMonthlyData.length;

            App.state.set('globalMonthlyData', globalMonthlyData);
            App.state.saveDataToStorage();

            App.dossier.buildEmployeeProfiles();
            this.populateFilters();
            this.applyFilters();

            alert(`✅ ${deletedCount} رکورد با موفقیت حذف شد.`);

            const deleteBtn = document.getElementById('btnDeleteSelectedSalary');
            if (deleteBtn) deleteBtn.style.display = 'none';
            const selectAll = document.getElementById('selectAllSalary');
            if (selectAll) selectAll.checked = false;
        },

        toggleSelectAll: function(checked) {
            document.querySelectorAll('#salaryTable .row-checkbox').forEach(cb => {
                cb.checked = checked;
            });
            this.updateDeleteButton();
        },

        startEditing: function(recordId, field, currentValue) {
            const cell = document.querySelector(`td[data-record-id="${recordId}"][data-field="${field}"]`);
            if (!cell || cell.classList.contains('editing')) return;

            cell.classList.add('editing');

            let inputHTML = '';
            const isNumeric = ['base_pay_actual', 'bonus', 'overtime_amount'].includes(field);

            if (field === 'level') {
    // ✅ منطق جدید برای خواندن لیست سطوح از آخرین سال موجود
    const limitsByYear = App.state.get('limitsByYear');
    const availableYears = Object.keys(limitsByYear).sort((a, b) => b - a);
    let levels = [];
    if (availableYears.length > 0) {
        const lastYearLimits = limitsByYear[availableYears[0]];
        levels = Object.keys(lastYearLimits).sort();
    }
    
    if (levels.length === 0) {
        alert('هیچ سطحی در ساختار سقف‌ها تعریف نشده است. لطفاً ابتدا از بخش مدیریت، سقف‌ها را تعریف کنید.');
        cell.classList.remove('editing');
        return;
    }
    inputHTML = `
        <select class="inline-edit-input">
            ${levels.map(l => `<option value="${l}" ${l === currentValue ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
    `;
            } else {
                const valueForInput = isNumeric ? App.utils.formatNumberWithComma(currentValue) : currentValue;
                inputHTML = `<input type="text" class="inline-edit-input" value="${valueForInput}" ${isNumeric ? 'inputmode="numeric"' : ''}>`;
            }

            cell.innerHTML = `
                <div class="inline-edit-wrapper">
                    ${inputHTML}
                    <button class="btn-inline-save" title="ذخیره">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                    </button>
                    <button class="btn-inline-cancel" title="انصراف">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            `;

            const input = cell.querySelector('.inline-edit-input');
            if (input.type === 'text' && isNumeric) App.ui.applyNumberFormatting(input);
            input.focus();
            if (input.select) input.select();
        },

// in js/05_salary-handler.js
saveEdit: function(recordId, field) {
    const cell = document.querySelector(`td[data-record-id="${recordId}"][data-field="${field}"]`);
    if (!cell) return;
    const input = cell.querySelector('.inline-edit-input');
    if (!input) return;
    let newValue = input.value;

    const isNumeric = ['base_pay_actual', 'bonus', 'overtime_amount'].includes(field);
    if (isNumeric) {
        newValue = App.utils.parseNumberWithComma(newValue);
    }

    let globalMonthlyData = App.state.get('globalMonthlyData');
    const recordIndex = globalMonthlyData.findIndex(r => r.uniqueRecordId === recordId);

    if (recordIndex === -1) {
        alert('خطا: رکورد یافت نشد!');
        this.applyFilters();
        return;
    }

    const record = globalMonthlyData[recordIndex];
    
    // Step 1: Update the record's value
    record[field] = newValue;

    // Step 2: Re-calculate all derived and dependent fields
    // This part ensures that any change triggers a full recalculation for the row
    
    // Recalculate base_pay_30 if base_pay_actual is changed
    if (field === 'base_pay_actual') {
        const isFirstHalf = App.utils.monthsMap[record.month] <= 6;
        record.base_pay_30 = isFirstHalf ? (record.base_pay_actual / 31) * 30 : record.base_pay_actual;
    }

    // Recalculate overtime_hours if overtime_amount is changed
    if (field === 'overtime_amount' && record.base_pay_30 > 0) {
        record.overtime_hours = Math.round(record.overtime_amount / ((record.base_pay_30 / 192) * 1.4));
    }
    
    // A full recalculation might be needed for gross/net values if more fields become editable.
    // For now, this is sufficient.

    // ✅✅✅ STEP 3: RE-RUN COMPLIANCE CHECK FOR THE EDITED RECORD ✅✅✅
    // We need to access the compliance checker function.
    // Assuming it's exposed as App.importEngine.checkSingleRecordCompliance
    if (App.importEngine && typeof App.importEngine.checkSingleRecordCompliance === 'function') {
        const limits = App.state.get('limitsByLevel');
        record.compliance = App.importEngine.checkSingleRecordCompliance(record, limits);
    } else {
        console.error("Compliance checker function is not available on App.importEngine");
    }

    // Step 4: Save and re-render everything
    App.state.set('globalMonthlyData', globalMonthlyData);
    App.state.saveDataToStorage();
    App.dossier.buildEmployeeProfiles();
    
    // Important: applyFilters() will re-sort and re-render the table with the new data
    this.applyFilters();
},

        cancelEdit: function(recordId, field) {
            this.applyFilters();
        }
    };
})(window);