// js/06_adhoc-handler.js
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    App.adhoc = {
        populateFilters: function() {
            const data = App.state.get('globalAdHocData');
            const populate = (selectId, options) => {
                const select = document.getElementById(selectId);
                if (!select) return;
                const currentValue = select.value;
                select.innerHTML = '<option value="">همه</option>';
                for (const opt of options) {
                    if (opt) select.innerHTML += `<option value="${opt}">${opt}</option>`;
                }
                if (Array.from(select.options).some(o => o.value === currentValue)) {
                    select.value = currentValue;
                }
            };
            populate('filterAdHocCompany', [...new Set(data.map(item => item.company))].sort());
            populate('filterAdHocType', [...new Set(data.map(item => item.payment_type))].sort());
            populate('filterAdHocMonth', Object.keys(App.utils.monthsMap).sort((a, b) => App.utils.monthsMap[a] - App.utils.monthsMap[b]));
            populate('filterAdHocYear', [...new Set(data.map(item => item.year))].sort((a, b) => b - a));
        },

        applyFilters: function() {
            let filteredData = [...App.state.get('globalAdHocData')];
            const lnameFilter = document.getElementById('filterAdHocLname')?.value.trim().toLowerCase() || '';
            const companyFilter = document.getElementById('filterAdHocCompany')?.value || '';
            const typeFilter = document.getElementById('filterAdHocType')?.value || '';
            const monthFilter = document.getElementById('filterAdHocMonth')?.value || '';
            const yearFilter = document.getElementById('filterAdHocYear')?.value || '';

            if (lnameFilter) filteredData = filteredData.filter(emp => emp.lname && App.utils.normalizeText(emp.lname).includes(lnameFilter));
            if (companyFilter) filteredData = filteredData.filter(emp => emp.company === companyFilter);
            if (typeFilter) filteredData = filteredData.filter(emp => emp.payment_type === typeFilter);
            if (monthFilter) filteredData = filteredData.filter(emp => emp.month === monthFilter);
            if (yearFilter) filteredData = filteredData.filter(emp => emp.year === parseInt(yearFilter, 10));

            App.state.set('currentFilteredAdHocData', filteredData);
            this._sortAndRender();
        },

        _sortAndRender: function() {
            const currentFilteredAdHocData = App.state.get('currentFilteredAdHocData');
            const currentAdHocSort = App.state.get('currentAdHocSort');
            let dataToSort = [...currentFilteredAdHocData];

            if (currentAdHocSort.key) {
                const { key, direction } = currentAdHocSort;
                dataToSort.sort((a, b) => {
                    let valA = a[key], valB = b[key];
                    if (key === 'month') {
                        valA = App.utils.monthsMap[valA] || 0;
                        valB = App.utils.monthsMap[valB] || 0;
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
            App.ui.updateAdHocSortIndicators();
            this._renderTable(dataToSort);
        },

        _renderTable: function(dataToRender) {
            const tbody = document.querySelector("#adhocTable tbody");
            const recordCountSpan = document.getElementById('adhocRecordCount');
            if (!tbody || !recordCountSpan) return;

            const globalAdHocData = App.state.get('globalAdHocData');
            tbody.innerHTML = "";
            recordCountSpan.textContent = `(نمایش ${dataToRender.length.toLocaleString("fa-IR")} از ${globalAdHocData.length.toLocaleString("fa-IR")} رکورد)`;

            const fragment = document.createDocumentFragment();
            for (const payment of dataToRender) {
                const tr = document.createElement("tr");
                const noteKey = `note_adhoc_${payment.key}_${payment.year}_${App.utils.monthsMap[payment.month]}`;
                const noteText = localStorage.getItem(noteKey);
                tr.innerHTML = `
                    <td class="sticky-col-1">${payment.year}</td>
                    <td class="sticky-col-2">${payment.month}</td>
                    <td class="sticky-col-3">${payment.company}</td>
                    <td class="sticky-col-4">${payment.fname}</td>
                    <td class="sticky-col-5"><a href="#" class="dossier-link" data-employee-key="${payment.key}" style="color: #667EEA; font-weight: 600;">${payment.lname}</a></td>
                    <td>${payment.payment_type}</td>
                    <td class="amount">${App.utils.formatPersianNumber(payment.amount)}</td>
                    <td><span class="note-icon" data-note-key="${noteKey}" title="${noteText || 'ثبت یادداشت'}">${noteText ? App.utils.iconComment : App.utils.iconPencil}</span></td>
                    <td><button class="btn-delete-adhoc" data-id="${payment.id}">حذف</button></td>`;
                fragment.appendChild(tr);
            }
            tbody.appendChild(fragment);
        },

        sortBy: function(key) {
            const currentAdHocSort = App.state.get('currentAdHocSort');
            if (currentAdHocSort.key === key) {
                currentAdHocSort.direction = currentAdHocSort.direction === 'asc' ? 'desc' : 'asc';
            } else {
                currentAdHocSort.key = key;
                currentAdHocSort.direction = 'asc';
            }
            App.state.set('currentAdHocSort', currentAdHocSort);
            this._sortAndRender();
        },

        resetFilters: function() {
            const elements = ['filterAdHocLname', 'filterAdHocCompany', 'filterAdHocType', 'filterAdHocMonth', 'filterAdHocYear'];
            elements.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            App.state.set('currentAdHocSort', { key: null, direction: 'asc' });
            this.applyFilters();
        },

        deletePayment: function(id) {
            let globalAdHocData = App.state.get('globalAdHocData');
            globalAdHocData = globalAdHocData.filter(p => p.id !== id);
            App.state.set('globalAdHocData', globalAdHocData);
            App.state.saveDataToStorage();
            App.dossier.buildEmployeeProfiles();
            this.applyFilters();
            alert('پرداخت موردی با موفقیت حذف شد.');
        },

        openSingleModal: function() {
            const companyList = App.state.get('companyList');
            const paymentTypes = App.state.get('paymentTypes');
            const companySelect = document.getElementById('adhocCompanySelect');
            companySelect.innerHTML = '<option value="">انتخاب کنید...</option>';
            companyList.forEach(c => companySelect.innerHTML += `<option value="${c}">${c}</option>`);

            document.getElementById('adhocMonthSelect').innerHTML = Object.keys(App.utils.monthsMap).map(m => `<option value="${m}">${m}</option>`).join('');
            document.getElementById('adhocYearSelect').value = App.utils.getCurrentShamsiYear();

            ['adhocFname', 'adhocLname', 'adhocDescription'].forEach(id => { document.getElementById(id).value = ''; });

            const amountInput = document.getElementById('adhocAmount');
            amountInput.value = '';
            App.ui.applyNumberFormatting(amountInput);

            const typeSelect = document.getElementById('adhocTypeSelect');
            typeSelect.innerHTML = '<option value="">انتخاب کنید...</option>';
            paymentTypes.forEach(type => typeSelect.innerHTML += `<option value="${type}">${type}</option>`);

            document.getElementById('singleAdHocModal').classList.add('is-open');
        },

        closeSingleModal: function() {
            document.getElementById('singleAdHocModal').classList.remove('is-open');
        },

        saveSinglePayment: function() {
            const fname = document.getElementById('adhocFname')?.value.trim();
            const lname = document.getElementById('adhocLname')?.value.trim();
            const company = document.getElementById('adhocCompanySelect')?.value;
            const paymentType = document.getElementById('adhocTypeSelect')?.value;
            const month = document.getElementById('adhocMonthSelect')?.value;
            const year = parseInt(document.getElementById('adhocYearSelect')?.value, 10);
            const amount = App.utils.parseNumberWithComma(document.getElementById('adhocAmount')?.value);
            const description = document.getElementById('adhocDescription')?.value.trim();

            if (!fname || !lname || !company || !paymentType || !month || !year || !amount) {
                return alert('لطفا تمام فیلدهای الزامی را پر کنید.');
            }
            if (amount <= 0) return alert('مبلغ باید بزرگتر از صفر باشد.');

            const newPayment = {
                id: Date.now().toString(), fname, lname, company,
                payment_type: paymentType, month, year, amount, description,
                key: `${App.utils.normalizeText(company)}-${App.utils.normalizeText(fname)}-${App.utils.normalizeText(lname)}`
            };

            const globalAdHocData = App.state.get('globalAdHocData');
            App.state.set('globalAdHocData', [...globalAdHocData, newPayment]);
            App.state.saveDataToStorage();
            App.dossier.buildEmployeeProfiles();

            this.closeSingleModal();
            this.populateFilters();
            this.applyFilters();

            alert('پرداخت موردی با موفقیت ثبت شد.');
        },

        addNewCompany: function() {
            const newName = prompt("لطفا نام شرکت جدید را وارد کنید:");
            if (newName && newName.trim()) {
                const trimmed = newName.trim();
                let companyList = App.state.get('companyList');
                if (!companyList.includes(trimmed)) {
                    companyList.push(trimmed);
                    companyList.sort();
                    App.state.set('companyList', companyList);
                    App.state.saveDataToStorage();
                    const companySelect = document.getElementById('adhocCompanySelect');
                    companySelect.innerHTML += `<option value="${trimmed}">${trimmed}</option>`;
                    companySelect.value = trimmed;
                } else {
                    alert("این شرکت از قبل وجود دارد.");
                }
            }
        },

        addNewPaymentType: function() {
            const newType = prompt("لطفا نوع پرداخت جدید را وارد کنید:");
            if (newType && newType.trim()) {
                const trimmed = newType.trim();
                let paymentTypes = App.state.get('paymentTypes');
                if (!paymentTypes.includes(trimmed)) {
                    paymentTypes.push(trimmed);
                    paymentTypes.sort();
                    App.state.set('paymentTypes', paymentTypes);
                    App.state.saveDataToStorage();
                    const typeSelect = document.getElementById('adhocTypeSelect');
                    typeSelect.innerHTML += `<option value="${trimmed}">${trimmed}</option>`;
                    typeSelect.value = trimmed;
                    this.populateFilters();
                } else {
                    alert("این نوع پرداخت از قبل وجود دارد.");
                }
            }
        }
    };
})(window);
