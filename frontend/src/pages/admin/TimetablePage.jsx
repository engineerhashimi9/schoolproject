import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function TimetablePage({ onNotify }) {
  const { lookups } = useAuth();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') || 'class');
  const [classId, setClassId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [yearId, setYearId] = useState('');
  const [dayNum, setDayNum] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [slotModal, setSlotModal] = useState(null);

  useEffect(() => {
    if (lookups && !yearId) {
      setClassId(lookups.classes?.[0]?.id || '');
      setTeacherId(lookups.teachers?.[0]?.id || '');
      setYearId(lookups.active_academic_year?.id || lookups.academic_years?.[0]?.id || '');
    }
  }, [lookups]);

  const loadTimetable = useCallback(async () => {
    if (!yearId) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ mode, year_id: yearId });
      if (mode === 'class' && classId) qs.set('class_id', classId);
      if (mode === 'teacher' && teacherId) qs.set('teacher_id', teacherId);
      if (mode === 'master') qs.set('day', dayNum);
      const res = await api.get(`/timetable/?${qs.toString()}`);
      setData(res);
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [mode, classId, teacherId, yearId, dayNum, onNotify]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const saveSlot = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/timetable/slot/', slotModal);
      onNotify?.(res.detail, 'success');
      setSlotModal(null);
      loadTimetable();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const deleteSlot = async (slotId) => {
    try {
      const res = await api.delete(`/timetable/slot/${slotId}/`);
      onNotify?.(res.detail, 'success');
      setSlotModal(null);
      loadTimetable();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-calendar-week"></i> تقسیم اوقات درسی</span>
          <h1>مدیریت تقسیم اوقات ۶ روزه مکاتب</h1>
          <p>تنظیم ساعات درسی شنبه تا پنج‌شنبه همراه با تشخیص خودکار تداخل ساعت اساتید.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${mode === 'class' ? 'active' : ''}`} onClick={() => setMode('class')}>بر اساس صنف</button>
            <button type="button" className={`module-tab-btn ${mode === 'teacher' ? 'active' : ''}`} onClick={() => setMode('teacher')}>بر اساس استاد</button>
            <button type="button" className={`module-tab-btn ${mode === 'master' ? 'active' : ''}`} onClick={() => setMode('master')}>جدول عمومی مکتب</button>
          </div>
          <button type="button" className="btn btn-outline-dark" onClick={() => window.print()}>
            <i className="fa-solid fa-print"></i> چاپ
          </button>
        </div>
      </section>

      <section className="filters-section">
        <div className="filter-row">
          {mode === 'class' && (
            <div className="input-group">
              <label>صنف</label>
              <select className="input-control" value={classId} onChange={(e) => setClassId(e.target.value)}>
                {(lookups?.classes || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          )}
          {mode === 'teacher' && (
            <div className="input-group">
              <label>استاد</label>
              <select className="input-control" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                {(lookups?.teachers || []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>
          )}
          {mode === 'master' && (
            <div className="input-group">
              <label>روز هفته</label>
              <select className="input-control" value={dayNum} onChange={(e) => setDayNum(Number(e.target.value))}>
                {(data?.days || [{ num: 1, name: 'شنبه' }]).map((d) => <option key={d.num} value={d.num}>{d.name}</option>)}
              </select>
            </div>
          )}
          <div className="input-group">
            <label>سال تعلیمی</label>
            <select className="input-control" value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {(lookups?.academic_years || []).map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="page-loader"><div className="spinner"></div><span>در حال بارگذاری تقسیم اوقات...</span></div>
      ) : data && mode !== 'master' ? (
        <section className="teacher-table-card">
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
                        <td
                          style={{ cursor: mode === 'class' ? 'pointer' : 'default' }}
                          onClick={() => {
                            if (mode !== 'class') return;
                            setSlotModal({
                              slot_id: slot?.id || null,
                              class_id: classId,
                              year_id: yearId,
                              day_of_week: day.day_num,
                              period: idx + 1,
                              subject_id: slot?.subject_id || data.class_subjects?.[0]?.id || '',
                              teacher_id: slot?.teacher_id || lookups?.teachers?.[0]?.id || '',
                              room_number: slot?.room_number || 'اتاق صنف',
                            });
                          }}
                        >
                          {slot ? (
                            <div className="timetable-cell-content">
                              <span className="timetable-cell-subject">{slot.subject_name}</span>
                              <span className="timetable-cell-class">
                                {mode === 'class' ? slot.teacher_name : slot.class_label}
                              </span>
                            </div>
                          ) : (
                            <div className="timetable-cell-content">
                              <span className="timetable-cell-empty">{mode === 'class' ? '+ افزودن' : 'آزاد'}</span>
                            </div>
                          )}
                        </td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : data && mode === 'master' ? (
        <section className="teacher-table-card">
          <div className="table-responsive">
            <table className="weekly-timetable-table">
              <thead>
                <tr>
                  <th className="timetable-day-header">صنف</th>
                  {(data.periods || []).map((p) => <th key={p.num}>ساعت {p.num}<br /><small>{p.time || p.time_slot}</small></th>)}
                </tr>
              </thead>
              <tbody>
                {(data.rows || []).map((r) => (
                  <tr key={r.class_id}>
                    <td className="timetable-day-header">{r.class_label}</td>
                    {r.periods.map((slot, i) => (
                      <td key={i}>
                        {slot ? (
                          <div className="timetable-cell-content">
                            <span className="timetable-cell-subject">{slot.subject_name}</span>
                            <span className="timetable-cell-teacher">{slot.teacher_name}</span>
                          </div>
                        ) : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {slotModal && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setSlotModal(null)}>
          <div className="app-modal-card" style={{ maxWidth: '480px' }}>
            <div className="app-modal-header">
              <h3>{slotModal.slot_id ? 'ویرایش ساعت درسی' : 'ثبت ساعت درسی جدید'}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setSlotModal(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <form onSubmit={saveSlot}>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="input-group">
                  <label>مضمون</label>
                  <select className="input-control" value={slotModal.subject_id} onChange={(e) => setSlotModal({ ...slotModal, subject_id: e.target.value })}>
                    {(data?.class_subjects || lookups?.subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>استاد</label>
                  <select className="input-control" value={slotModal.teacher_id} onChange={(e) => setSlotModal({ ...slotModal, teacher_id: e.target.value })}>
                    {(lookups?.teachers || []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label>اتاق درسی</label>
                  <input className="input-control" value={slotModal.room_number} onChange={(e) => setSlotModal({ ...slotModal, room_number: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                {slotModal.slot_id ? (
                  <button type="button" className="btn btn-danger" onClick={() => deleteSlot(slotModal.slot_id)}>حذف ساعت</button>
                ) : <span />}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-surface" onClick={() => setSlotModal(null)}>انصراف</button>
                  <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
