import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ADMIN_SECTIONS = [
  {
    label: 'بخش اصلی',
    items: [
      { to: '/dashboard', icon: 'fa-table-columns', title: 'داشبورد مدیریت', end: true },
      { to: '/teachers', icon: 'fa-chalkboard-user', title: 'پورتال اساتید' },
    ],
  },
  {
    label: 'کادر و متعلمین',
    items: [
      { to: '/dashboard/students', icon: 'fa-user-graduate', title: 'شاگردان (متعلمین)' },
      { to: '/dashboard/workers', icon: 'fa-users', title: 'کارمندان و اساتید' },
      { to: '/dashboard/classes', icon: 'fa-chalkboard', title: 'صنف‌ها و شعبات' },
    ],
  },
  {
    label: 'امور تعلیمی و امتحانات',
    items: [
      { to: '/dashboard/attendance', icon: 'fa-calendar-check', title: 'حاضری و غیاب' },
      { to: '/dashboard/timetable', icon: 'fa-calendar-week', title: 'تقسیم اوقات درسی' },
      { to: '/dashboard/subjects', icon: 'fa-book-open-reader', title: 'مضامین و نصاب تعلیمی' },
      { to: '/dashboard/assessments', icon: 'fa-regular fa-file-lines', title: 'ارزیابی‌های ماهوار', rawIcon: true },
      { to: '/dashboard/exams', icon: 'fa-trophy', title: 'مدیریت امتحانات و شقه' },
    ],
  },
  {
    label: 'امور مالی و اداری',
    items: [
      { to: '/dashboard/finance', icon: 'fa-coins', title: 'امور مالی، مصارف و بیلان' },
    ],
  },
];

const TEACHER_SECTIONS = [
  {
    label: 'فعالیت‌های درسی',
    items: [
      { to: '/teachers', icon: 'fa-house-chimney', title: 'کارتابل و داشبورد استاد', end: true },
      { to: '/teachers/attendance', icon: 'fa-calendar-check', title: 'ثبت حاضری صنف' },
      { to: '/teachers/assessment', icon: 'fa-star-half-stroke', title: 'ارزیابی ماهوار شاگردان' },
      { to: '/teachers/shaqqa', icon: 'fa-file-signature', title: 'شقه نمرات امتحانات معارف' },
    ],
  },
  {
    label: 'برنامه و صنف‌ها',
    items: [
      { to: '/teachers/timetable', icon: 'fa-calendar-days', title: 'تقسیم اوقات تدریس و صنف' },
      { to: '/teachers/students', icon: 'fa-user-graduate', title: 'لیست شاگردان صنوف' },
      { to: '/teachers/profile', icon: 'fa-id-card', title: 'مشخصات و پروفایل من' },
    ],
  },
];

export default function Layout({ mode = 'admin', children, flashMessage, onDismissFlash }) {
  const { user, academicMeta, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const sections = mode === 'teacher' ? TEACHER_SECTIONS : ADMIN_SECTIONS;

  const handleGlobalSearch = (e) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      const target = mode === 'teacher'
        ? `/teachers/students?search=${encodeURIComponent(globalSearch.trim())}`
        : `/dashboard/students?search=${encodeURIComponent(globalSearch.trim())}`;
      navigate(target);
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">پرش به محتوای اصلی</a>
      <div className="app-container">
        <div
          className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden={!sidebarOpen}
        />

        <aside className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`} id="sidebar" aria-label="منوی اصلی ناوبری">
          <div className="sidebar-header">
            <div className="logo-wrapper">
              <img className="side-logo" src="/assets/logo.png" alt="لوگوی مکتب" />
            </div>
            <div className="brand-text">
              <h4>لیسه عالی اهل بیت (ص)</h4>
              <span style={mode === 'teacher' ? { color: '#60a5fa', fontWeight: 700 } : undefined}>
                {mode === 'teacher' ? 'کارتابل اختصاصی اساتید' : 'سامانه مدیریت و نظارت تعلیمی'}
              </span>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="بستن منو"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="بخش‌های سامانه">
            {sections.map((sec) => (
              <React.Fragment key={sec.label}>
                <div className="nav-section-label">{sec.label}</div>
                <ul>
                  {sec.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={Boolean(item.end)}
                        className={({ isActive }) => (isActive ? 'active-nav-link' : undefined)}
                        onClick={() => setSidebarOpen(false)}
                      >
                        <i
                          className={item.rawIcon ? item.icon : `fa-solid ${item.icon}`}
                          aria-hidden="true"
                        ></i>
                        <span>{item.title}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </React.Fragment>
            ))}

            {mode === 'teacher' && user?.is_staff && (
              <>
                <div className="nav-section-label">مدیریت کل</div>
                <ul>
                  <li>
                    <NavLink to="/dashboard" onClick={() => setSidebarOpen(false)} style={{ color: '#93c5fd' }}>
                      <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>
                      <span>بازگشت به پنل مدیریت</span>
                    </NavLink>
                  </li>
                </ul>
              </>
            )}
          </nav>

          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-info">
                <div className="user-avatar-badge" aria-hidden="true">
                  <i className={`fa-solid ${mode === 'teacher' ? 'fa-chalkboard-user' : 'fa-user-shield'}`}></i>
                </div>
                <div className="user-meta">
                  <span className="user-display-name">
                    {mode === 'teacher'
                      ? (user?.teacher_name ? `استاد ${user.teacher_name}` : 'استاد محترم')
                      : (user?.name ? `${user.name} ${user.last_name || ''}`.trim() : 'مدیریت مکتب')}
                  </span>
                  <span className="user-role-sub">
                    {mode === 'teacher' ? 'کادر تدریسی مکتب' : 'مسئول اداری'}
                  </span>
                </div>
              </div>
              <span className="badge">{mode === 'teacher' ? 'استاد' : 'مدیر'}</span>
            </div>
          </div>
        </aside>

        <main className="base-container" id="main-content" tabIndex={-1}>
          <header className="top-header">
            <div className="header-right-side">
              <button
                type="button"
                className="btn-hamburger"
                onClick={() => setSidebarOpen(true)}
                aria-label="باز کردن منوی ناوبری"
                aria-controls="sidebar"
                aria-expanded={sidebarOpen}
              >
                <i className="fa-solid fa-bars" aria-hidden="true"></i>
              </button>
              <div className="mobile-brand-title">
                {mode === 'teacher' ? 'پورتال اساتید | لیسه اهل بیت (ص)' : 'لیسه عالی اهل بیت (ص)'}
              </div>
              <div className="search-wrapper">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                <input
                  type="search"
                  placeholder="جستجوی شاگرد (Enter)..."
                  aria-label="جستجو در سامانه"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={handleGlobalSearch}
                />
              </div>
            </div>

            <div className="left-actions">
              {academicMeta?.active_academic_year && (
                <div className="academic-year-pill" title="سال تعلیمی فعال">
                  <i className="fa-solid fa-graduation-cap" aria-hidden="true"></i>
                  <span>سال {academicMeta.active_academic_year.year} هـ.ش</span>
                </div>
              )}
              {academicMeta?.jalali_date_str && (
                <div className="academic-date-pill" title="تاریخ امروز">
                  <i className="fa-regular fa-calendar-days" aria-hidden="true"></i>
                  <span>{academicMeta.jalali_date_str}</span>
                </div>
              )}
              <button
                type="button"
                className="btn-logout"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                title="خروج از حساب کاربری"
              >
                <span>خروج</span>
                <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true"></i>
              </button>
            </div>
          </header>

          {flashMessage && (
            <div className="messages-container" role="status" aria-live="polite">
              <div className={`alert alert-${flashMessage.type || 'success'}`}>
                <div className="alert-icon">
                  <i
                    className={`fa-solid ${
                      flashMessage.type === 'error'
                        ? 'fa-circle-exclamation'
                        : flashMessage.type === 'warning'
                        ? 'fa-triangle-exclamation'
                        : 'fa-circle-check'
                    }`}
                    aria-hidden="true"
                  ></i>
                  <span>{flashMessage.text}</span>
                </div>
                <button type="button" className="alert-close" aria-label="بستن پیام" onClick={onDismissFlash}>
                  &times;
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </>
  );
}
