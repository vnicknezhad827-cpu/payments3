// js/01_utils.js
(function(w) {
    'use strict';
    // Create the global namespace if it doesn't exist
    const App = w.App = w.App || {};

    App.utils = {
        monthsMap: {
            "فروردین": 1, "اردیبهشت": 2, "خرداد": 3, "تیر": 4, "مرداد": 5, "شهریور": 6,
            "مهر": 7, "آبان": 8, "آذر": 9, "دی": 10, "بهمن": 11, "اسفند": 12
        },
        limitsHeaderMap: {
    "سطح": "level",
    "سقف حقوق پایه (30 روزه)": "limit_base_30",
    "سقف حقوق و مزایای قانونی": "limit_allowance",
    "سقف کارانه": "limit_bonus",
    // Covers multiple variations for "Net No Mission"
    "سقف خالص پرداختی بدون ماموریت": "limit_net_no_mission",
    "سقف خالص پرداختی بدون مأموریت": "limit_net_no_mission",
    "سقف خالص پرداختی بدون ماموريت": "limit_net_no_mission", // Arabic Yeh
    // Covers multiple variations for "Net With Mission"
    "سقف خالص پرداختی با ماموریت": "limit_net_with_mission",
    "سقف خالص پرداختی با مأموریت": "limit_net_with_mission",
    "سقف خالص پرداختی با ماموريت": "limit_net_with_mission" // Arabic Yeh
},
        SYSTEM_FIELDS: {
            company: { label: "شرکت", required: true, group: 'شناسایی', multiple: false }, 
            fname: { label: "نام", required: true, group: 'شناسایی', multiple: false },
            lname: { label: "نام خانوادگی", required: true, group: 'شناسایی', multiple: false },
            semat: { label: "سمت", required: false, group: 'شناسایی', multiple: false },
            level: { label: "سطح", required: false, group: 'شناسایی', multiple: false },
            base_pay: { label: "حقوق پایه (و اجزای آن)", required: true, group: 'اجزای حقوق', multiple: true },
            housing: { label: "حق مسکن", required: false, group: 'اجزای حقوق', multiple: false },
            children: { label: "حق اولاد", required: false, group: 'اجزای حقوق', multiple: false },
            worker_bonus: { label: "بن کارگری", required: false, group: 'اجزای حقوق', multiple: false },
            seniority: { label: "پایه سنوات", required: false, group: 'اجزای حقوق', multiple: false },
            marital: { label: "حق تاهل", required: false, group: 'اجزای حقوق', multiple: false },
            overtime: { label: "اضافه کار", required: false, group: 'پرداختی‌ها', multiple: true },
            shift_pay: { label: "حق شیفت", required: false, group: 'پرداختی‌ها', multiple: true },
            bonus: { label: "کارانه/پاداش", required: false, group: 'پرداختی‌ها', multiple: true },
            transportation: { label: "ایاب و ذهاب", required: false, group: 'پرداختی‌ها', multiple: true },
            food_allowance: { label: "حق غذا", required: false, group: 'پرداختی‌ها', multiple: true },
            mission: { label: "مأموریت", required: false, group: 'پرداختی‌ها', multiple: true },
            other_payment: { label: 'سایر پرداخت‌ها', required: false, group: 'سایر موارد', multiple: true },
            deduction_insurance: { label: "بیمه", required: true, group: 'کسورات', multiple: false },
            deduction_tax: { label: "مالیات", required: true, group: 'کسورات', multiple: false },
            other_deduction: { label: 'سایر کسورات', required: false, group: 'سایر موارد', multiple: true },
        },
        iconPencil: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>`,
        iconComment: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>`,
        formatPersianNumber: function(num) {
            return (num === null || num === undefined) ? '-' : Math.round(num).toLocaleString('fa-IR');
        },
        normalizeText: function(str) {
            return str ? str.toString().trim().replace(/[\r\n]+/g, ' ').replace(/\s+/g, " ").replace(/\u200C/g, "").replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase() : "";
        },
        formatNumberWithComma: function(value) {
            if (!value) return '';
            const numericValue = value.toString().replace(/[^0-9]/g, '');
            return numericValue ? parseInt(numericValue).toLocaleString('en-US') : '';
        },
        parseNumberWithComma: function(value) {
            return value ? parseInt(value.toString().replace(/,/g, '')) || 0 : 0;
        },
        getNumber: function(value) {
            if (value === null || value === undefined) return 0;
            if (typeof value === 'number') return value;
            if (typeof value === 'string') {
                const num = parseFloat(String(value).replace(/,/g, ''));
                return isNaN(num) ? 0 : num;
            }
            return 0;
        },
        normalizeKeys: function(row, map) {
            const newRow = {};
            for (let key in row) {
                if (key) newRow[map[key.trim()] || key.trim()] = row[key];
            }
            return newRow;
        },
        gregorianToShamsi: function(gDate) {
            if (!gDate) gDate = new Date();
            const [gYear, gMonth, gDay] = [gDate.getFullYear(), gDate.getMonth() + 1, gDate.getDate()];
            const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
            const jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
            let gy = gYear - 1600, gm = gMonth - 1, gd = gDay - 1;
            let gDayNo = 365 * gy + Math.floor((gy + 3) / 4) - Math.floor((gy + 99) / 100) + Math.floor((gy + 399) / 400);
            for (let i = 0; i < gm; ++i) gDayNo += gDaysInMonth[i];
            if (gm > 1 && ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0))) gDayNo++;
            gDayNo += gd;
            let jDayNo = gDayNo - 79;
            let jNp = Math.floor(jDayNo / 12053); jDayNo %= 12053;
            let jYear = 979 + 33 * jNp + 4 * Math.floor(jDayNo / 1461); jDayNo %= 1461;
            if (jDayNo >= 366) { jYear += Math.floor((jDayNo - 1) / 365); jDayNo = (jDayNo - 1) % 365; }
            let i = 0; for (; i < 11 && jDayNo >= jDaysInMonth[i]; ++i) jDayNo -= jDaysInMonth[i];
            return { year: jYear, month: i + 1, day: jDayNo + 1 };
        },
        getCurrentShamsiYear: function() {
            return this.gregorianToShamsi().year;
        },
        generateShamsiYears: function(startOffset = 10, endOffset = 2) {
            const currentYear = this.getCurrentShamsiYear();
            const years = [];
            for (let i = currentYear - startOffset; i <= currentYear + endOffset; i++) years.push(i);
            return years.sort((a, b) => b - a);
        }
    };
})(window);
