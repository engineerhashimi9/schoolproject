import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ExamsPage({ onNotify }) {
  const { lookups } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'dashboard');
  const [classId, setClassId] = useState('');
  const [yearId, setYearId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);

  const [examDash, setExamDash] = useState(null);
  const [shaqqaData, setShaqqaData] = useState({ available_subjects: [], rows: [] });
  const [examAttRows, setExamAttRows] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setTab(t);
  }, [searchParams]);

  useEffect(() => {
    if (lookups && !classId) {
      setClassId(lookups.classes?.[0]?.id || '');
      setYearId(lookups.active_academic_year?.id || lookups.academic_years?.[0]?.id || '');
      setSubjectId(lookups.subjects?.[0]?.id || '');
    }
  }, [lookups]);

  const loadData = useCallback(async () => {
    if (!classId || !yearId) return;
    setLoading(true);
    try {
      if (tab === 'dashboard' || tab === 'jadwal' || tab === 'etlanama') {
        const res = await api.get(`/exams/${tab === 'jadwal' ? 'jadwal-nataij' : 'dashboard'}/?class_id=${classId}&year_id=${yearId}`);
        setExamDash(res);
        const firstStd = res?.results?.students_results?.[0]?.student?.id || '';
        if (firstStd && !selectedStudentId) setSelectedStudentId(String(firstStd));
      } else if (tab === 'shaqqa') {
        const res = await api.get(`/exams/shaqqa/?class_id=${classId}&year_id=${yearId}&subject_id=${subjectId || ''}`);
        setShaqqaData(res);
        if (res.subject_id && String(res.subject_id) !== String(subjectId)) {
          setSubjectId(String(res.subject_id));
        }
      } else if (tab === 'attendance') {
        const res = await api.get(`/exams/attendance/?class_id=${classId}&year_id=${yearId}`);
        setExamAttRows(res.rows || []);
      }
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, classId, yearId, subjectId, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveShaqqa = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/exams/shaqqa/', {
        class_id: classId,
        subject_id: subjectId,
        year_id: yearId,
        rows: shaqqaData.rows.map((r) => ({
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
      loadData();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const saveExamAttendance = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/exams/attendance/', {
        class_id: classId,
        year_id: yearId,
        rows: examAttRows.map((r) => ({ ...r, student_id: r.student.id })),
      });
      onNotify?.(res.detail, 'success');
      loadData();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const results = examDash?.results;
  const activeCard = results?.students_results?.find((r) => String(r.student.id) === String(selectedStudentId)) || results?.students_results?.[0];

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-trophy"></i> طرزالعمل امتحانات وزارت معارف افغانستان</span>
          <h1>مدیریت امتحانات، شقه نمرات و نتایج</h1>
          <p>چهارونیم ماهه (۴۰ نمره / قبولی ۱۶)، سالانه (۶۰ نمره / قبولی ۲۴)، مشروطی و رتبه‌بندی خودکار صنف.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>خلاصه نتایج</button>
            <button type="button" className={`module-tab-btn ${tab === 'shaqqa' ? 'active' : ''}`} onClick={() => setTab('shaqqa')}>شقه نمرات</button>
            <button type="button" className={`module-tab-btn ${tab === 'jadwal' ? 'active' : ''}`} onClick={() => setTab('jadwal')}>جدول نتایج</button>
            <button type="button" className={`module-tab-btn ${tab === 'etlanama' ? 'active' : ''}`} onClick={() => setTab('etlanama')}>اطلاع‌نامه</button>
            <button type="button" className={`module-tab-btn ${tab === 'attendance' ? 'active' : ''}`} onClick={() => setTab('attendance')}>ضوابط حاضری</button>
          </div>
        </div>
      </section>

      <section className="filters-section">
        <div className="filter-row">
          <div className="input-group">
            <label>صنف</label>
            <select className="input-control" value={classId} onChange={(e) => { setClassId(e.target.value); setSelectedStudentId(''); }}>
              {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="input-group">
            <label>سال تعلیمی</label>
            <select className="input-control" value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {(lookups?.academic_years || []).map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
            </select>
          </div>
          {tab === 'shaqqa' && (
            <div className="input-group">
              <label>مضمون</label>
              <select className="input-control" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {(shaqqaData.available_subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          {tab === 'etlanama' && results?.students_results?.length > 0 && (
            <div className="input-group">
              <label>انتخاب شاگرد</label>
              <select className="input-control" value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
                {results.students_results.map((r) => (
                  <option key={r.student.id} value={r.student.id}>{r.student.name} (اساس: {r.student.school_id})</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {loading ? (
        <div className="page-loader"><div className="spinner"></div><span>در حال بارگذاری اطلاعات امتحانات...</span></div>
      ) : (
        <>
          {tab === 'dashboard' && results && (
            <>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-header"><span className="stat-title">کل شاملین امتحان</span><div className="stat-icon icon-blue"><i className="fa-solid fa-users"></i></div></div><div className="stat-value">{results.stats.total_students}</div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">کامیاب / ارتقاء صنف</span><div className="stat-icon icon-green"><i className="fa-solid fa-check-circle"></i></div></div><div className="stat-value">{results.stats.passed}</div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">مشروط (۱ تا ۳ مضمون)</span><div className="stat-icon icon-amber"><i className="fa-solid fa-triangle-exclamation"></i></div></div><div className="stat-value">{results.stats.conditional}</div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">ناکام / محروم</span><div className="stat-icon icon-rose"><i className="fa-solid fa-ban"></i></div></div><div className="stat-value">{(results.stats.failed || 0) + (results.stats.mahroom || 0)}</div></div>
              </div>

              <section className="table-section">
                <div className="table-header">
                  <div className="table-title"><h2>نتیجه عمومی صنف {results.class_label}</h2></div>
                </div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead><tr><th>مقام</th><th>شاگرد</th><th>اساس</th><th>مجموع نمرات</th><th>فیصدی</th><th>درجه</th><th>نتیجه نهایی</th></tr></thead>
                    <tbody>
                      {results.students_results.map((r) => (
                        <tr key={r.student.id}>
                          <td><strong>{r.rank_title || '—'}</strong></td>
                          <td><strong>{r.student.name}</strong> (ولد: {r.student.fname})</td>
                          <td><span className="code-pill">{r.student.school_id}</span></td>
                          <td><strong>{r.grand_total}</strong> / {r.max_possible}</td>
                          <td>{r.percentage}٪</td>
                          <td>{r.grade?.letter} ({r.grade?.title})</td>
                          <td><span className={`badge ${r.result_status.includes('کامیاب') ? 'badge-success' : r.result_status === 'مشروط' ? 'badge-warning' : 'badge-danger'}`}>{r.result_status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === 'shaqqa' && (
            <form onSubmit={saveShaqqa}>
              <section className="table-section">
                <div className="table-header">
                  <div className="table-title"><h2>شقه نمرات دیجیتال (۴.۵ ماهه ۴۰ + سالانه ۶۰ = ۱۰۰)</h2></div>
                  <button type="submit" className="btn btn-primary"><i className="fa-solid fa-floppy-disk"></i> ذخیره شقه نمرات</button>
                </div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead><tr><th>#</th><th>شاگرد</th><th>۴.۵ ماهه (۴۰)</th><th>سالانه (۶۰)</th><th>مجموع</th><th>مشروطی</th><th>محروم</th><th>معذرتی</th><th>وضعیت</th></tr></thead>
                    <tbody>
                      {shaqqaData.rows.map((r, idx) => {
                        const mid = Number(r.midterm || 0);
                        const fin = Number(r.final || 0);
                        const total = mid + fin;
                        const passed = !r.is_mahroom && !r.is_mazrati && total >= 40 && fin >= 24;
                        return (
                          <tr key={r.student.id}>
                            <td>{idx + 1}</td>
                            <td><strong>{r.student.name}</strong> ({r.student.school_id})</td>
                            <td><input type="number" step="0.5" min={0} max={40} className="table-input" value={r.midterm} onChange={(e) => setShaqqaData((prev) => ({ ...prev, rows: prev.rows.map((x, i) => (i === idx ? { ...x, midterm: Math.min(40, Math.max(0, Number(e.target.value) || 0)) } : x)) }))} /></td>
                            <td><input type="number" step="0.5" min={0} max={60} className="table-input" value={r.final} onChange={(e) => setShaqqaData((prev) => ({ ...prev, rows: prev.rows.map((x, i) => (i === idx ? { ...x, final: Math.min(60, Math.max(0, Number(e.target.value) || 0)) } : x)) }))} /></td>
                            <td><strong>{total}</strong></td>
                            <td><input type="number" step="0.5" min={0} max={100} className="table-input" value={r.conditional} onChange={(e) => setShaqqaData((prev) => ({ ...prev, rows: prev.rows.map((x, i) => (i === idx ? { ...x, conditional: e.target.value } : x)) }))} /></td>
                            <td><input type="checkbox" checked={Boolean(r.is_mahroom)} onChange={(e) => setShaqqaData((prev) => ({ ...prev, rows: prev.rows.map((x, i) => (i === idx ? { ...x, is_mahroom: e.target.checked } : x)) }))} /></td>
                            <td><input type="checkbox" checked={Boolean(r.is_mazrati)} onChange={(e) => setShaqqaData((prev) => ({ ...prev, rows: prev.rows.map((x, i) => (i === idx ? { ...x, is_mazrati: e.target.checked } : x)) }))} /></td>
                            <td><span className={`badge ${r.is_mahroom ? 'badge-gray' : passed ? 'badge-success' : 'badge-warning'}`}>{r.is_mahroom ? 'محروم' : r.is_mazrati ? 'معذرتی' : passed ? 'کامیاب' : 'مشروط/ناکام'}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </form>
          )}

          {tab === 'jadwal' && results && (
            <section className="table-section">
              <div className="table-header">
                <div className="table-title"><h2>جدول نتایج عمومی صنف {results.class_label} — سال {results.academic_year}</h2></div>
                <button type="button" className="btn btn-outline" onClick={() => window.print()}><i className="fa-solid fa-print"></i> چاپ جدول نتایج</button>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>شاگرد</th>
                      {results.subjects.map((s) => <th key={s.id}>{s.name}</th>)}
                      <th>مجموع</th>
                      <th>فیصدی</th>
                      <th>مقام</th>
                      <th>نتیجه</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.students_results.map((r) => (
                      <tr key={r.student.id}>
                        <td><strong>{r.student.name}</strong></td>
                        {r.subject_marks.map((sm) => (
                          <td key={sm.subject_id} style={{ color: sm.is_passed ? '#0f172a' : '#dc2626', fontWeight: sm.is_passed ? 500 : 700 }}>
                            {sm.effective}
                          </td>
                        ))}
                        <td><strong>{r.grand_total}</strong></td>
                        <td>{r.percentage}٪</td>
                        <td>{r.rank_title || '—'}</td>
                        <td><span className={`badge ${r.result_status.includes('کامیاب') ? 'badge-success' : 'badge-warning'}`}>{r.result_status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === 'etlanama' && activeCard && (
            <section className="card" style={{ border: '2px solid #1e3a8a' }}>
              <div className="card-header border-bottom">
                <div>
                  <h3>اطلاع‌نامه رسمی نمرات شاگرد — لیسه عالی اهل بیت (ص)</h3>
                  <p style={{ fontSize: '13px', color: '#475569', marginTop: '4px' }}>
                    شاگرد: <strong>{activeCard.student.name}</strong> | ولد: <strong>{activeCard.student.fname}</strong> | اساس: <strong>{activeCard.student.school_id}</strong> | صنف: <strong>{results.class_label}</strong>
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  <i className="fa-solid fa-print"></i> چاپ اطلاع‌نامه A4
                </button>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead><tr><th>مضامین</th><th>چهارونیم ماهه (۴۰)</th><th>سالانه (۶۰)</th><th>مجموع (۱۰۰)</th><th>مشروطی</th><th>ملاحظات</th></tr></thead>
                  <tbody>
                    {activeCard.subject_marks.map((sm) => (
                      <tr key={sm.subject_id}>
                        <td><strong>{sm.subject_name}</strong></td>
                        <td>{sm.midterm}</td>
                        <td>{sm.final}</td>
                        <td><strong>{sm.total}</strong></td>
                        <td>{sm.conditional ?? '—'}</td>
                        <td>{sm.status_label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginTop: '18px', padding: '14px', background: '#f8fafc', borderRadius: '12px' }}>
                <div><strong>مجموع کل نمرات:</strong> {activeCard.grand_total} / {activeCard.max_possible}</div>
                <div><strong>فیصدی:</strong> {activeCard.percentage}٪</div>
                <div><strong>درجه:</strong> {activeCard.grade?.letter} ({activeCard.grade?.title})</div>
                <div><strong>نتیجه نهایی:</strong> {activeCard.result_status} {activeCard.rank_title ? `(${activeCard.rank_title})` : ''}</div>
              </div>
            </section>
          )}

          {tab === 'attendance' && (
            <form onSubmit={saveExamAttendance}>
              <section className="table-section">
                <div className="table-header">
                  <div className="table-title"><h2>ضوابط حاضری امتحانات (چهارونیم ماهه و سالانه)</h2></div>
                  <button type="submit" className="btn btn-primary"><i className="fa-solid fa-floppy-disk"></i> ذخیره حاضری امتحانات</button>
                </div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead><tr><th>شاگرد</th><th>حاضر ۴.۵ ماهه</th><th>غیرحاضر ۴.۵ ماهه</th><th>حاضر سالانه</th><th>غیرحاضر سالانه</th><th>جمع غیبت</th></tr></thead>
                    <tbody>
                      {examAttRows.map((r, idx) => (
                        <tr key={r.student.id}>
                          <td><strong>{r.student.name}</strong></td>
                          <td><input type="number" className="table-input" value={r.midterm_present} onChange={(e) => setExamAttRows((prev) => prev.map((x, i) => (i === idx ? { ...x, midterm_present: Number(e.target.value) || 0 } : x)))} /></td>
                          <td><input type="number" className="table-input" value={r.midterm_absent} onChange={(e) => setExamAttRows((prev) => prev.map((x, i) => (i === idx ? { ...x, midterm_absent: Number(e.target.value) || 0 } : x)))} /></td>
                          <td><input type="number" className="table-input" value={r.final_present} onChange={(e) => setExamAttRows((prev) => prev.map((x, i) => (i === idx ? { ...x, final_present: Number(e.target.value) || 0 } : x)))} /></td>
                          <td><input type="number" className="table-input" value={r.final_absent} onChange={(e) => setExamAttRows((prev) => prev.map((x, i) => (i === idx ? { ...x, final_absent: Number(e.target.value) || 0 } : x)))} /></td>
                          <td><strong>{Number(r.midterm_absent) + Number(r.final_absent)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </form>
          )}
        </>
      )}
    </div>
  );
}
