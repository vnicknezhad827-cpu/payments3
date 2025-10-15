(function(w) {
    'use strict';
    const App = w.App = w.App || {};

    const state = {
        globalMonthlyData: [], globalAdHocData: [], 
        limitsByYear: {}, // ⚠️ تغییر نام از limitsByLevel به limitsByYear
        charts: {},
        currentFilteredSalaryData: [], currentFilteredAdHocData: [],
        currentSalarySort: { key: null, direction: 'asc' }, currentAdHocSort: { key: null, direction: 'asc' },
        employeeProfiles: {}, dossierChartInstance: null, companyList: [], paymentTypes: [],
        mappingProfiles: {}, currentFile: null, currentFileHeaders: [],
        currentFileType: 'salary', currentNoteKey: null, conflictList: [],
        isDirty: false
    };

    App.state = {
        get: (key) => state[key],
        set: (key, value, options = { silent: false }) => {
            state[key] = value;
            
            // ✅ به‌روزرسانی لیست کلیدها برای ردیابی تغییرات
            if (!options.silent && ['globalMonthlyData', 'globalAdHocData', 'limitsByYear', 'companyList', 'paymentTypes'].includes(key)) {
                App.state.setDirty(true);
            }
        },

        isDirty: () => state.isDirty,
        setDirty: (status) => {
            if (state.isDirty === status) return;
            state.isDirty = status;
            const saveBtn = document.getElementById('saveChangesBtn');
            if (saveBtn) {
                saveBtn.disabled = !status;
            }
        },

        exportDataForSaving: function() {
            const dataToExport = {
                payrollData: state.globalMonthlyData,
                adHocData: state.globalAdHocData,
                payrollLimits: state.limitsByYear, // ✅ به‌روزرسانی برای خروجی گرفتن
                companyList: state.companyList,
                paymentTypes: state.paymentTypes,
                mappingProfiles: state.mappingProfiles
            };
            
            const dataStr = JSON.stringify(dataToExport, null, 2);
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([dataStr], { type: 'application/json' }));
            
            const now = new Date();
            const shamsiDate = App.utils.gregorianToShamsi(now);
            const timestamp = `${shamsiDate.year}-${String(shamsiDate.month).padStart(2, '0')}-${String(shamsiDate.day).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
            link.download = `داده-حقوق_${timestamp}.json`;
            link.click();
            URL.revokeObjectURL(link.href);
            
            App.state.setDirty(false);
            alert('فایل داده با موفقیت ذخیره شد. لطفاً فایل دانلود شده را جایگزین فایل قبلی در پوشه data کنید.');
        },

        saveDataToStorage: function() {
            // Deprecated
        },

        loadDataFromSession: function() {
            const sessionDataString = sessionStorage.getItem('payrollAppSessionData');
            if (sessionDataString) {
                const data = JSON.parse(sessionDataString);
                state.globalMonthlyData = data.payrollData || [];
                state.globalAdHocData = data.adHocData || [];
                state.limitsByYear = data.payrollLimits || {}; // ✅ به‌روزرسانی برای بارگذاری
                state.companyList = data.companyList || [];
                state.paymentTypes = data.paymentTypes || [];
                state.mappingProfiles = data.mappingProfiles || {};
            }
        }
    };
})(window);