import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AssessmentsPage({ onNotify }) {
  const { lookups } = useAuth();
  const [tab, setTab] = useState('list');
  const [listData, setListData] = useState({ stats: {}, results: [] });
  const [filters, setFilters] = useState({ class_id: '', subject_id: '', month_id: '', search: '' });
  const [loading, setLoading] = useState(true);

  const [sheetCfg, setSheetCfg] = useState({
    class_id: '',
    subject_id: '',
    month_id: '',
    teacher_id: '',
    academic_year_id: '',
  });
  const [rows, setRows] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (lookups && !sheetCfg.class_id) {
      setSheetCfg({
        class_id: lookups.classes?.[0]?.id || '',
        subject_id: lookups.subjects?.[0]?.id || '',
        month_id: lookups.months?.[0]?.id || '',
        teacher_id: lookups.teachers?.[0]?.id || '',
        academic_year_id: lookups.active_academic_year?.id || '',
      });
    }
  }, [lookups]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.class_id) qs.set('class_id', filters.class_id);
      if (filters.subject_id) qs.set('subject_id', filters.subject_id);
      if (filters.month_id) qs.set('month_id', filters.month_id);
      if (filters.search.trim()) qs.set('search', filters.search.trim());
      const res = await api.get(`/assessments/?${qs.toString()}`);
      setListData(res);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, onNotify]);

  const loadSheet = useCallback(async () => {
    if (!sheetCfg.class_id || !sheetCfg.subject_id || !sheetCfg.month_id) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        class_id: sheetCfg.class_id,
        subject_id: sheetCfg.subject_id,
        month_id: sheetCfg.month_id,
        teacher_id: sheetCfg.teacher_id || '',
        academic_year_id: sheetCfg.academic_year_id || '',
      });
      const res = await api.get(`/assessments/sheet/?${qs.toString()}`);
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

  const saveSheet = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/assessments/sheet/', {
        ...sheetCfg,
        rows: rows.map((r) => ({
          student_id: r.student.id,
          score: r.score,
          max_score: r.max_score,
        })),
      });
      onNotify?.(res.detail, 'success');
      loadSheet();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/assessments/${deleteTarget.id}/`);
      onNotify?.(res.detail, 'success');
      setDeleteTarget(null);
      loadList();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-regular fa-file-lines"></i> ارزیابی‌های ماهوار</span>
          <h1>مدیریت ارزیابی‌های صنفی شاگردان</h1>
          <p>ثبت نمرات ارزیابی ماهوار بر اساس مضمون و صنف، همراه با تحلیل میانگین نمرات.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
              <i className="fa-solid fa-list"></i> لیست نمرات
            </button>
            <button type="button" className={`module-tab-btn ${tab === 'sheet' ? 'active' : ''}`} onClick={() => setTab('sheet')}>
              <i className="fa-solid fa-pen-to-square"></i> ثبت گروهی نمرات
            </button>
          </div>
        </div>
      </section>

      {tab === 'list' ? (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-header"><span className="stat-title">کل ارزیابی‌ها</span><div className="stat-icon icon-blue"><i className="fa-solid fa-file-lines"></i></div></div><div className="stat-value">{listData.stats?.total_records || 0}</div></div>
            <div className="stat-card"><div className="stat-header"><span className="stat-title">میانگین فیصدی</span><div className="stat-icon icon-green"><i className="fa-solid fa-chart-line"></i></div></div><div className="stat-value">{listData.stats?.avg_score || 0}٪</div></div>
            <div className="stat-card"><div className="stat-header"><span className="stat-title">نیازمند توجه (زیر ۶۰٪)</span><div className="stat-icon icon-rose"><i className="fa-solid fa-triangle-exclamation"></i></div></div><div className="stat-value">{listData.stats?.needs_help_count || 0}</div></div>
          </div>

          <section className="filters-section">
            <div className="filter-row">
              <div className="input-group"><label>جستجو</label><input className="input-control" placeholder="نام شاگرد یا اساس..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
              <div className="input-group"><label>صنف</label><select className="input-control" value={filters.class_id} onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}><option value="">همه</option>{(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
              <div className="input-group"><label>مضمون</label><select className="input-control" value={filters.subject_id} onChange={(e) => setFilters({ ...filters, subject_id: e.target.value })}><option value="">همه</option>{(lookups?.subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="input-group"><label>ماه</label><select className="input-control" value={filters.month_id} onChange={(e) => setFilters({ ...filters, month_id: e.target.value })}><option value="">همه</option>{(lookups?.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
            </div>
          </section>

          <section className="table-section">
            {loading ? <div className="page-loader"><div className="spinner"></div></div> : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead><tr><th>شاگرد</th><th>صنف</th><th>مضمون</th><th>استاد</th><th>ماه</th><th>نمره</th><th>درجه</th><th>حذف</th></tr></thead>
                  <tbody>
                    {(listData.results || []).map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.student_name}</strong></td>
                        <td>{r.class_label}</td>
                        <td>{r.subject_name}</td>
                        <td>{r.teacher_name}</td>
                        <td>{r.month_name}</td>
                        <td><strong>{r.score}</strong> / {r.max_score} ({r.percentage}٪)</td>
                        <td><span className="badge badge-primary">{r.rank_label}</span></td>
                        <td>
                          <button type="button" className="btn-action-delete" onClick={() => setDeleteTarget(r)} title="حذف">
                            <i className="fa-solid fa-trash"></i>
                          </button>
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
              <div className="input-group"><label>صنف</label><select className="input-control" value={sheetCfg.class_id} onChange={(e) => setSheetCfg({ ...sheetCfg, class_id: e.target.value })}>{(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
              <div className="input-group"><label>مضمون</label><select className="input-control" value={sheetCfg.subject_id} onChange={(e) => setSheetCfg({ ...sheetCfg, subject_id: e.target.value })}>{(lookups?.subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="input-group"><label>استاد</label><select className="input-control" value={sheetCfg.teacher_id} onChange={(e) => setSheetCfg({ ...sheetCfg, teacher_id: e.target.value })}>{(lookups?.teachers || []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></div>
              <div className="input-group"><label>ماه</label><select className="input-control" value={sheetCfg.month_id} onChange={(e) => setSheetCfg({ ...sheetCfg, month_id: e.target.value })}>{(lookups?.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <button type="submit" className="btn btn-primary"><i className="fa-solid fa-floppy-disk"></i> ذخیره نمرات ارزیابی</button>
            </div>
          </section>

          <section className="table-section">
            <div className="table-responsive">
              <table className="data-table">
                <thead><tr><th>#</th><th>شاگرد</th><th>نمبر اساس</th><th>نمره کسب‌شده</th><th>نمره اعظمی</th><th>فیصدی</th></tr></thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const pct = r.score !== '' && r.max_score > 0 ? Math.round((Number(r.score) / Number(r.max_score)) * 100) : 0;
                    return (
                      <tr key={r.student.id}>
                        <td>{idx + 1}</td>
                        <td><strong>{r.student.name}</strong> (ولد: {r.student.fname})</td>
                        <td><span className="code-pill">{r.student.school_id}</span></td>
                        <td><input type="number" min={0} max={100} className="table-input" value={r.score} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, score: e.target.value } : x)))} /></td>
                        <td><input type="number" min={1} max={100} className="table-input" value={r.max_score} onChange={(e) => setRows((prev) => prev.map((x, i) => (i === idx ? { ...x, max_score: e.target.value } : x)))} /></td>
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="تأیید حذف نمره ارزیابی"
        message="آیا از حذف این نمره ارزیابی اطمینان دارید؟"
        targetName={deleteTarget ? `${deleteTarget.student_name} - ${deleteTarget.subject_name}` : ''}
        confirmText="بله، حذف شود"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
