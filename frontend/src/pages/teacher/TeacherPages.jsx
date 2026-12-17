import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

function TeacherHero({ data, title, subtitle, selectedTeacherId, onTeacherChange }) {
  const { user } = useAuth();
  const teacher = data?.teacher;
  if (!teacher) return null;

  return (
    <>
      <div className="teacher-hero-card">
        <div className="teacher-hero-info">
          <div className="teacher-avatar-circle">
            <i className="fa-solid fa-chalkboard-user" aria-hidden="true"></i>
          </div>
          <div>
            <h1 className="teacher-details-title">
              {title || `استاد ${teacher.name} ${teacher.last_name}`}
              {teacher.guidance_class && (
                <span className="teacher-guidance-badge">
                  <i className="fa-solid fa-user-shield" aria-hidden="true"></i> نگران صنف {teacher.guidance_class.alpha_grade} - {teacher.guidance_class.section}
                </span>
              )}
            </h1>
            <div className="teacher-meta-row">
              <span className="teacher-meta-item"><i className="fa-solid fa-user-tie"></i> {teacher.name} {teacher.last_name}</span>
              {teacher.phone && <span className="teacher-meta-item"><i className="fa-solid fa-phone"></i> {teacher.phone}</span>}
              {data.academic_year && <span className="teacher-meta-item"><i className="fa-solid fa-calendar-alt"></i> سال تعلیمی {data.academic_year.year} هـ.ش</span>}
              {subtitle && <span className="teacher-meta-item">{subtitle}</span>}
            </div>
          </div>
        </div>
        <div className="teacher-hero-actions">
          {user?.is_staff && data.all_teachers?.length > 0 && (
            <div className="teacher-switcher-form">
              <label htmlFor="t-switch">تعویض استاد:</label>
              <select
                id="t-switch"
                value={selectedTeacherId || teacher.id}
                onChange={(e) => onTeacherChange(e.target.value)}
              >
                {data.all_teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </div>
          )}
          <Link to="/teachers/timetable" className="btn-mini btn-mini-primary" style={{ background: '#ffffff', color: '#1e3a8a', padding: '8px 14px' }}>
            <i className="fa-solid fa-calendar-week"></i> تقسیم اوقات من
          </Link>
        </div>
      </div>

      <div className="teacher-subnav">
        <NavLink to="/teachers" end className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-house-chimney"></i> کارتابل استاد</NavLink>
        <NavLink to="/teachers/attendance" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-calendar-check"></i> ثبت حاضری صنف</NavLink>
        <NavLink to="/teachers/assessment" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-star-half-stroke"></i> ارزیابی ماهوار</NavLink>
        <NavLink to="/teachers/shaqqa" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-file-signature"></i> شقه نمرات امتحانات</NavLink>
        <NavLink to="/teachers/timetable" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-calendar-days"></i> تقسیم اوقات</NavLink>
        <NavLink to="/teachers/students" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-user-graduate"></i> لیست شاگردان</NavLink>
        <NavLink to="/teachers/profile" className={({ isActive }) => `teacher-nav-pill ${isActive ? 'active' : ''}`}><i className="fa-solid fa-id-card"></i> پروفایل من</NavLink>
      </div>
    </>
  );
}

export function TeacherDashboardPage({ onNotify }) {
  const [teacherId, setTeacherId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const qs = teacherId ? `?teacher_id=${teacherId}` : '';
    api.get(`/teacher-portal/dashboard/${qs}`)
      .then(setData)
      .catch((err) => onNotify?.(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [teacherId, onNotify]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="page-loader"><div className="spinner"></div><span>در حال بارگذاری کارتابل استاد...</span></div>;
  if (!data) return null;

  return (
    <div className="content-body">
      <TeacherHero data={data} selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="stats-row">
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info"><span className="stat-label">ساعات تدریس در هفته</span><span className="stat-number">{data.kpis.weekly_hours}<small className="stat-unit">ساعت</small></span></div>
            <div className="stat-icon blue"><i className="fa-solid fa-clock"></i></div>
          </div>
          <div className="stat-footer"><span>مجموع کریدت‌های درسی مصوب</span></div>
        </article>
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info"><span className="stat-label">صنوف تحت تدریس</span><span className="stat-number">{data.kpis.teaching_classes_count}</span></div>
            <div className="stat-icon green"><i className="fa-solid fa-chalkboard"></i></div>
          </div>
          <div className="stat-footer"><span>صنوف مختلف در تقسیم اوقات</span></div>
        </article>
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info"><span className="stat-label">مضامین تخصصی</span><span className="stat-number">{data.kpis.teaching_subjects_count}</span></div>
            <div className="stat-icon yellow"><i className="fa-solid fa-book-open"></i></div>
          </div>
          <div className="stat-footer"><span>عناوین کتب درسی معارف</span></div>
        </article>
        <article className="stat-card">
          <div className="stat-card-top">
            <div className="stat-info"><span className="stat-label">مجموع شاگردان</span><span className="stat-number">{data.kpis.total_students}</span></div>
            <div className="stat-icon red"><i className="fa-solid fa-users"></i></div>
          </div>
          <div className="stat-footer"><span>شاگردان شامل در صنوف استاد</span></div>
        </article>
      </div>

      <div className="today-schedule-container">
        <div className="section-title-row">
          <div>
            <h2 className="section-title"><i className="fa-solid fa-calendar-day text-primary"></i> برنامه تدریس امروز ({data.today_schedule?.day_name})</h2>
            <span className="section-subtitle">تاریخ: <strong>{data.today_str}</strong> | ساعات تدریس امروز: <strong>{data.today_schedule?.active_periods_count || 0} ساعت</strong></span>
          </div>
        </div>
        {data.today_schedule?.is_holiday ? (
          <div className="period-card is-holiday">
            <h3 style={{ color: '#166534', marginBottom: '6px' }}>امروز جمعه - رخصتی رسمی عمومی مکاتب</h3>
            <p style={{ color: '#4b5563' }}>{data.today_schedule.holiday_note}</p>
          </div>
        ) : (
          <div className="periods-grid">
            {(data.today_schedule?.periods || []).map((p, i) => (
              <div key={i} className={`period-card ${p.is_recess ? 'is-recess' : p.has_class ? 'has-class' : ''}`}>
                <div className="period-header">
                  <span className="period-badge">{p.is_recess ? 'تفریح' : `ساعت ${p.period_num}`}</span>
                  <span className="period-time">{p.time_slot}</span>
                </div>
                {p.is_recess ? (
                  <div style={{ fontWeight: 800, color: '#92400e', marginTop: '8px' }}>زنگ تفریح عمومی</div>
                ) : p.has_class ? (
                  <>
                    <div className="period-subject-name">{p.subject_name}</div>
                    <div className="period-class-badge">صنف {p.class_name}</div>
                  </>
                ) : (
                  <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '8px' }}>ساعت آزاد</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="teacher-table-card">
        <div className="table-header-bar"><h3 className="section-title">صنوف تحت مسوولیت استاد</h3></div>
        <div className="assigned-classes-grid">
          {(data.assigned_classes || []).map((c) => (
            <div key={c.id} className="assigned-class-card">
              <div>
                <div className="assigned-class-header">
                  <div>
                    <h4 className="assigned-class-title">صنف {c.alpha_grade} - شعبه {c.section}</h4>
                    <div className="assigned-class-meta"><span>پایه {c.grade}</span></div>
                  </div>
                </div>
                <div className="subject-pills-list">
                  {(data.assigned_subjects || []).map((s) => <span key={s.id} className="subject-mini-pill">{s.name}</span>)}
                </div>
              </div>
              <div className="assigned-class-actions">
                <Link to={`/teachers/attendance?class_id=${c.id}`} className="btn-mini btn-mini-primary">حاضری</Link>
                <Link to={`/teachers/assessment?class_id=${c.id}`} className="btn-mini btn-mini-success">ارزیابی</Link>
                <Link to={`/teachers/shaqqa?class_id=${c.id}`} className="btn-mini btn-mini-amber">شقه نمرات</Link>
                <Link to={`/teachers/timetable?scope=class&class_id=${c.id}`} className="btn-mini btn-mini-primary">تقسیم اوقات</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TeacherAttendancePage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const [teacherId, setTeacherId] = useState('');
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [monthId, setMonthId] = useState('');
  const [data, setData] = useState(null);
  const [allDays, setAllDays] = useState(24);
  const [rows, setRows] = useState([]);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (teacherId) qs.set('teacher_id', teacherId);
    if (classId) qs.set('class_id', classId);
    if (monthId) qs.set('month_id', monthId);
    api.get(`/teacher-portal/attendance/?${qs.toString()}`).then((res) => {
      setData(res);
      setAllDays(res.default_all_days || 24);
      setRows(res.student_rows || []);
      if (!classId && res.selected_class_id) setClassId(String(res.selected_class_id));
      if (!monthId && res.selected_month_id) setMonthId(String(res.selected_month_id));
    }).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, classId, monthId, onNotify]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/teacher-portal/attendance/', {
        teacher_id: teacherId || data?.teacher?.id,
        class_id: classId,
        month_id: monthId,
        all_days: allDays,
        rows: rows.map((r) => ({ student_id: r.student.id, present: r.present, absent: r.absent, sick: r.sick, excused: r.excused })),
      });
      onNotify?.(res.detail, 'success');
      load();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div className="content-body">
      <TeacherHero data={data} title="ثبت و مدیریت حاضری صنف" selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="teacher-filter-card">
        <div className="filter-grid">
          <div className="filter-group">
            <label>انتخاب صنف</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)}>
              {(data.assigned_classes || []).map((c) => <option key={c.id} value={c.id}>صنف {c.alpha_grade} - {c.section}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>ماه تعلیمی</label>
            <select value={monthId} onChange={(e) => setMonthId(e.target.value)}>
              {(data.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>ایام تعلیمی ماه</label>
            <input type="number" min={1} max={31} value={allDays} onChange={(e) => setAllDays(Math.max(1, Number(e.target.value) || 24))} />
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="teacher-table-card">
        <div className="table-header-bar">
          <h3 className="section-title">جدول حاضری شاگردان</h3>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn-mini btn-mini-success" onClick={() => setRows((prev) => prev.map((r) => ({ ...r, present: allDays, absent: 0, sick: 0, excused: 0 })))}>
              حاضر کردن همه
            </button>
            <button type="submit" className="btn btn-primary">ذخیره کارنامه حاضری</button>
          </div>
        </div>
        <div className="table-responsive">
          <table className="teacher-data-table">
            <thead><tr><th>#</th><th>شاگرد</th><th>اساس</th><th>حاضر</th><th>غیرحاضر</th><th>مریض</th><th>رخصت</th><th>فیصدی</th></tr></thead>
            <tbody>
              {rows.map((r, idx) => {
                const pct = allDays > 0 ? Math.min(100, Math.round((r.present / allDays) * 100)) : 0;
                return (
                  <tr key={r.student.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{r.student.name}</strong> (ولد: {r.student.fname})</td>
                    <td>{r.student.school_id}</td>
                    <td><input type="number" min={0} max={31} className="table-input" value={r.present} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, present: Number(e.target.value) || 0 } : x)))} /></td>
                    <td><input type="number" min={0} max={31} className="table-input" value={r.absent} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, absent: Number(e.target.value) || 0 } : x)))} /></td>
                    <td><input type="number" min={0} max={31} className="table-input" value={r.sick} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, sick: Number(e.target.value) || 0 } : x)))} /></td>
                    <td><input type="number" min={0} max={31} className="table-input" value={r.excused} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, excused: Number(e.target.value) || 0 } : x)))} /></td>
                    <td><span className={`status-badge ${pct >= 75 ? 'passed' : pct >= 50 ? 'conditional' : 'failed'}`}>{pct}%</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </form>
    </div>
  );
}

export function TeacherAssessmentPage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const [teacherId, setTeacherId] = useState('');
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [subjectId, setSubjectId] = useState('');
  const [monthId, setMonthId] = useState('');
  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (teacherId) qs.set('teacher_id', teacherId);
    if (classId) qs.set('class_id', classId);
    if (subjectId) qs.set('subject_id', subjectId);
    if (monthId) qs.set('month_id', monthId);
    api.get(`/teacher-portal/assessment/?${qs.toString()}`).then((res) => {
      setData(res);
      setRows(res.student_rows || []);
      if (!classId && res.selected_class_id) setClassId(String(res.selected_class_id));
      if (!subjectId && res.selected_subject_id) setSubjectId(String(res.selected_subject_id));
      if (!monthId && res.selected_month_id) setMonthId(String(res.selected_month_id));
    }).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, classId, subjectId, monthId, onNotify]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/teacher-portal/assessment/', {
        teacher_id: teacherId || data?.teacher?.id,
        class_id: classId,
        subject_id: subjectId,
        month_id: monthId,
        rows: rows.map((r) => ({ student_id: r.student.id, score: r.score, max_score: r.max_score })),
      });
      onNotify?.(res.detail, 'success');
      load();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div className="content-body">
      <TeacherHero data={data} title="ثبت ارزیابی‌های ماهوار" selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="teacher-filter-card">
        <div className="filter-grid">
          <div className="filter-group"><label>صنف</label><select value={classId} onChange={(e) => setClassId(e.target.value)}>{(data.assigned_classes || []).map((c) => <option key={c.id} value={c.id}>صنف {c.alpha_grade} - {c.section}</option>)}</select></div>
          <div className="filter-group"><label>مضمون</label><select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>{(data.assigned_subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="filter-group"><label>ماه</label><select value={monthId} onChange={(e) => setMonthId(e.target.value)}>{(data.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        </div>
      </div>

      <form onSubmit={handleSave} className="teacher-table-card">
        <div className="table-header-bar">
          <h3 className="section-title">ورود نمرات ارزیابی ماهوار</h3>
          <button type="submit" className="btn btn-primary">ذخیره نمرات ارزیابی</button>
        </div>
        <div className="table-responsive">
          <table className="teacher-data-table">
            <thead><tr><th>#</th><th>شاگرد</th><th>اساس</th><th>نمره کسب‌شده</th><th>نمره اعظمی</th><th>فیصدی</th></tr></thead>
            <tbody>
              {rows.map((r, idx) => {
                const pct = r.score !== '' && r.max_score > 0 ? Math.round((Number(r.score) / Number(r.max_score)) * 100) : 0;
                return (
                  <tr key={r.student.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{r.student.name}</strong> (ولد: {r.student.fname})</td>
                    <td>{r.student.school_id}</td>
                    <td><input type="number" min={0} max={100} className="table-input" value={r.score} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, score: e.target.value } : x)))} /></td>
                    <td><input type="number" min={1} max={100} className="table-input" value={r.max_score} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, max_score: e.target.value } : x)))} /></td>
                    <td><span className={`status-badge ${pct >= 75 ? 'passed' : pct >= 50 ? 'conditional' : 'failed'}`}>{pct}%</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </form>
    </div>
  );
}

export function TeacherShaqqaPage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const [teacherId, setTeacherId] = useState('');
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [subjectId, setSubjectId] = useState('');
  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (teacherId) qs.set('teacher_id', teacherId);
    if (classId) qs.set('class_id', classId);
    if (subjectId) qs.set('subject_id', subjectId);
    api.get(`/teacher-portal/shaqqa/?${qs.toString()}`).then((res) => {
      setData(res);
      setRows(res.matrix?.rows || []);
      if (!classId && res.selected_class_id) setClassId(String(res.selected_class_id));
      if (!subjectId && res.selected_subject_id) setSubjectId(String(res.selected_subject_id));
    }).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, classId, subjectId, onNotify]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/teacher-portal/shaqqa/', {
        teacher_id: teacherId || data?.teacher?.id,
        class_id: classId,
        subject_id: subjectId,
        rows: rows.map((r) => ({
          student_id: r.student.id,
          midterm: r.midterm,
          final: r.final,
          conditional: r.conditional,
          is_mahroom: r.is_mahroom,
          is_mazrati: r.is_mazrati,
          notes: r.notes,
        })),
      });
      onNotify?.(res.detail, 'success');
      load();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div className="content-body">
      <TeacherHero data={data} title="شقه نمرات امتحانات معارف" selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="teacher-filter-card">
        <div className="filter-grid">
          <div className="filter-group"><label>صنف</label><select value={classId} onChange={(e) => setClassId(e.target.value)}>{(data.assigned_classes || []).map((c) => <option key={c.id} value={c.id}>صنف {c.alpha_grade} - {c.section}</option>)}</select></div>
          <div className="filter-group"><label>مضمون</label><select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>{(data.assigned_subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        </div>
      </div>

      <form onSubmit={handleSave} className="teacher-table-card">
        <div className="table-header-bar">
          <h3 className="section-title">شقه دیجیتال (چهارونیم ماهه ۴۰ + سالانه ۶۰)</h3>
          <button type="submit" className="btn btn-primary">ثبت نهایی شقه نمرات</button>
        </div>
        <div className="table-responsive">
          <table className="teacher-data-table">
            <thead><tr><th>#</th><th>شاگرد</th><th>۴.۵ ماهه (۴۰)</th><th>سالانه (۶۰)</th><th>مجموع</th><th>نتیجه</th><th>مشروطی</th><th>محروم</th><th>معذرتی</th></tr></thead>
            <tbody>
              {rows.map((r, idx) => {
                const mid = Number(r.midterm || 0);
                const fin = Number(r.final || 0);
                const total = mid + fin;
                const passed = !r.is_mahroom && !r.is_mazrati && total >= 40 && fin >= 24;
                return (
                  <tr key={r.student.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{r.student.name}</strong> ({r.student.school_id})</td>
                    <td><input type="number" step="0.5" min={0} max={40} className="table-input" value={r.midterm} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, midterm: Math.min(40, Math.max(0, Number(e.target.value) || 0)) } : x)))} /></td>
                    <td><input type="number" step="0.5" min={0} max={60} className="table-input" value={r.final} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, final: Math.min(60, Math.max(0, Number(e.target.value) || 0)) } : x)))} /></td>
                    <td><strong>{total}</strong></td>
                    <td><span className={`status-badge ${r.is_mahroom ? 'mahroom' : passed ? 'passed' : 'conditional'}`}>{r.is_mahroom ? 'محروم' : r.is_mazrati ? 'معذرتی' : passed ? 'کامیاب' : 'مشروط'}</span></td>
                    <td><input type="number" step="0.5" min={0} max={100} className="table-input" value={r.conditional} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, conditional: e.target.value } : x)))} /></td>
                    <td><input type="checkbox" checked={Boolean(r.is_mahroom)} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, is_mahroom: e.target.checked } : x)))} /></td>
                    <td><input type="checkbox" checked={Boolean(r.is_mazrati)} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, is_mazrati: e.target.checked } : x)))} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </form>
    </div>
  );
}

export function TeacherTimetablePage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const [teacherId, setTeacherId] = useState('');
  const [scope, setScope] = useState(searchParams.get('scope') || 'my');
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams({ scope });
    if (teacherId) qs.set('teacher_id', teacherId);
    if (scope === 'class' && classId) qs.set('class_id', classId);
    api.get(`/teacher-portal/timetable/?${qs.toString()}`).then((res) => {
      setData(res);
      if (!classId && res.selected_class_id) setClassId(String(res.selected_class_id));
    }).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, scope, classId, onNotify]);

  useEffect(() => { load(); }, [load]);

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div className="content-body">
      <TeacherHero data={data} title={scope === 'class' ? 'تقسیم اوقات صنف نگران' : 'تقسیم اوقات تدریس هفتگی من'} selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="teacher-filter-card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div className="module-tabs">
          <button type="button" className={`module-tab-btn ${scope === 'my' ? 'active' : ''}`} onClick={() => setScope('my')}>تقسیم اوقات من</button>
          <button type="button" className={`module-tab-btn ${scope === 'class' ? 'active' : ''}`} onClick={() => setScope('class')}>تقسیم اوقات صنف</button>
        </div>
        {scope === 'class' && (
          <select className="input-control" style={{ maxWidth: '240px' }} value={classId} onChange={(e) => setClassId(e.target.value)}>
            {(data.assigned_classes || []).map((c) => <option key={c.id} value={c.id}>صنف {c.alpha_grade} - {c.section}</option>)}
          </select>
        )}
        <button type="button" className="btn btn-outline" onClick={() => window.print()}><i className="fa-solid fa-print"></i> چاپ تقسیم اوقات</button>
      </div>

      <div className="teacher-table-card">
        <div className="table-responsive">
          <table className="weekly-timetable-table">
            <thead>
              <tr>
                <th className="timetable-day-header">روز هفته</th>
                {(data.periods || []).map((p, idx) => (
                  <React.Fragment key={p.num}>
                    {idx === 3 && <th className="timetable-recess-col">تفریح</th>}
                    <th>ساعت {p.num}<br /><small>{p.time || p.time_slot}</small></th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.matrix?.days || []).map((day) => (
                <tr key={day.day_num}>
                  <td className="timetable-day-header">{day.day_name}</td>
                  {day.periods.map((slot, idx) => (
                    <React.Fragment key={idx}>
                      {idx === 3 && <td className="timetable-recess-col">تفریح</td>}
                      <td>
                        {slot ? (
                          <div className="timetable-cell-content">
                            <span className="timetable-cell-subject">{slot.subject_name}</span>
                            <span className="timetable-cell-class">{scope === 'my' ? slot.class_label : slot.teacher_name}</span>
                          </div>
                        ) : <span className="timetable-cell-empty">آزاد</span>}
                      </td>
                    </React.Fragment>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TeacherStudentsPage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const [teacherId, setTeacherId] = useState('');
  const [classId, setClassId] = useState(searchParams.get('class_id') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (teacherId) qs.set('teacher_id', teacherId);
    if (classId) qs.set('class_id', classId);
    if (search.trim()) qs.set('search', search.trim());
    api.get(`/teacher-portal/students/?${qs.toString()}`).then(setData).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, classId, search, onNotify]);

  useEffect(() => { load(); }, [load]);

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div className="content-body">
      <TeacherHero data={data} title="لیست شاگردان صنوف استاد" selectedTeacherId={teacherId || data.teacher.id} onTeacherChange={setTeacherId} />

      <div className="teacher-filter-card">
        <div className="filter-grid">
          <div className="filter-group">
            <label>صنف</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">همه صنوف استاد</option>
              {(data.assigned_classes || []).map((c) => <option key={c.id} value={c.id}>صنف {c.alpha_grade} - {c.section}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>جستجوی شاگرد</label>
            <input type="search" placeholder="نام، ولد یا نمبر اساس..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="teacher-table-card">
        <div className="table-responsive">
          <table className="teacher-data-table">
            <thead><tr><th>#</th><th>نام شاگرد</th><th>ولد</th><th>نمبر اساس</th><th>صنف</th><th>شماره تماس</th></tr></thead>
            <tbody>
              {(data.students || []).map((s, idx) => (
                <tr key={s.id}>
                  <td>{idx + 1}</td>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.fname}</td>
                  <td><span className="code-pill">{s.school_id}</span></td>
                  <td>{s.class_label}</td>
                  <td><span className="phone-ltr">{s.phone}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TeacherProfilePage({ onNotify }) {
  const [teacherId, setTeacherId] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    const qs = teacherId ? `?teacher_id=${teacherId}` : '';
    api.get(`/teacher-portal/dashboard/${qs}`).then(setData).catch((err) => onNotify?.(err.message, 'error'));
  }, [teacherId, onNotify]);

  if (!data) return <div className="page-loader"><div className="spinner"></div></div>;
  const t = data.teacher;

  return (
    <div className="content-body">
      <TeacherHero data={data} title={`پرونده استادی: ${t.name} ${t.last_name}`} selectedTeacherId={teacherId || t.id} onTeacherChange={setTeacherId} />
      <div className="teacher-table-card">
        <div className="table-header-bar"><h3 className="section-title">اطلاعات هویتی و پرسونلی استاد</h3></div>
        <div className="form-grid">
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>نام و تخلص</small><div><strong>{t.name} {t.last_name}</strong></div></div>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>نام پدر</small><div><strong>{t.fname}</strong></div></div>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>رشته تخصصی</small><div><strong>{t.major}</strong></div></div>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>مدرک تحصیلی</small><div><strong>{t.degree_name}</strong></div></div>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>شماره تماس</small><div><strong>{t.phone}</strong></div></div>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}><small>ایمیل حساب کاربری</small><div><strong>{t.user_email || 'ندارد'}</strong></div></div>
        </div>
      </div>
    </div>
  );
}
