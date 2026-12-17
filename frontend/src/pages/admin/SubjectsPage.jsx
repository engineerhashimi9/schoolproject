import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

const EMPTY_SUBJ = {
  name: '',
  code: '',
  category: 'علوم ساینسی و طبیعی',
  educational_level: 'عمومی',
  weekly_hours: 3,
  passing_score: 40,
  total_score: 100,
  is_active: true,
  description: '',
};

export default function SubjectsPage({ onNotify }) {
  const { lookups, reloadLookups } = useAuth();
  const [tab, setTab] = useState('list');
  const [data, setData] = useState({ stats: {}, categories: [], levels: [], results: [] });
  const [filters, setFilters] = useState({ search: '', category: '', level: '' });
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SUBJ);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Matrix state
  const [matrixClassId, setMatrixClassId] = useState('');
  const [matrixData, setMatrixData] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (lookups?.classes?.length && !matrixClassId) {
      setMatrixClassId(lookups.classes[0].id);
    }
  }, [lookups]);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.search.trim()) qs.set('search', filters.search.trim());
      if (filters.category) qs.set('category', filters.category);
      if (filters.level) qs.set('level', filters.level);
      const res = await api.get(`/subjects/?${qs.toString()}`);
      setData(res);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, onNotify]);

  const loadMatrix = useCallback(async () => {
    if (!matrixClassId) return;
    setLoading(true);
    try {
      const res = await api.get(`/subjects/class-matrix/?class_id=${matrixClassId}`);
      setMatrixData(res);
      setSelectedIds(res.assigned_ids || []);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [matrixClassId, onNotify]);

  useEffect(() => {
    if (tab === 'list') loadSubjects();
    else loadMatrix();
  }, [tab, loadSubjects, loadMatrix]);

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await api.post('/subjects/', form);
        onNotify?.(`مضمون «${form.name}» ثبت شد.`, 'success');
      } else if (modalMode === 'edit' && editing) {
        await api.put(`/subjects/${editing.id}/`, form);
        onNotify?.(`مضمون «${form.name}» به‌روزرسانی شد.`, 'success');
      }
      setModalMode(null);
      await loadSubjects();
      reloadLookups();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleToggle = async (s) => {
    try {
      const res = await api.post(`/subjects/${s.id}/toggle-status/`, {});
      onNotify?.(res.detail, 'success');
      loadSubjects();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/subjects/${deleteTarget.id}/`);
      onNotify?.(res.detail, 'success');
      setDeleteTarget(null);
      loadSubjects();
    } catch (err) {
      onNotify?.(err.message, 'error');
      setDeleteTarget(null);
    }
  };

  const applyMoEStandard = async () => {
    try {
      const res = await api.post('/subjects/class-matrix/', {
        class_id: matrixClassId,
        action_type: 'apply_standard',
        curriculum_stage: matrixData?.educational_stage,
      });
      onNotify?.(res.detail, 'success');
      setSelectedIds(res.assigned_ids || []);
      loadMatrix();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const saveCustomMatrix = async () => {
    try {
      const res = await api.post('/subjects/class-matrix/', {
        class_id: matrixClassId,
        action_type: 'save_custom',
        subject_ids: selectedIds,
      });
      onNotify?.(res.detail, 'success');
      loadMatrix();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-book-open-reader"></i> نصاب تعلیمی وزارت معارف</span>
          <h1>مدیریت مضامین و تخصیص نصاب صنوف</h1>
          <p>تنظیم مضامین دوره‌های ابتدائیه، متوسطه و لیسه مطابق استاندارد وزارت معارف افغانستان.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
              <i className="fa-solid fa-books"></i> بانک مضامین
            </button>
            <button type="button" className={`module-tab-btn ${tab === 'matrix' ? 'active' : ''}`} onClick={() => setTab('matrix')}>
              <i className="fa-solid fa-table-cells-large"></i> تخصیص به صنوف
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => { setForm(EMPTY_SUBJ); setModalMode('create'); }}>
            <i className="fa-solid fa-plus"></i> مضمون جدید
          </button>
        </div>
      </section>

      {tab === 'list' ? (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-header"><span className="stat-title">کل مضامین</span><div className="stat-icon icon-blue"><i className="fa-solid fa-book"></i></div></div><div className="stat-value">{data.stats?.total_subjects || 0}</div></div>
            <div className="stat-card"><div className="stat-header"><span className="stat-title">مضامین فعال</span><div className="stat-icon icon-green"><i className="fa-solid fa-check-double"></i></div></div><div className="stat-value">{data.stats?.active_subjects || 0}</div></div>
            <div className="stat-card"><div className="stat-header"><span className="stat-title">مجموع ساعات هفتگی</span><div className="stat-icon icon-amber"><i className="fa-solid fa-clock"></i></div></div><div className="stat-value">{data.stats?.total_weekly_hours || 0}</div></div>
          </div>

          <section className="filters-section">
            <div className="filter-row">
              <div className="input-group"><label>جستجو</label><input className="input-control" placeholder="نام یا کد مضمون..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></div>
              <div className="input-group">
                <label>دسته‌بندی</label>
                <select className="input-control" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                  <option value="">همه دسته‌ها</option>
                  {(data.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>دوره تعلیمی</label>
                <select className="input-control" value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value })}>
                  <option value="">همه دوره‌ها</option>
                  {(data.levels || []).map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="table-section">
            {loading ? <div className="page-loader"><div className="spinner"></div></div> : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead><tr><th>مضمون</th><th>کد</th><th>دسته‌بندی</th><th>دوره</th><th>ساعت/هفته</th><th>صنوف</th><th>وضعیت</th><th style={{ textAlign: 'center' }}>عملیات</th></tr></thead>
                  <tbody>
                    {(data.results || []).map((s) => (
                      <tr key={s.id}>
                        <td><strong>{s.name}</strong></td>
                        <td><span className="code-pill">{s.code || '—'}</span></td>
                        <td>{s.category}</td>
                        <td>{s.educational_level}</td>
                        <td>{s.weekly_hours} ساعت</td>
                        <td>{s.assigned_classes_count} صنف</td>
                        <td><span className={`badge ${s.is_active ? 'badge-success' : 'badge-gray'}`}>{s.is_active ? 'فعال' : 'غیرفعال'}</span></td>
                        <td>
                          <div className="action-btns-group">
                            <button type="button" className="btn-action-edit" title="ویرایش" onClick={() => { setEditing(s); setForm(s); setModalMode('edit'); }}><i className="fa-solid fa-pen"></i></button>
                            <button type="button" className="btn-action-view" title="تغییر وضعیت" onClick={() => handleToggle(s)}><i className="fa-solid fa-power-off"></i></button>
                            <button type="button" className="btn-action-delete" title="حذف" onClick={() => setDeleteTarget(s)}><i className="fa-solid fa-trash"></i></button>
                          </div>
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
        <section className="card">
          <div className="filter-row" style={{ marginBottom: '18px' }}>
            <div className="input-group" style={{ maxWidth: '280px' }}>
              <label>انتخاب صنف</label>
              <select className="input-control" value={matrixClassId} onChange={(e) => setMatrixClassId(e.target.value)}>
                {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            {matrixData && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="badge badge-primary">دوره: {matrixData.educational_stage}</span>
                <span className="badge badge-success">ساعات هفتگی: {matrixData.weekly_hours} ساعت</span>
                <button type="button" className="btn btn-outline" onClick={applyMoEStandard}>
                  <i className="fa-solid fa-wand-magic-sparkles"></i> اعمال نصاب استاندارد معارف
                </button>
                <button type="button" className="btn btn-primary" onClick={saveCustomMatrix}>
                  <i className="fa-solid fa-floppy-disk"></i> ذخیره مضامین صنف
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
            {(matrixData?.subjects || []).map((s) => {
              const checked = selectedIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: `1px solid ${checked ? '#3b82f6' : '#e2e8f0'}`,
                    background: checked ? '#eff6ff' : '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                      )
                    }
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '13.5px' }}>{s.name}</strong>
                    <span style={{ fontSize: '11.5px', color: '#64748b' }}>{s.category} ({s.weekly_hours} ساعت)</span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>{modalMode === 'create' ? 'ثبت مضمون جدید' : `ویرایش مضمون: ${editing?.name}`}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={handleSaveSubject}>
              <div className="form-grid">
                <div className="input-group"><label>نام مضمون *</label><input className="input-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="input-group"><label>کد مضمون</label><input className="input-control" value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
                <div className="input-group">
                  <label>دسته‌بندی</label>
                  <select className="input-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {(data.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>دوره تعلیمی</label>
                  <select className="input-control" value={form.educational_level} onChange={(e) => setForm({ ...form, educational_level: e.target.value })}>
                    {(data.levels || []).map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
                <div className="input-group"><label>ساعات هفتگی</label><input type="number" min={1} max={12} className="input-control" value={form.weekly_hours} onChange={(e) => setForm({ ...form, weekly_hours: Number(e.target.value) })} /></div>
                <div className="input-group"><label>نمره کامیابی</label><input type="number" step="0.5" className="input-control" value={form.passing_score} onChange={(e) => setForm({ ...form, passing_score: e.target.value })} /></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-surface" onClick={() => setModalMode(null)}>انصراف</button>
                <button type="submit" className="btn btn-primary">ذخیره مضمون</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="تأیید حذف مضمون"
        message="آیا از حذف این مضمون اطمینان دارید؟"
        targetName={deleteTarget?.name || ''}
        confirmText="بله، حذف شود"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
