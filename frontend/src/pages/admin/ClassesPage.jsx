import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

const ALPHA_GRADES = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم', 'یازدهم', 'دوازدهم'];

export default function ClassesPage({ onNotify }) {
  const { lookups, reloadLookups } = useAuth();
  const [searchParams] = useSearchParams();
  const [classesList, setClassesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null);
  const [selected, setSelected] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [form, setForm] = useState({
    grade: 10,
    alpha_grade: 'دهم',
    section: 'الف',
    guidence: '',
    academice_year: '',
    capacity: 35,
    start_time: '08:00',
    end_time: '12:50',
    turn: 'صبح',
  });

  const loadClasses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/classes/');
      setClassesList(res.results || []);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    const vid = searchParams.get('view');
    if (vid) {
      api.get(`/classes/${vid}/`).then((res) => {
        setSelected(res);
        setModalMode('detail');
      }).catch(() => {});
    }
  }, [searchParams]);

  const openCreate = () => {
    setForm({
      grade: 10,
      alpha_grade: 'دهم',
      section: 'ب',
      guidence: '',
      academice_year: lookups?.active_academic_year?.id || lookups?.academic_years?.[0]?.id || '',
      capacity: 35,
      start_time: '08:00',
      end_time: '12:50',
      turn: 'صبح',
    });
    setModalMode('create');
  };

  const openEdit = (c) => {
    setSelected(c);
    setForm({
      grade: c.grade,
      alpha_grade: c.alpha_grade,
      section: c.section,
      guidence: c.guidence || '',
      academice_year: c.academice_year || '',
      capacity: c.capacity,
      start_time: (c.start_time || '08:00').slice(0, 5),
      end_time: (c.end_time || '12:50').slice(0, 5),
      turn: c.turn || 'صبح',
    });
    setModalMode('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await api.post('/classes/', form);
        onNotify?.(`صنف ${form.alpha_grade} شعبه ${form.section} ایجاد شد.`, 'success');
      } else if (modalMode === 'edit' && selected) {
        await api.put(`/classes/${selected.id}/`, form);
        onNotify?.(`مشخصات صنف ${form.alpha_grade} شعبه ${form.section} به‌روزرسانی شد.`, 'success');
      }
      setModalMode(null);
      await loadClasses();
      reloadLookups();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDisable = async () => {
    if (!confirmTarget) return;
    try {
      const res = await api.post(`/classes/${confirmTarget.id}/disable/`, {});
      onNotify?.(res.detail, 'success');
      setConfirmTarget(null);
      loadClasses();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-chalkboard"></i> مدیریت صنوف</span>
          <h1>صنف‌ها و شعبات تعلیمی</h1>
          <p>تنظیم ظرفیت، تایم درسی، سال تعلیمی و تعیین نگران رسمی هر صنف.</p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="fa-solid fa-plus-circle"></i> ایجاد صنف جدید
          </button>
        </div>
      </section>

      <section className="table-section">
        <div className="table-header">
          <div className="table-title">
            <div className="table-icon"><i className="fa-solid fa-school"></i></div>
            <div className="table-info">
              <h2>فهرست صنف‌های مکتب</h2>
              <p>مجموع: {classesList.length} صنف</p>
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
                  <th>صنف و شعبه</th>
                  <th>نگران صنف</th>
                  <th>ظرفیت / ثبت‌نام</th>
                  <th>نوبت</th>
                  <th>سال تعلیمی</th>
                  <th>وضعیت</th>
                  <th style={{ textAlign: 'center' }}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {classesList.map((c, idx) => (
                  <tr key={c.id}>
                    <td>{idx + 1}</td>
                    <td><strong>صنف {c.alpha_grade} — شعبه {c.section}</strong></td>
                    <td>{c.guidence_name || 'تعیین‌نشده'}</td>
                    <td>{c.registered_count} / {c.capacity} نفر ({c.registered_percentage}٪)</td>
                    <td>{c.turn}</td>
                    <td>{c.academic_year_val}</td>
                    <td>
                      <span className={`badge ${c.status === 1 ? 'badge-success' : 'badge-danger'}`}>
                        {c.status === 1 ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns-group">
                        <button
                          type="button"
                          className="btn-action-view"
                          title="مشاهده شاگردان صنف"
                          onClick={() => api.get(`/classes/${c.id}/`).then((res) => { setSelected(res); setModalMode('detail'); })}
                        >
                          <i className="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" className="btn-action-edit" title="ویرایش" onClick={() => openEdit(c)}>
                          <i className="fa-solid fa-pen"></i>
                        </button>
                        {c.status === 1 && (
                          <button type="button" className="btn-action-delete" title="غیرفعال‌سازی" onClick={() => setConfirmTarget(c)}>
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

      {modalMode === 'detail' && selected && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>صنف {selected.alpha_grade} — شعبه {selected.section} ({selected.registered_count} شاگرد)</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <p style={{ marginBottom: '12px', color: '#475569' }}>
              نگران صنف: <strong>{selected.guidence_name || 'تعیین‌نشده'}</strong> | ظرفیت باقیمانده: <strong>{selected.remaining_capacity}</strong>
            </p>
            <div className="table-responsive">
              <table className="dashboard-table">
                <thead>
                  <tr><th>#</th><th>نام شاگرد</th><th>نام پدر</th><th>نمبر اساس</th><th>شماره تماس</th></tr>
                </thead>
                <tbody>
                  {(selected.students || []).map((st, i) => (
                    <tr key={st.id}>
                      <td>{i + 1}</td>
                      <td><strong>{st.name}</strong></td>
                      <td>{st.fname}</td>
                      <td><span className="code-pill">{st.school_id}</span></td>
                      <td><span className="phone-ltr">{st.phone}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>{modalMode === 'create' ? 'ایجاد صنف جدید' : `ویرایش صنف ${selected?.alpha_grade} - ${selected?.section}`}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="input-group">
                  <label>صنف (پایه ۱ تا ۱۲)</label>
                  <select
                    className="input-control"
                    value={form.grade}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      setForm({ ...form, grade: g, alpha_grade: ALPHA_GRADES[g - 1] || String(g) });
                    }}
                  >
                    {ALPHA_GRADES.map((ag, idx) => <option key={idx + 1} value={idx + 1}>{idx + 1} - {ag}</option>)}
                  </select>
                </div>
                <div className="input-group"><label>شعبه *</label><input className="input-control" required value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></div>
                <div className="input-group">
                  <label>نگران صنف</label>
                  <select className="input-control" value={form.guidence} onChange={(e) => setForm({ ...form, guidence: e.target.value })}>
                    <option value="">بدون نگران</option>
                    {(lookups?.teachers || []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>سال تعلیمی</label>
                  <select className="input-control" value={form.academice_year} onChange={(e) => setForm({ ...form, academice_year: e.target.value })}>
                    {(lookups?.academic_years || []).map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
                  </select>
                </div>
                <div className="input-group"><label>ظرفیت</label><input type="number" className="input-control" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></div>
                <div className="input-group">
                  <label>نوبت درسی</label>
                  <select className="input-control" value={form.turn} onChange={(e) => setForm({ ...form, turn: e.target.value })}>
                    <option value="صبح">صبح</option>
                    <option value="بعد از ظهر">بعد از ظهر</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-surface" onClick={() => setModalMode(null)}>انصراف</button>
                <button type="submit" className="btn btn-primary">ذخیره صنف</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="تأیید غیرفعال‌سازی صنف"
        message="آیا از غیرفعال‌سازی این صنف اطمینان دارید؟"
        targetName={confirmTarget ? `صنف ${confirmTarget.alpha_grade} - ${confirmTarget.section}` : ''}
        onConfirm={handleDisable}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
