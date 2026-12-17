import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboardPage({ onNotify }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/dashboard/overview/')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => onNotify?.(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [onNotify]);

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <span>در حال بارگذاری داشبورد مدیریت...</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="content-body">
      <section className="greeting-area" aria-label="خلاصه مدیریتی و دسترسی سریع">
        <div className="greeting-text">
          <div className="greeting-kicker">
            <i className="fa-solid fa-school-flag" aria-hidden="true"></i>
            <span>پنل مدیریت مرکزی مکتب</span>
          </div>
          <h1>
            خوش آمدید، {user?.name ? `${user.name} ${user.last_name || ''}`.trim() : 'مدیر محترم'}
          </h1>
          <span className="date">
            <i className="fa-regular fa-calendar-check" aria-hidden="true"></i>
            <span>تقویم هجری شمسی: {data.jalali_date_str}</span>
            {data.active_academic_year && (
              <>
                <span aria-hidden="true">•</span>
                <span>سال تعلیمی {data.active_academic_year.year} هـ.ش</span>
              </>
            )}
          </span>
        </div>
        <div className="action-buttons">
          <Link to="/dashboard/attendance?tab=sheet" className="btn btn-primary">
            <i className="fa-solid fa-calendar-plus" aria-hidden="true"></i>
            <span>ثبت حاضری جدید</span>
          </Link>
          <Link to="/dashboard/students?action=new" className="btn btn-outline">
            <i className="fa-solid fa-user-plus" aria-hidden="true"></i>
            <span>ثبت‌نام دانش‌آموز جدید</span>
          </Link>
        </div>
      </section>

      <div className="dashboard-section-header">
        <h2 className="dashboard-section-title">
          <i className="fa-solid fa-chart-simple" aria-hidden="true"></i>
          <span>شاخص‌های کلیدی تعلیمی و اداری</span>
        </h2>
      </div>
      <div className="stats-row">
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">کل شاگردان</span>
              <span className="stat-number">{data.students_count}</span>
            </div>
            <div className="stat-icon green" aria-hidden="true">
              <i className="fa-solid fa-user-graduate"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/students" className="stat-link">
              <span>مشاهده لیست شاگردان</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">
                میانگین حاضری مکتب <span className="tag-today">سالیانه</span>
              </span>
              <span className="stat-number">{data.overall_attendance_rate}٪</span>
            </div>
            <div className="stat-icon yellow" aria-hidden="true">
              <i className="fa-solid fa-chart-pie"></i>
            </div>
          </div>
          <div className="stat-progress" role="progressbar" aria-valuenow={data.overall_attendance_rate} aria-valuemin={0} aria-valuemax={100}>
            <div className="progress-bar" style={{ width: `${data.overall_attendance_rate}%` }}></div>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">اساتید و کارمندان</span>
              <span className="stat-number">{data.teachers_count}</span>
            </div>
            <div className="stat-icon blue" aria-hidden="true">
              <i className="fa-solid fa-chalkboard-user"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/workers" className="stat-link">
              <span>کادر علمی و اداری</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">صنف‌های فعال</span>
              <span className="stat-number">{data.classes_count}</span>
            </div>
            <div className="stat-icon red" aria-hidden="true">
              <i className="fa-solid fa-school"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/classes" className="stat-link">
              <span>تمام شعبات و پایه‌ها</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>
      </div>

      <div className="dashboard-section-header">
        <h2 className="dashboard-section-title">
          <i className="fa-solid fa-coins" aria-hidden="true"></i>
          <span>شاخص‌های مالی، برنامه درسی و امتحانات</span>
        </h2>
      </div>
      <div className="stats-row">
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">عواید وصول‌شده فیس</span>
              <span className="stat-number stat-number-currency">
                {Number(data.fee_collected).toLocaleString()}<small className="stat-unit">افغانی</small>
              </span>
            </div>
            <div className="stat-icon green" aria-hidden="true">
              <i className="fa-solid fa-hand-holding-dollar"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/finance" className="stat-link">
              <span>مدیریت مالی و فیس‌ها</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">موجودی خالص صندوق</span>
              <span className="stat-number stat-number-currency">
                {Number(data.net_balance).toLocaleString()}<small className="stat-unit">افغانی</small>
              </span>
            </div>
            <div className="stat-icon blue" aria-hidden="true">
              <i className="fa-solid fa-wallet"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/finance?tab=report" className="stat-link">
              <span>گزارش تراز مالی</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">ساعات درسی تنظیم‌شده</span>
              <span className="stat-number">
                {data.timetable_count}<small className="stat-unit">ساعت/هفته</small>
              </span>
            </div>
            <div className="stat-icon yellow" aria-hidden="true">
              <i className="fa-solid fa-calendar-week"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/timetable?mode=master" className="stat-link">
              <span>تقسیم اوقات عمومی مکتب</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info">
              <span className="stat-label">نمرات ثبت‌شده شقه</span>
              <span className="stat-number">{data.shaqqa_count}</span>
            </div>
            <div className="stat-icon red" aria-hidden="true">
              <i className="fa-solid fa-file-signature"></i>
            </div>
          </div>
          <div className="stat-footer">
            <Link to="/dashboard/exams?tab=jadwal" className="stat-link">
              <span>جدول نتایج صنف‌ها</span>
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            </Link>
          </div>
        </article>
      </div>

      <div className="dashboard-grid">
        <div className="col-left">
          <section className="card" aria-label="دسترسی سریع عملیاتی">
            <div className="card-header border-bottom">
              <h3>
                <span className="card-header-icon amber" aria-hidden="true"><i className="fa-solid fa-bolt"></i></span>
                <span>دسترسی سریع عملیاتی</span>
              </h3>
            </div>
            <div className="quick-access-list">
              <Link to="/dashboard/exams?tab=shaqqa" className="qa-item">
                <div className="qa-icon-box green" aria-hidden="true"><i className="fa-solid fa-file-pen"></i></div>
                <div className="qa-content">
                  <strong>ثبت شقه نمرات امتحانات</strong>
                  <span>ورود نمرات چهارونیم ماهه و سالانه مطابق طرزالعمل</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>

              <Link to="/dashboard/timetable" className="qa-item">
                <div className="qa-icon-box blue" aria-hidden="true"><i className="fa-solid fa-calendar-days"></i></div>
                <div className="qa-content">
                  <strong>تقسیم اوقات دروس صنوف</strong>
                  <span>جدول ۶ روزه شنبه تا پنج‌شنبه با زنگ تفریح</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>

              <Link to="/dashboard/finance" className="qa-item">
                <div className="qa-icon-box orange" aria-hidden="true"><i className="fa-solid fa-receipt"></i></div>
                <div className="qa-content">
                  <strong>امور مالی و رسید فیس</strong>
                  <span>صدور قبض فیس و ثبت مصارف اداری مکتب</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>

              <Link to="/dashboard/exams?tab=jadwal" className="qa-item">
                <div className="qa-icon-box blue" aria-hidden="true"><i className="fa-solid fa-table-list"></i></div>
                <div className="qa-content">
                  <strong>جدول نتایج صنف‌ها (شقه عمومی)</strong>
                  <span>مجموع نمرات، فیصدی، اول تا سوم نمره و نتیجه نهایی</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>

              <Link to="/dashboard/students?action=new" className="qa-item">
                <div className="qa-icon-box green" aria-hidden="true"><i className="fa-solid fa-user-plus"></i></div>
                <div className="qa-content">
                  <strong>ثبت‌نام شاگرد جدید</strong>
                  <span>فرم پذیرش اساس و مشخصات هویتی و سکونت</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>

              <Link to="/dashboard/attendance?tab=sheet" className="qa-item">
                <div className="qa-icon-box red" aria-hidden="true"><i className="fa-solid fa-clipboard-check"></i></div>
                <div className="qa-content">
                  <strong>ثبت حاضری ماهوار</strong>
                  <span>ورود و ویرایش روزهای حضور و غیاب صنف‌ها</span>
                </div>
                <i className="fa-solid fa-chevron-left qa-arrow" aria-hidden="true"></i>
              </Link>
            </div>
          </section>
        </div>

        <div className="col-right">
          <section className="card dashboard-table-wrap" aria-label="آخرین دانش‌آموزان ثبت‌شده">
            <div className="card-header border-bottom">
              <h3>
                <span className="card-header-icon blue" aria-hidden="true"><i className="fa-solid fa-user-graduate"></i></span>
                <span>آخرین دانش‌آموزان ثبت‌شده</span>
              </h3>
              <Link to="/dashboard/students" className="view-all">
                <span>مشاهده همه شاگردان</span>
                <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
              </Link>
            </div>

            {data.recent_students?.length > 0 ? (
              <div className="table-responsive">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>نام و تخلص</th>
                      <th>نام پدر</th>
                      <th style={{ textAlign: 'center' }}>کد اساس</th>
                      <th style={{ textAlign: 'center' }}>شماره تماس</th>
                      <th style={{ textAlign: 'center' }}>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_students.map((st) => (
                      <tr key={st.id}>
                        <td>
                          <div className="student-inline-cell">
                            <span className="student-inline-avatar" aria-hidden="true">
                              <i className="fa-solid fa-user"></i>
                            </span>
                            <span>{st.name}</span>
                          </div>
                        </td>
                        <td style={{ color: '#475569' }}>{st.fname}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="code-pill">{st.school_id}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="phone-ltr">{st.phone || '—'}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <Link to={`/dashboard/students?view=${st.id}`} className="table-action-pill">
                            <span>مشاهده پرونده</span>
                            <i className="fa-solid fa-eye" aria-hidden="true"></i>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: '#94a3b8', textAlign: 'center', padding: '24px' }}>
                هیچ دانش‌آموزی در سیستم ثبت نشده است.
              </p>
            )}
          </section>

          {data.recent_classes?.length > 0 && (
            <section className="card" aria-label="صنف‌های فعال و نگران‌ها">
              <div className="card-header border-bottom">
                <h3>
                  <span className="card-header-icon green" aria-hidden="true"><i className="fa-solid fa-chalkboard"></i></span>
                  <span>خلاصه صنف‌ها و نگران‌های صنف</span>
                </h3>
                <Link to="/dashboard/classes" className="view-all">
                  <span>مدیریت صنف‌ها</span>
                  <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                </Link>
              </div>
              <div className="recent-classes-grid">
                {data.recent_classes.map((cls) => (
                  <Link key={cls.id} to={`/dashboard/classes?view=${cls.id}`} className="class-summary-tile">
                    <div>
                      <div className="class-summary-title">صنف {cls.alpha_grade} — شعبه {cls.section}</div>
                      <div className="class-summary-sub">
                        <span>
                          <i className="fa-solid fa-user-tie" aria-hidden="true"></i>{' '}
                          {cls.guidence_name ? `نگران: ${cls.guidence_name}` : 'بدون نگران'}
                        </span>
                        {cls.capacity ? <span>• ظرفیت: {cls.capacity} نفر</span> : null}
                      </div>
                    </div>
                    <span className="class-turn-badge">{cls.turn || `صنف ${cls.grade}`}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
