import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

const EMPTY_FORM = {
  school_id: '',
  card_id: '',
  name: '',
  fname: '',
  gfname: '',
  birth_date: '2010-01-01',
  nationality: 'افغان',
  father_job: '',
  phone: '',
  mother_language: '',
  status: 1,
  registered_date: '2024-03-21',
  original_province: '',
  original_district: '',
  original_zone: 1,
  original_village: '',
  now_province: '',
  now_district: '',
  now_zone: 1,
  now_village: '',
  class_id: '',
};

export default function StudentsPage({ onNotify }) {
  const { lookups } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [classFilter, setClassFilter] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'detail'
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (classFilter) qs.set('class_id', classFilter);
      const res = await api.get(`/students/?${qs.toString()}`);
      setStudents(res.results || []);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, classFilter, onNotify]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({});
    } else if (searchParams.get('view')) {
      const vid = Number(searchParams.get('view'));
      api.get(`/students/${vid}/`).then((st) => {
        setSelectedStudent(st);
        setModalMode('detail');
      }).catch(() => {});
    }
  }, [searchParams]);

  const openCreateModal = () => {
    const firstLang = lookups?.languages?.[0]?.id || 1;
    const firstProv = lookups?.provinces?.[0]?.id || 1;
    const firstDist = lookups?.districts?.find((d) => d.province === firstProv)?.id || lookups?.districts?.[0]?.id || 1;
    const firstCls = lookups?.classes?.[0]?.id || '';
    setForm({
      ...EMPTY_FORM,
      mother_language: firstLang,
      original_province: firstProv,
      original_district: firstDist,
      now_province: firstProv,
      now_district: firstDist,
      class_id: firstCls,
    });
    setModalMode('create');
  };

  const openEditModal = (st) => {
    setSelectedStudent(st);
    setForm({
      school_id: st.school_id,
      card_id: st.card_id,
      name: st.name,
      fname: st.fname,
      gfname: st.gfname,
      birth_date: st.birth_date,
      nationality: st.nationality,
      father_job: st.father_job_name || '',
      phone: st.phone,
      mother_language: st.mother_language || '',
      status: st.status || 1,
      registered_date: st.registered_date,
      original_province: st.original_province || '',
      original_district: st.original_district || '',
      original_zone: st.original_zone || 1,
      original_village: st.original_village || '',
      now_province: st.now_province || '',
      now_district: st.now_district || '',
      now_zone: st.now_zone || 1,
      now_village: st.now_village || '',
      class_id: st.current_class?.id || '',
    });
    setModalMode('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (modalMode === 'create') {
        await api.post('/students/', form);
        onNotify?.(`دانش‌آموز «${form.name}» با موفقیت ثبت شد.`, 'success');
      } else if (modalMode === 'edit' && selectedStudent) {
        await api.put(`/students/${selectedStudent.id}/`, form);
        onNotify?.(`پرونده دانش‌آموز «${form.name}» به‌روزرسانی شد.`, 'success');
      }
      setModalMode(null);
      loadStudents();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDisable = async () => {
    if (!confirmTarget) return;
    try {
      const res = await api.post(`/students/${confirmTarget.id}/disable/`, {});
      onNotify?.(res.detail, 'success');
      setConfirmTarget(null);
      loadStudents();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const districtsFor = (provId) =>
    (lookups?.districts || []).filter((d) => String(d.province) === String(provId));

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-user-graduate"></i> مدیریت متعلمین</span>
          <h1>لیست و پرونده شاگردان مکتب</h1>
          <p>ثبت‌نام اساس، ویرایش مشخصات هویتی و سکونت، تخصیص صنف و مدیریت وضعیت متعلمین.</p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <i className="fa-solid fa-user-plus"></i> ثبت‌نام شاگرد جدید
          </button>
        </div>
      </section>

      <section className="filters-section">
        <div className="filter-row">
          <div className="input-group">
            <label htmlFor="st-search"><i className="fa-solid fa-magnifying-glass"></i> جستجو</label>
            <input
              id="st-search"
              type="search"
              className="input-control"
              placeholder="نام، نام پدر، نمبر اساس، تذکره یا تماس..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="input-group" style={{ maxWidth: '260px' }}>
            <label htmlFor="st-cls"><i className="fa-solid fa-chalkboard"></i> فیلتر صنف</label>
            <select
              id="st-cls"
              className="input-control"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="">همه صنوف</option>
              {(lookups?.classes || []).map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="table-section">
        <div className="table-header">
          <div className="table-title">
            <div className="table-icon"><i className="fa-solid fa-users"></i></div>
            <div className="table-info">
              <h2>فهرست شاگردان ثبت‌شده</h2>
              <p>مجموع: {students.length} متعلم</p>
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
                  <th>نام متعلم</th>
                  <th>نام پدر</th>
                  <th>نمبر اساس</th>
                  <th>صنف فعلی</th>
                  <th>شماره تماس</th>
                  <th>وضعیت</th>
                  <th style={{ textAlign: 'center' }}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st, idx) => (
                  <tr key={st.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <div className="student-info">
                        <strong>{st.name}</strong>
                        <span>پدرکلان: {st.gfname}</span>
                      </div>
                    </td>
                    <td>{st.fname}</td>
                    <td><span className="code-pill">{st.school_id}</span></td>
                    <td>{st.current_class ? `${st.current_class.alpha_grade} - ${st.current_class.section}` : 'ثبت‌نشده'}</td>
                    <td><span className="phone-ltr">{st.phone}</span></td>
                    <td>
                      <span className={`badge ${st.status === 1 ? 'badge-success' : 'badge-danger'}`}>
                        {st.status === 1 ? 'فعال' : (st.status_name || 'غیرفعال')}
                      </span>
                    </td>
                    <td>
                      <div className="action-btns-group">
                        <button
                          type="button"
                          className="btn-action-view"
                          title="مشاهده جزئیات"
                          onClick={() => { setSelectedStudent(st); setModalMode('detail'); }}
                        >
                          <i className="fa-solid fa-eye"></i>
                        </button>
                        <button
                          type="button"
                          className="btn-action-edit"
                          title="ویرایش پرونده"
                          onClick={() => openEditModal(st)}
                        >
                          <i className="fa-solid fa-pen"></i>
                        </button>
                        {st.status === 1 && (
                          <button
                            type="button"
                            className="btn-action-delete"
                            title="غیرفعال‌سازی"
                            onClick={() => setConfirmTarget(st)}
                          >
                            <i className="fa-solid fa-ban"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#94a3b8' }}>
                      شاگردی مطابق جستجوی شما یافت نشد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalMode === 'detail' && selectedStudent && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>پرونده هویتی شاگرد: {selectedStudent.name}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="form-grid">
              <div><strong>نام و تخلص:</strong> {selectedStudent.name}</div>
              <div><strong>نام پدر:</strong> {selectedStudent.fname}</div>
              <div><strong>نام پدرکلان:</strong> {selectedStudent.gfname}</div>
              <div><strong>نمبر اساس:</strong> {selectedStudent.school_id}</div>
              <div><strong>تذکره:</strong> {selectedStudent.card_id}</div>
              <div><strong>تماس:</strong> <span className="phone-ltr">{selectedStudent.phone}</span></div>
              <div><strong>زبان مادری:</strong> {selectedStudent.mother_language_name}</div>
              <div><strong>شغل پدر:</strong> {selectedStudent.father_job_name}</div>
              <div><strong>سکونت اصلی:</strong> {selectedStudent.original_province_name} / {selectedStudent.original_district_name} / {selectedStudent.original_village}</div>
              <div><strong>سکونت فعلی:</strong> {selectedStudent.now_province_name} / {selectedStudent.now_district_name} / {selectedStudent.now_village}</div>
            </div>
          </div>
        </div>
      )}

      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalMode(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>{modalMode === 'create' ? 'ثبت‌نام دانش‌آموز جدید' : `ویرایش پرونده: ${selectedStudent?.name}`}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setModalMode(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="input-group">
                  <label>نمبر اساس *</label>
                  <input type="number" className="input-control" required value={form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>نمبر تذکره *</label>
                  <input type="text" className="input-control" required value={form.card_id} onChange={(e) => setForm({ ...form, card_id: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>نام و تخلص *</label>
                  <input type="text" className="input-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>نام پدر *</label>
                  <input type="text" className="input-control" required value={form.fname} onChange={(e) => setForm({ ...form, fname: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>نام پدرکلان *</label>
                  <input type="text" className="input-control" required value={form.gfname} onChange={(e) => setForm({ ...form, gfname: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>تاریخ تولد *</label>
                  <input type="date" className="input-control" required value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>شماره تماس *</label>
                  <input type="text" className="input-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>شغل پدر *</label>
                  <input type="text" className="input-control" required value={form.father_job} onChange={(e) => setForm({ ...form, father_job: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>زبان مادری</label>
                  <select className="input-control" value={form.mother_language} onChange={(e) => setForm({ ...form, mother_language: e.target.value })}>
                    {(lookups?.languages || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>صنف تعلیمی</label>
                  <select className="input-control" value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>
                    <option value="">انتخاب صنف</option>
                    {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>ولایت فعلی</label>
                  <select className="input-control" value={form.now_province} onChange={(e) => setForm({ ...form, now_province: e.target.value, now_district: districtsFor(e.target.value)[0]?.id || '' })}>
                    {(lookups?.provinces || []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>ولسوالی فعلی</label>
                  <select className="input-control" value={form.now_district} onChange={(e) => setForm({ ...form, now_district: e.target.value })}>
                    {districtsFor(form.now_province).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>قریه / گذر فعلی *</label>
                  <input type="text" className="input-control" required value={form.now_village} onChange={(e) => setForm({ ...form, now_village: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>قریه اصلی *</label>
                  <input type="text" className="input-control" required value={form.original_village} onChange={(e) => setForm({ ...form, original_village: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>تاریخ ثبت‌نام *</label>
                  <input type="date" className="input-control" required value={form.registered_date} onChange={(e) => setForm({ ...form, registered_date: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-surface" onClick={() => setModalMode(null)}>انصراف</button>
                <button type="submit" className="btn btn-primary">ذخیره اطلاعات</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="تأیید غیرفعال‌سازی شاگرد"
        message="آیا از غیرفعال‌سازی پرونده این دانش‌آموز اطمینان دارید؟"
        targetName={confirmTarget ? `${confirmTarget.name} (اساس: ${confirmTarget.school_id})` : ''}
        confirmText="بله، غیرفعال شود"
        onConfirm={handleDisable}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
