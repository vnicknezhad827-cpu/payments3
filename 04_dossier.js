// js/04_dossier.js
(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    // Private helper functions for this module
    function _renderSalaryTable(history) {
        const table = document.getElementById("dossierSalaryHistoryTable");
        if (!table) return;
        const sortedHistory = [...history].sort((a, b) => (b.year - a.year) || (App.utils.monthsMap[b.month] - App.utils.monthsMap[a.month]));
        const totals = {
            base_pay_actual: 0, allowance_actual: 0, overtime_hours: 0, overtime_amount: 0,
            bonus: 0, gross_no_mission: 0, gross_with_mission: 0,
            net_with_mission: 0, net_no_mission: 0
        };
        sortedHistory.forEach(rec => {
            totals.base_pay_actual += App.utils.getNumber(rec.base_pay_actual);
            totals.allowance_actual += App.utils.getNumber(rec.allowance_actual);
            totals.overtime_hours += App.utils.getNumber(rec.overtime_hours);
            totals.overtime_amount += App.utils.getNumber(rec.overtime_amount);
            totals.bonus += App.utils.getNumber(rec.bonus);
            totals.gross_no_mission += App.utils.getNumber(rec.gross_no_mission);
            totals.gross_with_mission += App.utils.getNumber(rec.gross_with_mission);
            totals.net_with_mission += App.utils.getNumber(rec.net_with_mission);
            totals.net_no_mission += App.utils.getNumber(rec.net_no_mission);
        });
        let tableHTML = `<thead><tr><th>سال</th><th>ماه</th><th>حقوق پایه</th><th>حقوق و مزایای قانونی</th><th>اضافه‌کار(ساعت)</th><th>اضافه‌کار(مبلغ)</th><th>کارانه</th><th>ناخالص(بدون ماموریت)</th><th>ناخالص(با ماموریت)</th><th>خالص(با ماموریت)</th><th>خالص(بدون ماموریت)</th></tr></thead><tbody>`;
        if (sortedHistory.length === 0) {
            tableHTML += `<tr><td colspan="11" class="empty-state">سابقه‌ای برای حقوق و مزایا در بازه زمانی انتخاب شده یافت نشد.</td></tr>`;
        } else {
            sortedHistory.forEach(rec => {
                const noteBaseKey = `note_salary_${rec.key}_${rec.year}_${App.utils.monthsMap[rec.month]}`;
                
                // ✅✅✅ تغییر کلیدی اینجاست ✅✅✅
                // به جای دسترسی به state، از سقف‌های ذخیره شده در خود رکورد استفاده می‌کنیم
                const basePayLimit = rec.compliance?.base_pay?.limit;
                const allowanceLimit = rec.compliance?.allowance?.limit;
                const bonusLimit = rec.compliance?.bonus?.limit;
                const netWithMissionLimit = rec.compliance?.net_with_mission?.limit;
                const netNoMissionLimit = rec.compliance?.net_no_mission?.limit;
                
                tableHTML += `<tr>
                    <td>${rec.year}</td>
                    <td>${rec.month}</td>
                    <td>${App.ui.cellWithStatusCustom(rec.base_pay_actual, rec.base_pay_30, basePayLimit, `${noteBaseKey}_base_pay`)}</td>
                    <td>${App.ui.cellWithStatusCustom(rec.allowance_actual, rec.allowance_30, allowanceLimit, `${noteBaseKey}_allowance`)}</td>
                    <td>${App.ui.renderOvertimeHours(rec, false)}</td>
                    <td>${App.utils.formatPersianNumber(rec.overtime_amount)}</td>
                    <td>${App.ui.cellWithStatus(rec.bonus, bonusLimit, `${noteBaseKey}_bonus`)}</td>
                    <td>${App.utils.formatPersianNumber(rec.gross_no_mission)}</td>
                    <td>${App.utils.formatPersianNumber(rec.gross_with_mission)}</td>
                    <td>${App.ui.cellWithStatusCustom(rec.net_with_mission, rec.net_30_with_mission, netWithMissionLimit, `${noteBaseKey}_net_with`)}</td>
                    <td>${App.ui.cellWithStatusCustom(rec.net_no_mission, rec.net_30_no_mission, netNoMissionLimit, `${noteBaseKey}_net_no`)}</td>
                </tr>`;
            });
        }
        tableHTML += `</tbody><tfoot><tr class="total-row"><td colspan="2">مجموع</td><td>${App.utils.formatPersianNumber(totals.base_pay_actual)}</td><td>${App.utils.formatPersianNumber(totals.allowance_actual)}</td><td>${App.utils.formatPersianNumber(totals.overtime_hours)}</td><td>${App.utils.formatPersianNumber(totals.overtime_amount)}</td><td>${App.utils.formatPersianNumber(totals.bonus)}</td><td>${App.utils.formatPersianNumber(totals.gross_no_mission)}</td><td>${App.utils.formatPersianNumber(totals.gross_with_mission)}</td><td>${App.utils.formatPersianNumber(totals.net_with_mission)}</td><td>${App.utils.formatPersianNumber(totals.net_no_mission)}</td></tr></tfoot>`;
        table.innerHTML = tableHTML;
    }

    function _renderAdhocTable(history) {
        const table = document.getElementById("dossierAdhocHistoryTable");
        if (!table) return;
        const sortedHistory = [...history].sort((a, b) => (b.year - a.year) || (App.utils.monthsMap[b.month] - App.utils.monthsMap[a.month]));
        const totalAmount = sortedHistory.reduce((sum, rec) => sum + App.utils.getNumber(rec.amount), 0);
        let tableHTML = `<thead><tr><th>سال</th><th>ماه</th><th>شرکت</th><th>نوع پرداخت</th><th>مبلغ</th><th>یادداشت/توضیحات</th></tr></thead><tbody>`;
        if (sortedHistory.length === 0) {
            tableHTML += `<tr><td colspan="6" class="empty-state">سابقه‌ای برای پرداخت موردی در بازه زمانی انتخاب شده یافت نشد.</td></tr>`;
        } else {
            sortedHistory.forEach(rec => {
                const noteKey = `note_adhoc_${rec.key}_${rec.year}_${App.utils.monthsMap[rec.month]}`;
                const noteText = localStorage.getItem(noteKey);
                const displayNote = noteText || rec.description || 'بدون یادداشت';
                tableHTML += `<tr>
                    <td>${rec.year}</td><td>${rec.month}</td><td>${rec.company}</td><td>${rec.payment_type}</td>
                    <td class="amount">${App.utils.formatPersianNumber(rec.amount)}</td>
                    <td><div style="display: flex; align-items: center; gap: 0.5rem;"><span class="note-icon" data-note-key="${noteKey}">${noteText ? App.utils.iconComment : App.utils.iconPencil}</span><span>${displayNote}</span></div></td>
                </tr>`;
            });
        }
        tableHTML += `</tbody><tfoot><tr class="total-row"><td colspan="4">مجموع</td><td class="amount">${App.utils.formatPersianNumber(totalAmount)}</td><td></td></tr></tfoot>`;
        table.innerHTML = tableHTML;
    }

    function _countChanges(history) {
        let changes = 0;
        for (let i = 1; i < history.length; i++) {
            const current = history[i], prev = history[i - 1];
            const structuralChange = current.level !== prev.level || current.company !== prev.company || current.semat !== prev.semat;
            let significantPayChange = false;
            if (prev.base_pay_30 && current.base_pay_30 && prev.base_pay_30 > 0) {
                if (Math.abs((current.base_pay_30 - prev.base_pay_30) / prev.base_pay_30) > 0.10) {
                    significantPayChange = true;
                }
            }
            if (structuralChange || significantPayChange) changes++;
        }
        return changes;
    }

    function _createCustomDossierLegend(datasetsConfig) {
        const legendContainer = document.getElementById('dossierChartLegend');
        if (!legendContainer) return;
        let legendHTML = '';
        datasetsConfig.forEach((ds, index) => {
            legendHTML += `<div class="legend-item ${!ds.visible ? 'legend-disabled' : ''}" style="--legend-color: ${ds.color};" data-chart-index="${index}"><span class="legend-label">${ds.label}</span></div>`;
        });
        legendContainer.innerHTML = legendHTML;
    }

    w.toggleDossierLegendItem = function(index) {
        const dossierChartInstance = App.state.get('dossierChartInstance');
        if (!dossierChartInstance) return;
        const isVisible = dossierChartInstance.isDatasetVisible(index);
        dossierChartInstance.setDatasetVisibility(index, !isVisible);
        dossierChartInstance.update();
        const legendItem = document.querySelector(`.legend-item[data-chart-index="${index}"]`);
        if (legendItem) legendItem.classList.toggle('legend-disabled', isVisible);
    }

    function _renderChart(profile) {
        const dossierChartInstance = App.state.get('dossierChartInstance');
        if (dossierChartInstance) dossierChartInstance.destroy();

        const chartWrapper = document.querySelector('.dossier-chart-wrapper');
        chartWrapper.innerHTML = `<div class="dossier-chart-container"><div class="dossier-chart-header"><div class="dossier-chart-title">روند تغییرات حقوق</div><div class="chart-info-badges"><span class="chart-info-badge">📈 ${profile.salaryHistory.length} ماه</span><span class="chart-info-badge" title="تغییرات سطح/شرکت/حقوق">⚡ ${_countChanges(profile.salaryHistory)} تغییر</span></div></div><div class="chart-aspect-ratio-wrapper"><canvas id="dossierChart"></canvas></div><div id="dossierChartLegend"></div></div>`;

        const ctx = document.getElementById('dossierChart')?.getContext('2d');
        if (!ctx) return;

        const history = profile.salaryHistory;
        const labels = history.map(r => `${r.year}/${App.utils.monthsMap[r.month]}`);
        const datasetsConfig = [
            { label: 'خالص (با ماموریت)', key: 'net_with_mission', color: '#00D9FF', visible: true, thickness: 4, glow: true, pointRadius: 4 },
            { label: 'خالص (بدون ماموریت)', key: 'net_no_mission', color: '#667EEA', visible: true, thickness: 4, glow: true, pointRadius: 4 },
            { label: 'سقف خالص (با ماموریت)', key: 'limit_net_with_mission', color: '#00D9FF', visible: true, dashed: true, opacity: 0.5 },
            { label: 'سقف خالص (بدون ماموریت)', key: 'limit_net_no_mission', color: '#667EEA', visible: true, dashed: true, opacity: 0.5 },
            { label: 'حقوق پایه', key: 'base_pay_30', color: '#F5A623', visible: true, thickness: 3, pointRadius: 3 },
            { label: 'کارانه', key: 'bonus', color: '#BD10E0', visible: false, thickness: 3, pointRadius: 3 },
            { label: 'اضافه‌کار', key: 'overtime_amount', color: '#FF6B6B', visible: false, thickness: 3, pointRadius: 3 }
        ];

        const datasets = datasetsConfig.map(config => {
            // ✅✅✅ تغییر کلیدی اینجاست ✅✅✅
            // برای نمایش سقف‌ها روی نمودار نیز از مقادیر ذخیره شده در compliance استفاده می‌کنیم
            const data = history.map(r => {
                if (config.key.startsWith('limit_')) {
                    const complianceType = config.key.replace('limit_', ''); // e.g., 'net_with_mission'
                    return r.compliance && r.compliance[complianceType] ? r.compliance[complianceType].limit : null;
                }
                return r[config.key] || null;
            });

            return {
                label: config.label, data: data, borderColor: config.color, backgroundColor: config.glow ? `${config.color}15` : 'transparent',
                borderWidth: config.thickness || 2, tension: 0.3, borderDash: config.dashed ? [10, 5] : [], hidden: !config.visible,
                fill: config.glow ? 'start' : false, pointRadius: config.dashed ? 0 : config.pointRadius, pointHoverRadius: config.dashed ? 0 : (config.pointRadius ? config.pointRadius + 2 : undefined),
                pointBackgroundColor: config.color, pointBorderColor: '#fff', pointBorderWidth: 2, pointHoverBackgroundColor: config.color, pointHoverBorderColor: '#fff', pointHoverBorderWidth: 3, pointStyle: config.dashed ? 'line' : 'circle',
            };
        });

        const newChartInstance = new Chart(ctx, {
            type: 'line',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        enabled: true,
                        backgroundColor: 'rgba(44, 62, 80, 0.95)',
                        titleFont: { family: 'Vazirmatn', size: 14, weight: 'bold' },
                        bodyFont: { family: 'Vazirmatn', size: 13 },
                        padding: 15,
                        cornerRadius: 12,
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        displayColors: true,
                        callbacks: {
                            title: (tooltipItems) => {
                                const record = history[tooltipItems[0].dataIndex];
                                return `${record.month} ${record.year}`;
                            },
                            label: (ctx) => ` ${ctx.dataset.label}: ${App.utils.formatPersianNumber(ctx.parsed.y)}`,
                            afterBody: (tooltipItems) => {
                                const index = tooltipItems[0].dataIndex;
                                if (index > 0) {
                                    const current = history[index], prev = history[index-1], changes = [];
                                    if (current.level !== prev.level) changes.push(`✨ تغییر سطح: ${prev.level} ← ${current.level}`);
                                    if (current.company !== prev.company) changes.push(`🏢 تغییر شرکت: ${prev.company} ← ${current.company}`);
                                    if (prev.base_pay_30 > 0) {
                                        const salaryChange = ((current.base_pay_30 - prev.base_pay_30) / prev.base_pay_30 * 100).toFixed(1);
                                        if (Math.abs(salaryChange) > 5) changes.push(`${salaryChange > 0 ? '📈' : '📉'} تغییر حقوق: ${salaryChange}%`);
                                    }
                                    return changes.length > 0 ? ['', ...changes] : [];
                                }
                                return [];
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#6c757d',
                            font: { family: 'Vazirmatn', size: 11 },
                            maxRotation: 45,
                            minRotation: 45
                        },
                        grid: {
                            display: false,
                            borderColor: 'rgba(229, 236, 239, 0.5)'
                        }
                    },
                    y: {
                        position: 'left',
                        ticks: {
                            color: '#6c757d',
                            font: { family: 'Vazirmatn', size: 11 },
                            callback: (value) => {
                                if (value >= 1e9) return (value / 1e9).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' B';
                                if (value >= 1e6) return (value / 1e6).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' M';
                                if (value >= 1e3) return (value / 1e3).toLocaleString('fa-IR', { maximumFractionDigits: 0 }) + ' K';
                                return value.toLocaleString('fa-IR');
                            }
                        },
                        grid: {
                            color: 'rgba(229, 236, 239, 0.2)',
                            borderDash: [3, 3]
                        }
                    }
                },
            }
        });

        App.state.set('dossierChartInstance', newChartInstance);
        _createCustomDossierLegend(datasetsConfig);
    }

    // Public API for the dossier module
    App.dossier = {
        buildEmployeeProfiles: function() {
            const profiles = {};
            const globalMonthlyData = App.state.get('globalMonthlyData');
            const globalAdHocData = App.state.get('globalAdHocData');
            const sortedSalary = [...globalMonthlyData].sort((a, b) => (a.year - b.year) || (App.utils.monthsMap[a.month] - App.utils.monthsMap[b.month]));
            sortedSalary.forEach(record => {
                if (record.key) {
                    if (!profiles[record.key]) {
                        profiles[record.key] = { key: record.key, name: `${record.fname} ${record.lname}`, fname: record.fname, lname: record.lname, salaryHistory: [], adhocHistory: [], lastMonthIdentifier: null, isActive: false, lastActivity: null };
                    }
                    profiles[record.key].salaryHistory.push(record);
                }
            });
            const sortedAdhoc = [...globalAdHocData].sort((a, b) => (a.year - b.year) || (App.utils.monthsMap[a.month] - App.utils.monthsMap[b.month]));
            sortedAdhoc.forEach(record => {
                if (record.key) {
                    if (!profiles[record.key]) {
                        profiles[record.key] = { key: record.key, name: `${record.fname} ${record.lname}`, fname: record.fname, lname: record.lname, salaryHistory: [], adhocHistory: [], lastMonthIdentifier: null, isActive: false, lastActivity: null };
                    }
                    profiles[record.key].adhocHistory.push(record);
                }
            });
            if (globalMonthlyData.length > 0) {
                const latestRecord = sortedSalary.at(-1);
                const latestOverallMonthIdentifier = `${latestRecord.year}-${App.utils.monthsMap[latestRecord.month]}`;
                for (const key in profiles) {
                    const lastSalaryRecord = profiles[key].salaryHistory.at(-1);
                    if (lastSalaryRecord) {
                        profiles[key].lastMonthIdentifier = `${lastSalaryRecord.year}-${App.utils.monthsMap[lastSalaryRecord.month]}`;
                        profiles[key].isActive = profiles[key].lastMonthIdentifier === latestOverallMonthIdentifier;
                        profiles[key].lastActivity = `${lastSalaryRecord.year} - ${lastSalaryRecord.month}`;
                    } else {
                        const lastAdhocRecord = profiles[key].adhocHistory.at(-1);
                        if (lastAdhocRecord) {
                            profiles[key].lastActivity = `${lastAdhocRecord.year} - ${lastAdhocRecord.month} (فقط موردی)`;
                            profiles[key].isActive = false;
                        }
                    }
                }
            }
            App.state.set('employeeProfiles', profiles);
        },
        open: function(employeeKey) {
            const employeeProfiles = App.state.get('employeeProfiles');
            const profile = employeeProfiles[employeeKey];
            if (!profile) return alert("اطلاعات این کارمند یافت نشد.");
            const lastSalaryRecord = profile.salaryHistory.at(-1);
            const displayPosition = lastSalaryRecord ? `${lastSalaryRecord.semat || 'فاقد سمت'} در ${lastSalaryRecord.company || 'شرکت نامشخص'}` : (profile.adhocHistory.length > 0 ? `کارمند با ${profile.adhocHistory.length} پرداخت موردی` : 'بدون اطلاعات');
            document.getElementById('dossierName').textContent = `پرونده کامل: ${profile.name}`;
            document.getElementById('dossierPosition').textContent = displayPosition;
            const statusBadge = document.getElementById('dossierStatus');
            statusBadge.textContent = profile.isActive ? 'فعال' : `آخرین فعالیت: ${profile.lastActivity || '-'}`;
            statusBadge.className = `dossier-status-badge ${profile.isActive ? '' : 'inactive'}`;
            this.populateShamsiDateFilters(profile);
            this.updateView(employeeKey, null, null);
            document.getElementById('dossierFilterBtn').dataset.employeeKey = employeeKey;
            document.getElementById('dossierResetFilterBtn').dataset.employeeKey = employeeKey;
            const printBtn = document.getElementById('printDossierBtn');
            document.getElementById('exportDossierBtn')?.remove();
            const excelBtnHTML = `<button class="dossier-print-btn" id="exportDossierBtn" title="خروجی اکسل" data-employee-key="${employeeKey}"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="24" height="24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg></button>`;
            if(printBtn) printBtn.insertAdjacentHTML('afterend', excelBtnHTML);
            document.getElementById('employeeDossierModal').style.display = 'block';
        },
        close: function() {
            document.getElementById('employeeDossierModal').style.display = 'none';
            const dossierChartInstance = App.state.get('dossierChartInstance');
            if (dossierChartInstance) {
                dossierChartInstance.destroy();
                App.state.set('dossierChartInstance', null);
            }
        },
        populateShamsiDateFilters: function(profile) {
            const allRecords = [...profile.salaryHistory, ...profile.adhocHistory];
            if (allRecords.length === 0) return;
            const years = [...new Set(allRecords.map(r => r.year))].sort((a, b) => a - b);
            const months = Object.keys(App.utils.monthsMap).sort((a, b) => App.utils.monthsMap[a] - App.utils.monthsMap[b]);
            const selects = {
                startYear: document.getElementById('dossierStartYear'), endYear: document.getElementById('dossierEndYear'),
                startMonth: document.getElementById('dossierStartMonth'), endMonth: document.getElementById('dossierEndMonth')
            };
            Object.values(selects).forEach(sel => { if (sel) sel.innerHTML = ''; });
            years.forEach(year => {
                if (selects.startYear) selects.startYear.innerHTML += `<option value="${year}">${year}</option>`;
                if (selects.endYear) selects.endYear.innerHTML += `<option value="${year}">${year}</option>`;
            });
            months.forEach(month => {
                if (selects.startMonth) selects.startMonth.innerHTML += `<option value="${month}">${month}</option>`;
                if (selects.endMonth) selects.endMonth.innerHTML += `<option value="${month}">${month}</option>`;
            });
            if (selects.startYear) selects.startYear.value = years[0];
            if (selects.endYear) selects.endYear.value = years[years.length - 1];
            if (selects.startMonth) selects.startMonth.value = months[0];
            if (selects.endMonth) selects.endMonth.value = months[months.length - 1];
        },
        applyDateFilter: function(employeeKey) {
            const startYear = document.getElementById('dossierStartYear')?.value;
            const startMonth = document.getElementById('dossierStartMonth')?.value;
            const endYear = document.getElementById('dossierEndYear')?.value;
            const endMonth = document.getElementById('dossierEndMonth')?.value;
            if (!startYear || !startMonth || !endYear || !endMonth) return alert("لطفا تمام فیلدهای بازه زمانی را انتخاب کنید.");
            const startDate = new Date(parseInt(startYear), App.utils.monthsMap[startMonth] - 1, 1);
            const endDate = new Date(parseInt(endYear), App.utils.monthsMap[endMonth], 0);
            endDate.setHours(23, 59, 59, 999);
            if (startDate > endDate) return alert("تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد.");
            this.updateView(employeeKey, startDate, endDate);
        },
        resetDateFilter: function(employeeKey) {
            const profile = App.state.get('employeeProfiles')[employeeKey];
            if (!profile) return;
            this.populateShamsiDateFilters(profile);
            this.updateView(employeeKey, null, null);
        },
        updateView: function(employeeKey, startDate, endDate) {
            const profile = App.state.get('employeeProfiles')[employeeKey];
            if (!profile) return;
            const dateFilter = (record) => {
                if (!startDate || !endDate) return true;
                return new Date(record.year, App.utils.monthsMap[record.month] - 1, 15) >= startDate && new Date(record.year, App.utils.monthsMap[record.month] - 1, 15) <= endDate;
            };
            const filteredSalaryHistory = profile.salaryHistory.filter(dateFilter);
            const filteredAdhocHistory = profile.adhocHistory.filter(dateFilter);

            const totalNetNoMission = filteredSalaryHistory.reduce((s, r) => s + App.utils.getNumber(r.net_no_mission), 0);
            const totalNetWithMission = filteredSalaryHistory.reduce((s, r) => s + App.utils.getNumber(r.net_with_mission), 0);
            const totalAdhoc = filteredAdhocHistory.reduce((s, r) => s + App.utils.getNumber(r.amount), 0);
            const salaryMonths = filteredSalaryHistory.length;
            const adhocCount = filteredAdhocHistory.length;
            const combinedTotal = totalNetWithMission + totalAdhoc;
            const uniqueMonths = new Set([...filteredSalaryHistory.map(r => `${r.year}-${r.month}`), ...filteredAdhocHistory.map(r => `${r.year}-${r.month}`)]);

            document.getElementById('dossierKpiNetNoMission').textContent = App.utils.formatPersianNumber(totalNetNoMission);
            document.getElementById('dossierKpiNetWithMission').textContent = App.utils.formatPersianNumber(totalNetWithMission);
            document.getElementById('dossierKpiAvgNetNoMission').textContent = salaryMonths > 0 ? App.utils.formatPersianNumber(totalNetNoMission / salaryMonths) : '-';
            document.getElementById('dossierKpiAvgNetWithMission').textContent = salaryMonths > 0 ? App.utils.formatPersianNumber(totalNetWithMission / salaryMonths) : '-';
            document.getElementById('dossierKpiAdhocTotal').textContent = App.utils.formatPersianNumber(totalAdhoc);
            document.getElementById('dossierKpiAdhocAvg').textContent = adhocCount > 0 ? App.utils.formatPersianNumber(totalAdhoc / adhocCount) : '-';
            document.getElementById('dossierKpiCombinedTotal').textContent = App.utils.formatPersianNumber(combinedTotal);
            document.getElementById('dossierKpiCombinedAvg').textContent = uniqueMonths.size > 0 ? App.utils.formatPersianNumber(combinedTotal / uniqueMonths.size) : '-';

            const historyContainer = document.querySelector('.dossier-history-container .table-container');
            historyContainer.innerHTML = `<div class="dossier-table-section"><h4>سوابق حقوق و مزایا</h4><div class="table-wrapper-scrollable"><table id="dossierSalaryHistoryTable"></table></div></div><div class="dossier-table-section"><h4>سوابق پرداخت‌های موردی</h4><div class="table-wrapper-scrollable"><table id="dossierAdhocHistoryTable"></table></div></div>`;

            _renderSalaryTable(filteredSalaryHistory);
            _renderAdhocTable(filteredAdhocHistory);

            if (filteredSalaryHistory.length > 0) _renderChart({ salaryHistory: filteredSalaryHistory });
            else document.querySelector('.dossier-chart-wrapper').innerHTML = `<div class="no-chart-message"><p>نمودار تنها برای داده‌های حقوق و مزایا قابل نمایش است</p></div>`;
        },
        exportToExcel: function(employeeKey) {
            const profile = App.state.get('employeeProfiles')[employeeKey];
            if (!profile) return;
            App.ui.showLoading('در حال آماده‌سازی فایل اکسل...');
            setTimeout(() => {
                try {
                    const wb = XLSX.utils.book_new();
                    if (profile.salaryHistory.length > 0) {
                        const salaryData = profile.salaryHistory.map(rec => ({
                            'سال': rec.year, 'ماه': rec.month, 'حقوق پایه': rec.base_pay_actual, 'حقوق و مزایای قانونی': rec.allowance_actual,
                            'اضافه‌کار(ساعت)': rec.overtime_hours, 'اضافه‌کار(مبلغ)': rec.overtime_amount, 'کارانه': rec.bonus,
                            'ناخالص(بدون ماموریت)': rec.gross_no_mission, 'ناخالص(با ماموریت)': rec.gross_with_mission,
                            'خالص(با ماموریت)': rec.net_with_mission, 'خالص(بدون ماموریت)': rec.net_no_mission,
                        }));
                        const wsSalary = XLSX.utils.json_to_sheet(salaryData);
                        wsSalary['!cols'] = [{wch:8}, {wch:12}, {wch:18}, {wch:22}, {wch:15}, {wch:18}, {wch:18}, {wch:22}, {wch:22}, {wch:22}, {wch:22}];
                        XLSX.utils.book_append_sheet(wb, wsSalary, "سوابق حقوق");
                    }
                    if (profile.adhocHistory.length > 0) {
                        const adhocData = profile.adhocHistory.map(rec => ({ 'سال': rec.year, 'ماه': rec.month, 'شرکت': rec.company, 'نوع پرداخت': rec.payment_type, 'مبلغ': rec.amount, 'توضیحات': rec.description }));
                        const wsAdhoc = XLSX.utils.json_to_sheet(adhocData);
                        wsAdhoc['!cols'] = [{wch:8}, {wch:12}, {wch:20}, {wch:20}, {wch:22}, {wch:40}];
                        XLSX.utils.book_append_sheet(wb, wsAdhoc, "پرداخت‌های موردی");
                    }
                    if (wb.SheetNames.length > 0) XLSX.writeFile(wb, `پرونده-${profile.name.replace(/ /g, '_')}.xlsx`);
                    else alert("هیچ داده‌ای برای خروجی گرفتن وجود ندارد.");
                } catch (error) {
                    console.error("Error creating Excel file:", error);
                    alert("خطا در ایجاد فایل اکسل.");
                } finally {
                    App.ui.hideLoading();
                }
            }, 50);
        }
    };
})(window);