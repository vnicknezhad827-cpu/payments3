// js/03_ui.js
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    App.ui = {
        showLoading: function(message = 'در حال پردازش...') {
            const overlay = document.getElementById('loadingOverlay');
            if (overlay) {
                overlay.querySelector('p').textContent = message;
                overlay.style.display = 'flex';
            }
        },

        hideLoading: function() {
            const overlay = document.getElementById('loadingOverlay');
            if (overlay) overlay.style.display = 'none';
        },

        showTab: function(tabId) {
            document.querySelectorAll('.tab').forEach(div => div.style.display = 'none');
            document.getElementById('tab-' + tabId).style.display = 'block';
            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            document.getElementById('btn-' + tabId).classList.add('active');
        },

        applyNumberFormatting: function(input) {
            if (!input || input.dataset.formattingApplied) return;
            const format = () => {
                const cursorPosition = input.selectionStart;
                const oldValue = input.value;
                const formatted = App.utils.formatNumberWithComma(input.value);
                input.value = formatted;
                const newLength = formatted.length;
                const oldLength = oldValue.length;
                const diff = newLength - oldLength;
                if(document.activeElement === input) {
                    input.setSelectionRange(cursorPosition + diff, cursorPosition + diff);
                }
            };
            input.addEventListener('input', format);
            input.addEventListener('blur', () => { input.value = App.utils.formatNumberWithComma(input.value); });
            input.dataset.formattingApplied = 'true';
        },

isNonCompliant: function(emp, type) {
    // This function now simply reads the pre-calculated compliance state.
    // It's faster, more reliable, and consistent across the app.
    return emp.compliance && emp.compliance[type]?.isViolated === true;
},

        cellWithStatus: function(value, limit, noteKey) {
            if (value == null || isNaN(parseFloat(value))) return `<span>-</span>`;
            const rounded = Math.round(value);
            const isViolation = limit != null && limit !== undefined && rounded > limit;
            if (!isViolation) return `<span class='ok'>${App.utils.formatPersianNumber(rounded)}</span>`;
            const diff = Math.round(rounded - limit);
            const hasNote = noteKey && localStorage.getItem(noteKey);
            const noteHtml = `<span class="note-icon" data-note-key="${noteKey}" title="${hasNote ? localStorage.getItem(noteKey) : 'ثبت یادداشت'}">${hasNote ? App.utils.iconComment : App.utils.iconPencil}</span>`;
            return `<div style="display:flex; justify-content:center; align-items:center; gap: 4px;">${noteHtml}<span class='nok'>${App.utils.formatPersianNumber(rounded)}<span class='diff'>+${App.utils.formatPersianNumber(diff)}</span></span></div>`;
        },

        // ✅ تابع جدید - اینجا اضافه کنید
        cellWithStatusCustom: function(displayValue, compareValue, limit, noteKey) {
            if (displayValue == null || isNaN(parseFloat(displayValue))) return `<span>-</span>`;

            const displayRounded = Math.round(displayValue);
            const compareRounded = Math.round(compareValue);

            // مقایسه با compareValue انجام می‌شود، نه displayValue
            const isViolation = limit != null && limit !== undefined && compareRounded > limit;

            if (!isViolation) {
                return `<span class='ok'>${App.utils.formatPersianNumber(displayRounded)}</span>`;
            }

            // تفاوت را بر اساس compareValue محاسبه می‌کنیم
            const diff = Math.round(compareRounded - limit);
            const hasNote = noteKey && localStorage.getItem(noteKey);
            const noteHtml = `<span class="note-icon" data-note-key="${noteKey}" title="${hasNote ? localStorage.getItem(noteKey) : 'ثبت یادداشت'}">${hasNote ? App.utils.iconComment : App.utils.iconPencil}</span>`;

            return `<div style="display:flex; justify-content:center; align-items:center; gap: 4px;">
                ${noteHtml}
                <span class='nok'>${App.utils.formatPersianNumber(displayRounded)}
                    <span class='diff'>+${App.utils.formatPersianNumber(diff)}</span>
                </span>
            </div>`;
        },

        renderOvertimeHours: function(emp, includeNote = true) {
            const hours = emp.overtime_hours;
            if (hours == null) return "-";
            const limit = (emp.level?.includes("مدیرعامل")) ? 125 : 105;
            if (hours <= limit) return `<span class="ok">${App.utils.formatPersianNumber(hours)}</span>`;
            const diff = hours - limit;
            const noteKey = `note_salary_${emp.key}_${emp.year}_${App.utils.monthsMap[emp.month]}_overtime`;
            const noteText = localStorage.getItem(noteKey);
            const noteHtml = includeNote ? `<span class="note-icon" data-note-key="${noteKey}" title="${noteText || 'ثبت یادداشت'}">${noteText ? App.utils.iconComment : App.utils.iconPencil}</span>` : '';
            return `<div style="display:flex; justify-content:center; align-items:center; gap: 4px;">${noteHtml}<span class="nok">${App.utils.formatPersianNumber(hours)}<span class="diff">+${App.utils.formatPersianNumber(diff)}</span></span></div>`;
        },

        calcSalaryChange: function(emp) {
            const profile = App.state.get('employeeProfiles')[emp.key];
            if (!profile) return "-";
            const currentIndex = profile.salaryHistory.findIndex(h => h.year === emp.year && h.month === emp.month);
            if (currentIndex > 0) {
                const prev = profile.salaryHistory[currentIndex - 1];
                if (prev.base_pay_30 === undefined || emp.base_pay_30 === undefined) return "-";
                const diff = Math.round(emp.base_pay_30 - prev.base_pay_30);
                if (diff === 0) return "بدون تغییر";
                return `<span class='${diff > 0 ? 'ok' : 'nok'}'>${diff > 0 ? '+' : ''}${App.utils.formatPersianNumber(diff)}</span>`;
            }
            return "استخدام جدید";
        },

        openNoteModal: function(noteKey) {
            App.state.set('currentNoteKey', noteKey);
            const noteModal = document.getElementById('noteModal');
            document.getElementById('noteTextarea').value = localStorage.getItem(noteKey) || '';
            noteModal.classList.add('is-open');
            document.getElementById('noteTextarea').focus();
        },

        closeNoteModal: function() {
            document.getElementById('noteModal').classList.remove('is-open');
            App.state.set('currentNoteKey', null);
        },

        saveNote: function() {
            const currentNoteKey = App.state.get('currentNoteKey');
            const noteValue = document.getElementById('noteTextarea').value.trim();
            if (currentNoteKey) {
                if (noteValue) localStorage.setItem(currentNoteKey, noteValue);
                else localStorage.removeItem(currentNoteKey);
            }
            this.closeNoteModal();
            if (document.getElementById('tab-salary').style.display === 'block') App.salary.applyFilters();
            if (document.getElementById('tab-adhoc').style.display === 'block') App.adhoc.applyFilters();
            if (document.getElementById('employeeDossierModal').style.display === "block") {
                const empKeyMatch = currentNoteKey.match(/note_(?:salary|adhoc)_(.+)_\d+_\d+/);
                if (empKeyMatch) {
                    App.dossier.close();
                    setTimeout(() => App.dossier.open(empKeyMatch[1]), 100);
                }
            }
        },

        updateSalarySortIndicators: function() {
            const currentSalarySort = App.state.get('currentSalarySort');
            document.querySelectorAll("#salaryTable thead th").forEach(th => th.classList.remove("sort-asc", "sort-desc"));
            if (currentSalarySort.key) {
                const th = document.querySelector(`#salaryTable th[data-sort-key="${currentSalarySort.key}"]`);
                if (th) th.classList.add(currentSalarySort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        },

        updateAdHocSortIndicators: function() {
            const currentAdHocSort = App.state.get('currentAdHocSort');
            document.querySelectorAll("#adhocTable thead th").forEach(th => th.classList.remove("sort-asc", "sort-desc"));
            if (currentAdHocSort.key) {
                const th = document.querySelector(`#adhocTable th[data-sort-key="${currentAdHocSort.key}"]`);
                if (th) th.classList.add(currentAdHocSort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        },

        updateSalaryComplianceFilterText: function() {
            const btn = document.getElementById('salaryComplianceFilterBtn');
            const dropdown = document.getElementById('salaryComplianceDropdown');
            if (!btn || !dropdown) return;
            const selectedItems = Array.from(dropdown.querySelectorAll('.dropdown-item input:checked'));
            const btnTextSpan = btn.querySelector('span');
            if (selectedItems.length === 0) {
                btnTextSpan.textContent = 'انتخاب نوع تخطی...';
                btn.classList.remove('has-selection');
            } else if (selectedItems.length <= 2) {
                btnTextSpan.textContent = selectedItems.map(cb => cb.nextElementSibling.textContent).join('، ');
                btn.classList.add('has-selection');
            } else {
                btnTextSpan.textContent = `${selectedItems.length} مورد انتخاب شده`;
                btn.classList.add('has-selection');
            }
        },

        buildCharts: function() {
            const monthlyData = App.state.get('globalMonthlyData');
            const charts = App.state.get('charts');
            if (!monthlyData || monthlyData.length === 0) return;

            const violationTypes = ['base_pay', 'allowance', 'bonus', 'overtime', 'net_no_mission', 'net_with_mission'];
            const dataByMonth = {};
            monthlyData.forEach(emp => {
                const monthKey = `${emp.year}-${String(App.utils.monthsMap[emp.month]).padStart(2, '0')}`;
                if (!dataByMonth[monthKey]) dataByMonth[monthKey] = Object.fromEntries(violationTypes.map(k => [k, 0]));
                violationTypes.forEach(type => { if (this.isNonCompliant(emp, type)) dataByMonth[monthKey][type]++; });
            });
            const sortedMonths = Object.keys(dataByMonth).sort();
            const labels = sortedMonths.map(m => {
                const [year, month] = m.split('-');
                return `${Object.keys(App.utils.monthsMap).find(k => App.utils.monthsMap[k] == parseInt(month))} ${year.slice(2)}`;
            });
            const createChart = (canvasId, type, label) => {
                const ctx = document.getElementById(canvasId)?.getContext('2d');
                if (!ctx) return;
                if (charts[canvasId]) charts[canvasId].destroy();
                const data = sortedMonths.map(month => dataByMonth[month][type]);
                charts[canvasId] = new Chart(ctx, {
                    type: 'line', data: { labels, datasets: [{ label, data, borderColor: '#6a7de4', backgroundColor: 'rgba(106, 125, 228, 0.2)', borderWidth: 2, tension: 0.4, fill: true }] },
                    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
                });
            };
            createChart('chartBasePay', 'base_pay', 'تخطی حقوق پایه');
            createChart('chartOvertime', 'overtime', 'تخطی اضافه‌کار');
            createChart('chartAllowance', 'allowance', 'تخطی مزایا');
            createChart('chartBonus', 'bonus', 'تخطی کارانه');
            createChart('chartNetNoMission', 'net_no_mission', 'تخطی خالص (بدون ماموریت)');
            createChart('chartNetWithMission', 'net_with_mission', 'تخطی خالص (با ماموریت)');
        },

        updateKpiCards: function() {
            const monthlyData = App.state.get('globalMonthlyData');
            if (!monthlyData || monthlyData.length === 0) return;
            const lastMonthRecord = [...monthlyData].sort((a, b) => (b.year - a.year) || (App.utils.monthsMap[b.month] - App.utils.monthsMap[a.month]))[0];
            if(!lastMonthRecord) return;
            const lastMonthData = monthlyData.filter(d => d.year === lastMonthRecord.year && d.month === lastMonthRecord.month);
            let totalViolations = 0;
            const violationCounts = { base_pay: 0, allowance: 0, bonus: 0, overtime: 0, net_no_mission: 0, net_with_mission: 0 };
            const companyViolations = {};
            lastMonthData.forEach(emp => {
                let hasViolation = false;
                for (const type in violationCounts) {
                    if (this.isNonCompliant(emp, type)) {
                        hasViolation = true;
                        violationCounts[type]++;
                        companyViolations[emp.company] = (companyViolations[emp.company] || 0) + 1;
                    }
                }
                if (hasViolation) totalViolations++;
            });
            document.getElementById('kpiTotalViolations').textContent = App.utils.formatPersianNumber(totalViolations);
            const topViolationType = Object.entries(violationCounts).sort(([, a], [, b]) => b - a)[0];
            const violationTypeMap = { base_pay: 'حقوق پایه', allowance: 'مزایا', bonus: 'کارانه', overtime: 'اضافه‌کار', net_no_mission: 'خالص', net_with_mission: 'خالص با ماموریت' };
            document.getElementById('kpiTopViolationType').textContent = (topViolationType && topViolationType[1] > 0) ? violationTypeMap[topViolationType[0]] : '-';
            const topCompany = Object.entries(companyViolations).sort(([, a], [, b]) => b - a)[0];
            document.getElementById('kpiTopCompany').textContent = (topCompany && topCompany[1] > 0) ? topCompany[0] : '-';
        }
    };
})(window);
