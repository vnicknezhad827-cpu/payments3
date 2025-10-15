// js/07_import-engine.js
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    // ========================================================================
    //                          COMPLIANCE ENGINE (نسخه نهایی و اصلاح شده)
    // ========================================================================

    function checkSingleRecordCompliance(employee, limitsByYear) {
    const compliance = {};
    if (!employee || !limitsByYear || Object.keys(limitsByYear).length === 0) {
        return compliance;
    }

    const employeeYear = Number(employee.year);
    const availableYears = Object.keys(limitsByYear).map(Number).sort((a, b) => b - a); // مرتب‌سازی نزولی

    if (availableYears.length === 0) {
        return compliance;
    }

    // --- ✅✅✅ منطق کاملاً جدید و قابل اطمینان برای Fallback ✅✅✅ ---
    let applicableYear = availableYears.find(year => year <= employeeYear);

    // اگر هیچ سالی کوچکتر یا مساوی سال کارمند پیدا نشد (مثلاً کارمند ۱۴۰۱ است و سقف‌ها از ۱۴۰۲ شروع می‌شوند)
    // از قدیمی‌ترین سقف موجود (کوچکترین سال در لیست سقف‌ها) به عنوان Fallback استفاده کن.
    if (!applicableYear) {
        applicableYear = availableYears[availableYears.length - 1]; // آخرین آیتم در لیست مرتب شده نزولی، کوچکترین سال است
    }
    // --- پایان منطق جدید ---
    
    const limitsForYear = limitsByYear[applicableYear];
    if (!limitsForYear) {
        return compliance;
    }

    const limits = limitsForYear[employee.level];
    if (!limits) {
        return compliance;
    }

    // ... (بقیه منطق مقایسه بدون تغییر باقی می‌ماند)
    if (limits.limit_base_30 && employee.base_pay_30 > limits.limit_base_30) {
        compliance.base_pay = { isViolated: true, limit: limits.limit_base_30, value: employee.base_pay_30, diff: employee.base_pay_30 - limits.limit_base_30 };
    }
    // ... (سایر if ها) ...
     if (limits.limit_allowance && employee.allowance_30 > limits.limit_allowance) {
        compliance.allowance = { isViolated: true, limit: limits.limit_allowance, value: employee.allowance_30, diff: employee.allowance_30 - limits.allowance };
    }
    if (limits.limit_bonus && employee.bonus > limits.limit_bonus) {
        compliance.bonus = { isViolated: true, limit: limits.limit_bonus, value: employee.bonus, diff: employee.bonus - limits.limit_bonus };
    }
    const overtimeLimit = employee.level?.includes("مدیرعامل") ? 125 : 105;
    if (employee.overtime_hours > overtimeLimit) {
        compliance.overtime = { isViolated: true, limit: overtimeLimit, value: employee.overtime_hours, diff: employee.overtime_hours - overtimeLimit };
    }
    if (limits.limit_net_no_mission && employee.net_30_no_mission > limits.limit_net_no_mission) {
        compliance.net_no_mission = { isViolated: true, limit: limits.limit_net_no_mission, value: employee.net_30_no_mission, diff: employee.net_30_no_mission - limits.limit_net_no_mission };
    }
    if (limits.limit_net_with_mission && employee.net_30_with_mission > limits.limit_net_with_mission) {
        compliance.net_with_mission = { isViolated: true, limit: limits.limit_net_with_mission, value: employee.net_30_with_mission, diff: employee.net_30_with_mission - limits.limit_net_with_mission };
    }

    return compliance;
}
    function processAllCompliance(salaryData, limitsByYear) {
        if (!salaryData || salaryData.length === 0) return [];
        return salaryData.map(employee => {
            employee.compliance = checkSingleRecordCompliance(employee, limitsByYear);
            return employee;
        });
    }

    // ========================================================================
    //                          MAPPING & IMPORT ENGINE
    // ========================================================================

    function _buildMappingUI() {
        const currentFileHeaders = App.state.get('currentFileHeaders');

        document.getElementById('yearSelect').value = App.utils.getCurrentShamsiYear();
        document.getElementById('monthSelect').innerHTML = Object.keys(App.utils.monthsMap).map(m => `<option value="${m}">${m}</option>`).join('');

        const excelPool = document.getElementById('excelHeadersPool');
        const systemFieldsContainer = document.getElementById('systemFieldsContainer');
        excelPool.innerHTML = '';
        systemFieldsContainer.innerHTML = '';

        currentFileHeaders.forEach(header => {
            const headerItem = document.createElement('div');
            headerItem.className = 'dnd-header-item';
            headerItem.dataset.header = header;
            headerItem.textContent = header;
            excelPool.appendChild(headerItem);
        });

        const groupedFields = Object.entries(App.utils.SYSTEM_FIELDS).reduce((acc, [key, val]) => {
            (acc[val.group] = acc[val.group] || []).push({ key, ...val });
            return acc;
        }, {});

        for (const groupName in groupedFields) {
            const groupTitle = document.createElement('h4');
            groupTitle.className = 'dnd-group-title';
            groupTitle.textContent = groupName;
            systemFieldsContainer.appendChild(groupTitle);

            const groupContainer = document.createElement('div');
            groupContainer.className = 'dnd-system-field-group';
            groupedFields[groupName].forEach(({ key, label, required, multiple }) => {
                const fieldEl = document.createElement('div');
                fieldEl.className = 'dnd-system-field';
                fieldEl.innerHTML = `<div class="dnd-system-field-header ${required ? 'required' : ''}">${label}</div><div class="dnd-dropzone" id="dropzone-${key}" data-system-field="${key}" data-multiple="${multiple}"></div>`;
                groupContainer.appendChild(fieldEl);
            });
            systemFieldsContainer.appendChild(groupContainer);
        }
        _initializeSortable();
        _updateBasePayCheckboxes();
        _updateDropzoneVisuals();
        _validateMappings();
    }

    function _initializeSortable() {
        const excelPool = document.getElementById('excelHeadersPool');
        const allLists = [excelPool, ...document.querySelectorAll('.dnd-dropzone')];
        allLists.forEach(list => {
            if (!list) return;
            new Sortable(list, {
                group: 'shared', animation: 150,
                onAdd: (evt) => {
                    const item = evt.item, toList = evt.to;
                    item.classList.add('dropped');
                    if (toList.dataset.multiple === 'false' && toList.children.length > 1) {
                        const firstItem = toList.children[0] === item ? toList.children[1] : toList.children[0];
                        excelPool.appendChild(firstItem);
                        firstItem.classList.remove('dropped');
                        const opt = firstItem.querySelector('.base-pay-31-option');
                        if (opt) opt.remove();
                    }
                    if (toList.dataset.systemField === 'base_pay') _addBasePayOption(item);
                    _updateBasePayCheckboxes(); _updateDropzoneVisuals(); _validateMappings();
                },
                onRemove: (evt) => {
                    evt.item.classList.remove('dropped');
                    if (evt.from.dataset.systemField === 'base_pay') {
                        const opt = evt.item.querySelector('.base-pay-31-option');
                        if (opt) opt.remove();
                    }
                    _updateDropzoneVisuals(); _validateMappings();
                },
            });
        });
    }

    function _addBasePayOption(itemEl) {
        if (!itemEl.querySelector('.base-pay-31-option')) {
            itemEl.insertAdjacentHTML('beforeend', `<label class="base-pay-31-option" title=""><input type="checkbox" class="base-pay-31-day-cb"><span>مبنای ۳۱ روزه</span></label>`);
        }
    }

    function _updateBasePayCheckboxes() {
        const month = document.getElementById('monthSelect').value;
        const isFirstHalf = (App.utils.monthsMap[month] || 0) <= 6;
        document.querySelectorAll('#dropzone-base_pay .dnd-header-item').forEach(item => {
            const option = item.querySelector('.base-pay-31-option');
            if (!option) return;
            const cb = option.querySelector('input.base-pay-31-day-cb');
            cb.disabled = !isFirstHalf;
            option.title = isFirstHalf ? '' : 'این گزینه فقط برای ۶ ماه اول سال کاربرد دارد.';
            option.style.cursor = isFirstHalf ? 'pointer' : 'not-allowed';
            option.style.opacity = isFirstHalf ? '1' : '0.6';
            if (!isFirstHalf) cb.checked = false;
        });
    }

    function _updateDropzoneVisuals() {
        document.querySelectorAll('.dnd-dropzone').forEach(dz => dz.classList.toggle('empty-dropzone', dz.children.length === 0));
    }

    function _validateMappings() {
        let allRequiredMet = true;
        for (const key in App.utils.SYSTEM_FIELDS) {
            if (App.utils.SYSTEM_FIELDS[key].required) {
                const dropzone = document.getElementById(`dropzone-${key}`);
                if (!dropzone || dropzone.children.length === 0) {
                    allRequiredMet = false; break;
                }
            }
        }
        document.getElementById('processMappingBtn').disabled = !allRequiredMet;
    }

    function _applyMappingAndCalculate(rows, map, context) {
        const isFirstHalf = App.utils.monthsMap[context.month] <= 6;
        return rows.map(row => {
            const record = { ...context, raw_inputs: {}, calculated_values: {} };
            Object.keys(App.utils.SYSTEM_FIELDS).forEach(key => record.raw_inputs[key] = 0);
            
            let fname = '', lname = '', semat = '', level = '', company = '';
            let base_pay_actual = 0;
            
            for (const excelHeader in map) {
                const mapping = map[excelHeader];
                const sysKey = mapping.value;
                const rawValue = row[excelHeader];

                if (sysKey === 'company') { company = rawValue ? String(rawValue).trim() : ''; continue; }
                if (sysKey === 'fname') { fname = rawValue; continue; }
                if (sysKey === 'lname') { lname = rawValue; continue; }
                if (sysKey === 'semat') { semat = rawValue; continue; }
                if (sysKey === 'level') { level = rawValue; continue; }

                let value = App.utils.getNumber(rawValue);
                if (sysKey === 'base_pay') base_pay_actual += value;
                if (sysKey === 'base_pay' && mapping.is31Day && isFirstHalf) value = (value / 31) * 30;
                if (record.raw_inputs.hasOwnProperty(sysKey)) record.raw_inputs[sysKey] += value;
            }

            if (map['__MANUAL_LEVEL__'] && map['__MANUAL_LEVEL__'].manualValue) {
                level = map['__MANUAL_LEVEL__'].manualValue;
            }
            
            if (!fname || !lname || !company) return null;

            const { raw_inputs: raw, calculated_values: calc } = record;
            calc.total_statutory_benefits_actual = raw.housing + raw.children + raw.worker_bonus + raw.seniority + raw.marital;
            calc.subtotal_statutory_pay_actual = base_pay_actual + calc.total_statutory_benefits_actual;
            calc.gross_no_mission = calc.subtotal_statutory_pay_actual + raw.overtime + raw.shift_pay + raw.bonus + raw.transportation + raw.food_allowance + raw.other_payment;
            calc.gross_with_mission = calc.gross_no_mission + raw.mission;
            calc.subtotal_statutory_pay_30_equivalent = raw.base_pay + calc.total_statutory_benefits_actual;
            calc.gross_30_no_mission = calc.subtotal_statutory_pay_30_equivalent + raw.overtime + raw.shift_pay + raw.bonus + raw.transportation + raw.food_allowance + raw.other_payment;
            calc.gross_30_with_mission = calc.gross_30_no_mission + raw.mission;
            const total_deductions = raw.deduction_insurance + raw.deduction_tax + raw.other_deduction;
            calc.net_no_mission = calc.gross_no_mission - total_deductions;
            calc.net_with_mission = calc.gross_with_mission - total_deductions;
            const base_pay_diff = raw.base_pay - base_pay_actual;
            calc.net_30_no_mission = calc.net_no_mission + base_pay_diff;
            calc.net_30_with_mission = calc.net_with_mission + base_pay_diff;
            const finalRecord = {
                year: parseInt(record.year, 10), month: record.month, 
                company, 
                fname, lname, semat, level,
                base_pay_30: raw.base_pay,
                base_pay_actual: base_pay_actual,
                allowance_30: calc.subtotal_statutory_pay_30_equivalent,
                allowance_actual: calc.subtotal_statutory_pay_actual,
                bonus: raw.bonus,
                overtime_amount: raw.overtime,
                gross_no_mission: calc.gross_no_mission,
                gross_with_mission: calc.gross_with_mission,
                net_no_mission: calc.net_no_mission,
                net_with_mission: calc.net_with_mission,
                net_30_no_mission: calc.net_30_no_mission,
                net_30_with_mission: calc.net_30_with_mission
            };

            finalRecord.key = `${App.utils.normalizeText(finalRecord.company)}-${App.utils.normalizeText(fname)}-${App.utils.normalizeText(lname)}`;
            finalRecord.uniqueRecordId = `${finalRecord.key}-${record.year}-${App.utils.monthsMap[record.month]}`;
            finalRecord.overtime_hours = finalRecord.base_pay_30 > 0 ? Math.round(finalRecord.overtime_amount / ((finalRecord.base_pay_30 / 192) * 1.4)) : 0;

            return finalRecord;
        }).filter(Boolean);
    }

    // ========================================================================
    //                          PUBLIC API
    // ========================================================================
    
    App.importEngine = {
        checkSingleRecordCompliance: checkSingleRecordCompliance,
        processAllCompliance: processAllCompliance,
        
        openMappingModal: function(event) {
            const currentFileType = event.target.id === 'salaryFileInput' ? 'salary' : 'adhoc';
            App.state.set('currentFileType', currentFileType);
            const file = event.target.files[0];
            if (!file) return;
            App.state.set('currentFile', file);
            App.ui.showLoading('در حال خواندن فایل اکسل...');
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array', sheetRows: 1 });
                    const firstSheetName = workbook.SheetNames[0];
                    const headers = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], { header: 1 })[0] || [];
                    App.state.set('currentFileHeaders', headers.filter(h => h && h.toString().trim() !== ''));
                    if (App.state.get('currentFileHeaders').length === 0) throw new Error("فایل اکسل خالی است یا هدر معتبری یافت نشد.");
                    _buildMappingUI();
                    document.getElementById('mappingModal').classList.add('is-open');
                } catch (error) {
                    alert(`خطا در خواندن فایل اکسل: ${error.message}`);
                } finally {
                    App.ui.hideLoading();
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        },
        
        closeMappingModal: function() {
            document.getElementById('mappingModal').classList.remove('is-open');
            App.state.set('currentFile', null);
            App.state.set('currentFileHeaders', []);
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
                    alert(`شرکت "${trimmed}" با موفقیت اضافه شد.`);
                } else {
                    alert("این شرکت از قبل وجود دارد.");
                }
            }
        },
        
        loadMappingProfile: function() {
            // Placeholder for future use
        },
        
        processAndImport: async function() {
            const context = {
                year: document.getElementById('yearSelect')?.value,
                month: document.getElementById('monthSelect')?.value,
            };
            if (!context.year || !context.month) {
                return alert("لطفا سال و ماه را مشخص کنید.");
            }
            const userMap = {};
            document.querySelectorAll('.dnd-dropzone .dnd-header-item').forEach(item => {
                userMap[item.dataset.header] = {
                    value: item.closest('.dnd-dropzone').dataset.systemField,
                    is31Day: item.querySelector('.base-pay-31-day-cb')?.checked || false
                };
            });
            App.ui.showLoading('در حال پردازش داده‌ها...');
            try {
                const currentFile = App.state.get('currentFile');
                const data = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = e => {
                        try {
                            const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                            resolve(XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]));
                        } catch (err) { reject(err); }
                    };
                    reader.onerror = err => reject(err);
                    reader.readAsArrayBuffer(currentFile);
                });

                const processedData = _applyMappingAndCalculate(data, userMap, context);

                const existingCompanies = new Set(App.state.get('companyList'));
                const newCompanies = new Set(processedData.map(r => r.company).filter(c => c && !existingCompanies.has(c)));

                if (newCompanies.size > 0) {
                    const confirmed = confirm(`شرکت(های) جدید زیر در فایل یافت شد:\n\n- ${Array.from(newCompanies).join('\n- ')}\n\nآیا مایلید به لیست شرکت‌های سیستم اضافه شوند؟`);
                    if (confirmed) {
                        let companyList = App.state.get('companyList');
                        companyList.push(...newCompanies);
                        companyList.sort();
                        App.state.set('companyList', companyList);
                    }
                }

                const currentFileType = App.state.get('currentFileType');
                const targetData = currentFileType === 'salary' ? App.state.get('globalMonthlyData') : App.state.get('globalAdHocData');
                const existingRecordMap = new Map(targetData.map(r => [r.uniqueRecordId, r]));
                let newRecords = [], conflicts = [];
                for (const newRecord of processedData) {
                    if (existingRecordMap.has(newRecord.uniqueRecordId)) {
                        conflicts.push({ old: existingRecordMap.get(newRecord.uniqueRecordId), new: newRecord, resolution: null });
                    } else { newRecords.push(newRecord); }
                }

                App.state.set('conflictList', conflicts);
                this.closeMappingModal();

                if (conflicts.length > 0) {
                    this.openConflictModal(newRecords);
                } else {
                    if (currentFileType === 'salary') {
                        const finalData = this.processAllCompliance([...targetData, ...newRecords], App.state.get('limitsByYear'));
                        App.state.set('globalMonthlyData', finalData);
                    } else {
                        App.state.set('globalAdHocData', [...targetData, ...newRecords]);
                    }
                    App.state.saveDataToStorage();
                    App.dossier.buildEmployeeProfiles();
                    alert(`پردازش موفق بود.\n- ${newRecords.length} رکورد جدید اضافه شد.\n- 0 تداخل یافت شد.`);
                    App.main.initializeApp(true);
                }
            } catch (error) {
                alert("خطا در پردازش فایل: " + error.message);
            } finally {
                App.ui.hideLoading();
            }
        },
        
        openConflictModal: function(newRecords) {
            const modal = document.getElementById('conflictModal');
            const container = document.getElementById('conflictListContainer');
            const counter = document.getElementById('conflictCounter');
            const conflictList = App.state.get('conflictList');
            modal.dataset.newRecords = JSON.stringify(newRecords);
            container.innerHTML = '';
            counter.textContent = `${conflictList.length} تداخل یافت شد`;
            const fieldsToCompare = { base_pay_actual: 'حقوق پایه', allowance_actual: 'مزایا', bonus: 'کارانه', net_no_mission: 'خالص (بدون ماموریت)' };
            conflictList.forEach((conflict, index) => {
                const item = document.createElement('div');
                item.className = 'conflict-item';
                item.id = `conflict-${index}`;
                const renderVersion = (version, title) => {
                    let html = `<h6>${title}</h6><ul>`;
                    for (const key in fieldsToCompare) {
                        html += `<li><span class="key">${fieldsToCompare[key]}:</span> <span class="value">${App.utils.formatPersianNumber(version[key])}</span></li>`;
                    }
                    return html + '</ul>';
                };
                item.innerHTML = `<div class="conflict-item-header"><h5>${conflict.new.fname} ${conflict.new.lname} - ${conflict.new.month} ${conflict.new.year}</h5><div class="resolution-status" id="status-${index}">تصمیم گرفته نشده</div></div><div class="conflict-item-body"><div class="conflict-version">${renderVersion(conflict.old, 'نسخه قدیمی')}</div><div class="conflict-version">${renderVersion(conflict.new, 'نسخه جدید')}</div></div><div class="conflict-item-footer"><button class="btn-secondary" onclick="App.importEngine.resolveConflict(${index}, 'keep')">نگه داشتن قدیمی</button><button class="btn-warning" onclick="App.importEngine.resolveConflict(${index}, 'replace')">جایگزینی با جدید</button></div>`;
                container.appendChild(item);
            });
            modal.classList.add('is-open');
        },
        
        resolveConflict: function(index, resolution) {
            const conflictList = App.state.get('conflictList');
            if (!conflictList[index]) return;
            conflictList[index].resolution = resolution;
            const statusEl = document.getElementById(`status-${index}`);
            const itemEl = document.getElementById(`conflict-${index}`);
            if (statusEl && itemEl) {
                statusEl.textContent = resolution === 'keep' ? 'نسخه قدیمی نگه داشته شد' : 'با نسخه جدید جایگزین می‌شود';
                statusEl.className = `resolution-status status-${resolution === 'keep' ? 'kept' : 'replaced'}`;
                itemEl.style.borderColor = `var(--${resolution === 'keep' ? 'success' : 'warning'}-color)`;
            }
        },
        
        resolveAllConflicts: function(resolution) {
            const conflictList = App.state.get('conflictList');
            conflictList.forEach((_, index) => this.resolveConflict(index, resolution));
        },
        
        finishConflictResolution: function() {
            App.ui.showLoading('در حال اعمال تغییرات...');
            setTimeout(() => {
                let replaced = 0, kept = 0;
                const modal = document.getElementById('conflictModal');
                const newRecords = JSON.parse(modal?.dataset.newRecords || '[]');
                const recordsToReplace = new Map();
                const conflictList = App.state.get('conflictList');
                conflictList.forEach(c => {
                    if (c.resolution === 'replace') {
                        recordsToReplace.set(c.old.uniqueRecordId, c.new);
                        replaced++;
                    } else if(c.resolution === 'keep') { kept++; }
                });
                const currentFileType = App.state.get('currentFileType');
                let targetData = currentFileType === 'salary' ? App.state.get('globalMonthlyData') : App.state.get('globalAdHocData');
                let updatedData = targetData.filter(r => !recordsToReplace.has(r.uniqueRecordId));
                updatedData.push(...newRecords, ...Array.from(recordsToReplace.values()));

                if (currentFileType === 'salary') {
                    const finalData = App.importEngine.processAllCompliance(updatedData, App.state.get('limitsByYear'));
                    App.state.set('globalMonthlyData', finalData);
                } else {
                    App.state.set('globalAdHocData', updatedData);
                }
                
                App.state.saveDataToStorage();
                App.dossier.buildEmployeeProfiles();
                modal.classList.remove('is-open');
                alert(`عملیات موفق بود.\n- ${newRecords.length} رکورد جدید اضافه شد.\n- ${replaced} رکورد جایگزین شد.\n- ${kept} رکورد قدیمی حفظ شد.`);
                App.main.initializeApp(true);
                App.ui.hideLoading();
            }, 50);
        },
        
        handleJsonFile: function(e) {
            const file = e.target.files[0];
            if (!file) return;
            App.ui.showLoading('در حال وارد کردن داده...');
            const reader = new FileReader();
            reader.onload = (ev) => {
                setTimeout(() => {
                    try {
                        const imported = JSON.parse(ev.target.result);
                        if (imported.payrollData && imported.payrollLimits && imported.companyList) {
                            const finalPayrollData = App.importEngine.processAllCompliance(imported.payrollData, imported.payrollLimits);
                            App.state.set('globalMonthlyData', finalPayrollData);
                            App.state.set('globalAdHocData', imported.adHocData || []);
                            App.state.set('limitsByYear', imported.payrollLimits);
                            App.state.set('companyList', imported.companyList);
                            App.state.set('paymentTypes', imported.paymentTypes || []);
                            App.state.set('mappingProfiles', imported.mappingProfiles || {});
                            App.state.saveDataToStorage();
                            alert("داده‌ها با موفقیت وارد شد.");
                            App.main.initializeApp(true);
                        } else {
                            throw new Error("ساختار فایل .json معتبر نیست.");
                        }
                    } catch (error) {
                        alert("خطا در ورود داده: " + error.message);
                    } finally {
                        App.ui.hideLoading();
                        e.target.value = '';
                    }
                }, 50);
            };
            reader.readAsText(file);
        },
        
        handleLimitsFile: function(e) {
            const file = e.target.files[0];
            if (!file) return;
            App.ui.showLoading('در حال پردازش فایل سقف‌ها...');
            const reader = new FileReader();
            reader.onload = (ev) => {
                setTimeout(() => {
                    try {
                        const workbook = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
                        if (!workbook.Sheets.limits) throw new Error("فایل اکسل باید شامل شیت 'limits' باشد.");
                        const limitsDataRaw = XLSX.utils.sheet_to_json(workbook.Sheets["limits"]);
                        if (limitsDataRaw.length === 0) throw new Error("شیت 'limits' خالی است.");
                        
                        // ⚠️⚠️⚠️ منطق قدیمی بارگذاری سقف‌ها باید حذف یا غیرفعال شود ⚠️⚠️⚠️
                        // چون ما دیگر از این روش استفاده نخواهیم کرد.
                        // فعلا فقط یک هشدار نمایش می‌دهیم.
                        alert("ویژگی بارگذاری سقف‌ها از طریق فایل اکسل غیرفعال شده است. لطفاً از بخش 'مدیریت ساختار سطوح و سقف‌ها' استفاده کنید.");
                        
                    } catch (error) {
                        alert("خطا در پردازش فایل سقف‌ها: " + error.message);
                    } finally {
                        App.ui.hideLoading();
                        e.target.value = '';
                    }
                }, 50);
            };
            reader.readAsArrayBuffer(file);
        },
        
        exportData: function() {
            if (App.state.get('globalMonthlyData').length === 0 && App.state.get('globalAdHocData').length === 0) return alert("هیچ داده‌ای برای خروجی گرفتن وجود ندارد.");
            App.ui.showLoading('در حال آماده‌سازی خروجی...');
            setTimeout(() => {
                const dataToExport = {
                    payrollData: App.state.get('globalMonthlyData'), 
                    adHocData: App.state.get('globalAdHocData'),
                    payrollLimits: App.state.get('limitsByYear'), 
                    companyList: App.state.get('companyList'),
                    paymentTypes: App.state.get('paymentTypes'), 
                    mappingProfiles: App.state.get('mappingProfiles')
                };
                const dataStr = JSON.stringify(dataToExport, null, 2);
                const link = document.createElement('a');
                link.href = URL.createObjectURL(new Blob([dataStr], { type: 'application/json' }));
                link.download = `payroll_data_backup_${new Date().toISOString().slice(0, 10)}.json`;
                link.click();
                URL.revokeObjectURL(link.href);
                App.ui.hideLoading();
            }, 50);
        }
    };

    w.App.importEngine.resolveConflict = App.importEngine.resolveConflict;

})(window);