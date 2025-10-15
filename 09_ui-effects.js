// js/09_ui-effects.js
(function () {
  'use strict';
  
  // ========== TAB ACTIVE ATTRIBUTE ==========
  function setActiveTabAttr() {
    var active = document.querySelector('.tabs .tab-btn.active');
    var key = active && active.id ? active.id.replace('btn-', '') : 'salary';
    document.documentElement.setAttribute('data-active-tab', key);
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('.tab-btn')) setTimeout(setActiveTabAttr, 0);
  });
  window.addEventListener('DOMContentLoaded', setActiveTabAttr);

  // ========== COLLAPSIBLE DATA MANAGEMENT MENU ==========
  function initDataManagementMenu() {
    const wrapper = document.querySelector('.data-mgmt-wrapper');
    if (!wrapper) return;

    const trigger = document.createElement('button');
    trigger.className = 'data-mgmt-trigger';
    trigger.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" /></svg><span>مدیریت داده‌ها</span><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:16px;height:16px;"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>`;

    const dropdown = document.createElement('div');
    dropdown.className = 'data-mgmt-dropdown';
    
    // ✅✅✅ آرایه کامل و صحیح شده ✅✅✅
const icons = {
  sliders: `
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16"/>
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 12h16"/>
    <path stroke-linecap="round" stroke-linejoin="round" d="M4 18h16"/>
  `,
  upload: `
    <path stroke-linecap="round" stroke-linejoin="round"
          d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5"/>
    <path stroke-linecap="round" stroke-linejoin="round"
          d="M16.5 12L12 7.5m0 0L7.5 12M12 7.5V3"/>
  `,
  trash: `
    <path stroke-linecap="round" stroke-linejoin="round"
          d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166
             m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79
             m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165
             m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916
             c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 00-3.32 0
             c-1.18.067-2.09.921-2.09 2.201v.916
             m7.5 0a48.667 48.667 0 00-7.5 0"/>
  `
};

const menuItems = [
  {
    label : 'مدیریت ساختار سطوح و سقف‌ها',
    icon  : icons.sliders,
    action: () => App.limitsManager.openModal(),
    id    : 'open-limits'
  },
  {
    label : 'به‌روزرسانی سقف‌ها (Excel)',
    icon  : icons.upload,
    action: () => document.getElementById('limitsFileInput')?.click(),
    id    : 'update-limits-excel'
  },
  { divider: true },
  {
    label : 'شروع مجدد (پاک کردن جلسه)',
    icon  : icons.trash,
    danger: true,
    action: () => window.clearStoredData && window.clearStoredData(),
    id    : 'clear-session'
  }
];

menuItems.forEach(item => {
  if (item.divider) {
    dropdown.insertAdjacentHTML('beforeend', '<div class="data-mgmt-divider"></div>');
  } else {
    const btn = document.createElement('button');
    btn.className = 'data-mgmt-item' + (item.danger ? ' danger' : '');
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" fill="none"
           viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor">
        ${item.icon}
      </svg>
      <span>${item.label}</span>
    `;
    btn.addEventListener('click', () => { item.action(); closeMenu(); });
    if (item.id) btn.dataset.action = item.id; // برای تست و انتخاب
    dropdown.appendChild(btn);
  }
});

    const backdrop = document.createElement('div');
    backdrop.className = 'data-mgmt-backdrop';
    
    wrapper.append(trigger, dropdown);
    document.body.appendChild(backdrop);

    const openMenu = () => { trigger.classList.add('active'); dropdown.classList.add('show'); backdrop.classList.add('show'); };
    const closeMenu = () => { trigger.classList.remove('active'); dropdown.classList.remove('show'); backdrop.classList.remove('show'); };
    
    trigger.addEventListener('click', (e) => { 
        e.stopPropagation(); 
        dropdown.classList.contains('show') ? closeMenu() : openMenu(); 
    });

    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { 
        if (e.key === 'Escape' && dropdown.classList.contains('show')) closeMenu(); 
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDataManagementMenu);
  } else {
    initDataManagementMenu();
  }
})();