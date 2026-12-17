import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AttendancePage({ onNotify }) {
  const { lookups } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'sheet' ? 'sheet' : 'list');

  // List filters
  const [listData, setListData] = useState({ stats: {}, results: [] });
  const [filters, setFilters] = useState({ class_id: '', month_id: '', search: '' });
  const [loading, setLoading] = useState(true);

  // Batch sheet state
  const [sheetCfg, setSheetCfg] = useState({
    class_id: lookups?.classes?.[0]?.id || '',
    month_id: lookups?.months?.[0]?.id || '',
    academic_year_id: lookups?.active_academic_year?.id || '',
  });
  const [allDays, setAllDays] = useState(24);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    if (lookups && !sheetCfg.class_id) {
      setSheetCfg({
        class_id: lookups.classes?.[0]?.id || '',
        month_id: lookups.months?.[0]?.id || '',
        academic_year_id: lookups.active_academic_year?.id || lookups.academic_years?.[0]?.id || '',
      });
    }
  }, [lookups]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.class_id) qs.set('class_id', filters.class_id);
      if (filters.month_id) qs.set('month_id', filters.month_id);
      if (filters.search.trim()) qs.set('search', filters.search.trim());
      const res = await api.get(`/attendance/?${qs.toString()}`);
      setListData(res);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, onNotify]);

  const loadSheet = useCallback(async () => {
    if (!sheetCfg.class_id || !sheetCfg.month_id) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        class_id: sheetCfg.class_id,
        month_id: sheetCfg.month_id,
        academic_year_id: sheetCfg.academic_year_id || '',
      });
      const res = await api.get(`/attendance/sheet/?${qs.toString()}`);
      setAllDays(res.all_days || 24);
      setRows(res.rows || []);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [sheetCfg, onNotify]);

  useEffect(() => {
    if (tab === 'list') loadList();
    else loadSheet();
  }, [tab, loadList, loadSheet]);

  const updateRowField = (idx, field, val) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: Math.max(0, Number(val) || 0) } : r))
    );
  };

  const markAllPresent = () => {
    setRows((prev) =>
      prev.map((r) => ({ ...r, present: allDays, absent: 0, sick: 0, excused: 0 }))
    );
  };

  const saveSheet = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...sheetCfg,
        all_days: allDays,
        rows: rows.map((r) => ({
          student_id: r.student.id,
          present: r.present,
          absent: r.absent,
          sick: r.sick,
          excused: r.excused,
        })),
      };
      const res = await api.post('/attendance/sheet/', payload);
      onNotify?.(res.detail, 'success');
      loadSheet();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-calendar-check"></i> حاضری و غیاب ماهوار</span>
          <h1>مدیریت حاضری شاگردان مکتب</h1>
          <p>مشاهده گزارش‌های حاضری، فیلتر صنف و ماه، و ثبت گروهی کارنامه حاضری.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
              <i className="fa-solid fa-list"></i> گزارش حاضری
            </button>
            <button type="button" className={`module-tab-btn ${tab === 'sheet' ? 'active' : ''}`} onClick={() => setTab('sheet')}>
              <i className="fa-solid fa-pen-to-square"></i> ثبت / ویرایش گروهی
            </button>
          </div>
        </div>
      </section>

      {tab === 'list' ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-header"><span className="stat-title">کل سوابق حاضری</span><div className="stat-icon icon-blue"><i className="fa-solid fa-clipboard-list"></i></div></div>
              <div className="stat-value">{listData.stats?.total_records || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-header"><span className="stat-title">میانگین حضور</span><div className="stat-icon icon-green"><i className="fa-solid fa-percent"></i></div></div>
              <div className="stat-value">{listData.stats?.avg_rate || 0}٪</div>
            </div>
            <div className="stat-card">
              <div className="stat-header"><span className="stat-title">مجموع غیرحاضری</span><div className="stat-icon icon-rose"><i className="fa-solid fa-user-xmark"></i></div></div>
              <div className="stat-value">{listData.stats?.total_absent || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-header"><span className="stat-title">مریضی و رخصتی</span><div className="stat-icon icon-amber"><i className="fa-solid fa-bed"></i></div></div>
              <div className="stat-value">{listData.stats?.total_sick_excused || 0}</div>
            </div>
          </div>

          <section className="filters-section">
            <div className="filter-row">
              <div className="input-group">
                <label>جستجوی شاگرد</label>
                <input className="input-control" placeholder="نام یا نمبر اساس..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
              </div>
              <div className="input-group">
                <label>صنف</label>
                <select className="input-control" value={filters.class_id} onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}>
                  <option value="">همه صنوف</option>
                  {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>ماه</label>
                <select className="input-control" value={filters.month_id} onChange={(e) => setFilters({ ...filters, month_id: e.target.value })}>
                  <option value="">همه ماه‌ها</option>
                  {(lookups?.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="table-section">
            {loading ? <div className="page-loader"><div className="spinner"></div></div> : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr><th>شاگرد</th><th>اساس</th><th>صنف</th><th>ماه</th><th>حاضر</th><th>غیرحاضر</th><th>مریض</th><th>رخصت</th><th>فیصدی</th></tr>
                  </thead>
                  <tbody>
                    {(listData.results || []).map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.student_name}</strong> ({r.student_fname})</td>
                        <td><span className="code-pill">{r.student_school_id}</span></td>
                        <td>{r.class_label}</td>
                        <td>{r.month_name}</td>
                        <td>{r.present} / {r.alldays}</td>
                        <td>{r.absent}</td>
                        <td>{r.sick}</td>
                        <td>{r.excused}</td>
                        <td>
                          <span className={`badge ${r.present_percentage >= 75 ? 'badge-success' : r.present_percentage >= 50 ? 'badge-warning' : 'badge-danger'}`}>
                            {r.present_percentage}٪
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <form onSubmit={saveSheet}>
          <section className="filters-section" style={{ marginBottom: '18px' }}>
            <div className="filter-row">
              <div className="input-group">
                <label>صنف</label>
                <select className="input-control" value={sheetCfg.class_id} onChange={(e) => setSheetCfg({ ...sheetCfg, class_id: e.target.value })}>
                  {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>ماه تعلیمی</label>
                <select className="input-control" value={sheetCfg.month_id} onChange={(e) => setSheetCfg({ ...sheetCfg, month_id: e.target.value })}>
                  {(lookups?.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="input-group" style={{ maxWidth: '150px' }}>
                <label>ایام تعلیمی ماه</label>
                <input type="number" min={1} max={31} className="input-control" value={allDays} onChange={(e) => setAllDays(Math.max(1, Number(e.target.value) || 24))} />
              </div>
              <button type="button" className="btn btn-outline" onClick={markAllPresent}>
                <i className="fa-solid fa-check-double"></i> حاضر کردن همه
              </button>
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-floppy-disk"></i> ذخیره کارنامه حاضری
              </button>
            </div>
          </section>

          <section className="table-section">
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr><th>#</th><th>شاگرد</th><th>نمبر اساس</th><th>حاضر</th><th>غیرحاضر</th><th>مریض</th><th>رخصت</th><th>فیصدی</th></tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const pct = allDays > 0 ? Math.min(100, Math.round((r.present / allDays) * 100)) : 0;
                    return (
                      <tr key={r.student.id}>
                        <td>{idx + 1}</td>
                        <td><strong>{r.student.name}</strong> (ولد: {r.student.fname})</td>
                        <td><span className="code-pill">{r.student.school_id}</span></td>
                        <td><input type="number" min={0} max={31} className="table-input" value={r.present} onChange={(e) => updateRowField(idx, 'present', e.target.value)} /></td>
                        <td><input type="number" min={0} max={31} className="table-input" value={r.absent} onChange={(e) => updateRowField(idx, 'absent', e.target.value)} /></td>
                        <td><input type="number" min={0} max={31} className="table-input" value={r.sick} onChange={(e) => updateRowField(idx, 'sick', e.target.value)} /></td>
                        <td><input type="number" min={0} max={31} className="table-input" value={r.excused} onChange={(e) => updateRowField(idx, 'excused', e.target.value)} /></td>
                        <td><span className={`badge ${pct >= 75 ? 'badge-success' : pct >= 50 ? 'badge-warning' : 'badge-danger'}`}>{pct}٪</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </form>
      )}
    </div>
  );
}
