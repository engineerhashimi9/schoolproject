import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

const EMPTY_WORKER = {
  name: '',
  fname: '',
  last_name: '',
  phone: '',
  major: 'تعلیم و تربیه',
  degree: '',
  job: '',
  years_of_service: 1,
  registered_date: '2024-03-21',
  graduation_year: 1398,
  salary: 12000,
  tax: 0,
  status: 1,
  guidance_class_id: '',
};

export default function WorkersPage({ onNotify }) {
  const { lookups, reloadLookups } = useAuth();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY_WORKER);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/workers/${qs}`);
      setWorkers(res.results || []);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, onNotify]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const openCreate = () => {
    setForm({
      ...EMPTY_WORKER,
      degree: lookups?.degrees?.[0]?.id || '',
      job: lookups?.jobs?.[0]?.id || '',
    });
    setModalMode('create');
  };

  const openEdit = (w) => {
    setSelected(w);
    setForm({
      name: w.name,
      fname: w.fname,
      last_name: w.last_name,
      phone: w.phone,
      major: w.major,
      degree: w.degree || '',
      job: w.job || '',
      years_of_service: w.years_of_service,
      registered_date: w.registered_date,
      graduation_year: w.graduation_year,
      salary: w.salary,
      tax: w.tax,
      status: w.status || 1,
      guidance_class_id: w.guidance_class?.id || '',
    });
    setModalMode('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await api.post('/workers/', form);
        onNotify?.(`استاد/کارمند «${form.name} ${form.last_name}» ثبت شد.`, 'success');
      } else if (modalMode === 'edit' && selected) {
        await api.put(`/workers/${selected.id}/`, form);
        onNotify?.(`پرونده «${form.name} ${form.last_name}» به‌روزرسانی شد.`, 'success');
      }
      setModalMode(null);
      await loadWorkers();
      reloadLookups();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDisable = async () => {
    if (!confirmTarget) return;
    try {
      const res = await api.post(`/workers/${confirmTarget.id}/disable/`, {});
      onNotify?.(res.detail, 'success');
      setConfirmTarget(null);
      loadWorkers();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-chalkboard-user"></i> کادر علمی و اداری</span>
          <h1>مدیریت اساتید و کارمندان</h1>
          <p>ثبت مشخصات، مدرک تحصیلی، معاش ماهوار، نگران صنف و وضعیت فعالیت کادر مکتب.</p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="fa-solid fa-user-plus"></i> ثبت استاد / کارمند جدید
          </button>
        </div>
      </section>

      <section className="filters-section">
        <div className="filter-row">
          <div className="input-group">
            <label htmlFor="wk-search"><i className="fa-solid fa-magnifying-glass"></i> جستجو</label>
            <input
              id="wk-search"
              type="search"
              className="input-control"
              placeholder="نام، تخلص، ولد یا شماره تماس..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="table-section">
        <div className="table-header">
          <div className="table-title">
            <div className="table-icon"><i className="fa-solid fa-users"></i></div>
            <div className="table-info">
              <h2>فهرست اساتید و کارمندان</h2>
              <p>مجموع: {workers.length} نفر</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="page-loader"><div className="spinner"></div><span>در حال بارگذاری...</span></div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>نام و تخلص</th>
                  <th>وظیفه / رشته</th>
                  <th>مدرک</th>
                  <th>نگران صنف</th>
                  <th>معاش خالص</th>
                  <th>وضعیت</th>
                  <th style={{ textAlign: 'center' }}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {workers.map((w, idx) => (
                  <tr key={w.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <div className="student-info">
                        <strong>{w.name} {w.last_name}</strong>
                        <span>ولد: {w.fname} | {w.phone}</span>
                      </div>
                    </td>
                    <td>{w.job_name} ({w.major})</td>
                    <td>{w.degree_name}</td>
                    <td>{w.guidance_class ? `${w.guidance_class.alpha_grade} - ${w.guidance_class.section}` : '—'}</td>
                    <td>{Number(w.total_salary || 0).toLocaleString()} افغانی</td>
                    <td>
                      <span className={`badge ${w.status === 1 ? 'badge-success' : 'badge-danger'}`}>
                        {w.status === 1 ? 'فعال' : (w.status_name || 'غیرفعال')}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns-group">
                        <button type="button" className="btn-action-edit" title="ویرایش" onClick={() => openEdit(w)}>
                          <i className="fa-solid fa-pen"></i>
                        </button>
                        {w.status === 1 && (
                          <button type="button" className="btn-action-delete" title="غیرفعال‌سازی" onClick={() => setConfirmTarget(w)}>
                            <i className="fa-solid fa-ban"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>{modalMode === 'create' ? 'ثبت استاد / کارمند جدید' : `ویرایش پرونده: ${selected?.name} ${selected?.last_name}`}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="input-group"><label>نام *</label><input className="input-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="input-group"><label>تخلص *</label><input className="input-control" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
                <div className="input-group"><label>نام پدر *</label><input className="input-control" required value={form.fname} onChange={(e) => setForm({ ...form, fname: e.target.value })} /></div>
                <div className="input-group"><label>شماره تماس *</label><input className="input-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="input-group"><label>رشته تخصصی *</label><input className="input-control" required value={form.major} onChange={(e) => setForm({ ...form, major: e.target.value })} /></div>
                <div className="input-group">
                  <label>مدرک تحصیلی</label>
                  <select className="input-control" value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })}>
                    {(lookups?.degrees || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>عنوان وظیفه</label>
                  <select className="input-control" value={form.job} onChange={(e) => setForm({ ...form, job: e.target.value })}>
                    {(lookups?.jobs || []).map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>نگران صنف</label>
                  <select className="input-control" value={form.guidance_class_id} onChange={(e) => setForm({ ...form, guidance_class_id: e.target.value })}>
                    <option value="">بدون نگران صنف</option>
                    {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="input-group"><label>معاش ماهوار (افغانی)</label><input type="number" className="input-control" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
                <div className="input-group"><label>مالیات (افغانی)</label><input type="number" className="input-control" value={form.tax} onChange={(e) => setForm({ ...form, tax: e.target.value })} /></div>
                <div className="input-group"><label>سابقه خدمت (سال)</label><input type="number" className="input-control" value={form.years_of_service} onChange={(e) => setForm({ ...form, years_of_service: e.target.value })} /></div>
                <div className="input-group"><label>تاریخ تقرر *</label><input type="date" className="input-control" required value={form.registered_date} onChange={(e) => setForm({ ...form, registered_date: e.target.value })} /></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-surface" onClick={() => setModalMode(null)}>انصراف</button>
                <button type="submit" className="btn btn-primary">ذخیره تغییرات</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="تأیید غیرفعال‌سازی کارمند"
        message="آیا از غیرفعال‌سازی پرونده این استاد/کارمند اطمینان دارید؟"
        targetName={confirmTarget ? `${confirmTarget.name} ${confirmTarget.last_name}` : ''}
        onConfirm={handleDisable}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
