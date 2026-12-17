import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function FinancePage({ onNotify }) {
  const { lookups } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'fees');
  const [loading, setLoading] = useState(true);
  const [feesData, setFeesData] = useState({ kpis: {}, results: [] });
  const [expensesData, setExpensesData] = useState({ total_expenses: 0, salaries_total: 0, categories: [], results: [] });
  const [reportData, setReportData] = useState(null);
  const [receiptFee, setReceiptFee] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'fee'|'expense', item }

  // Forms
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [feeForm, setFeeForm] = useState({
    student_id: '',
    month_id: '',
    year_id: '',
    amount: 2000,
    paied: 2000,
    fee_category: 'شهریه ماهوار',
    payment_method: 'نقدی (صندوق مکتب)',
    notes: '',
  });
  const [studentsList, setStudentsList] = useState([]);
  const [expenseForm, setExpenseForm] = useState({
    category: 'معاشات استادان و پرسونل',
    title: '',
    amount: '',
    recipient: '',
    payment_method: 'نقدی',
  });

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setTab(t);
  }, [searchParams]);

  useEffect(() => {
    api.get('/students/').then((res) => {
      setStudentsList(res.results || []);
      if (res.results?.[0] && !feeForm.student_id) {
        setFeeForm((prev) => ({
          ...prev,
          student_id: res.results[0].id,
          month_id: lookups?.months?.[0]?.id || 1,
          year_id: lookups?.active_academic_year?.id || lookups?.academic_years?.[0]?.id || 1,
        }));
      }
    }).catch(() => {});
  }, [lookups]);

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'fees') {
        const res = await api.get('/finance/fees/');
        setFeesData(res);
      } else if (tab === 'expenses') {
        const res = await api.get('/finance/expenses/');
        setExpensesData(res);
      } else if (tab === 'report') {
        const res = await api.get('/finance/report/');
        setReportData(res);
      }
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, onNotify]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleCreateFee = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/fees/', feeForm);
      onNotify?.('قبض پرداختی فیس با موفقیت صادر شد.', 'success');
      setFeeModalOpen(false);
      loadTab();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/expenses/', {
        ...expenseForm,
        year_id: lookups?.active_academic_year?.id,
      });
      onNotify?.('سند هزینه با موفقیت ثبت گردید.', 'success');
      setExpenseForm({ ...expenseForm, title: '', amount: '', recipient: '' });
      loadTab();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      const endpoint =
        confirmDelete.type === 'fee'
          ? `/finance/fees/${confirmDelete.item.id}/`
          : `/finance/expenses/${confirmDelete.item.id}/`;
      const res = await api.delete(endpoint);
      onNotify?.(res.detail, 'success');
      setConfirmDelete(null);
      loadTab();
    } catch (err) {
      onNotify?.(err.message, 'error');
    }
  };

  return (
    <div className="container">
      <section className="hero-header">
        <div className="hero-title-area">
          <span className="system-badge"><i className="fa-solid fa-coins"></i> امور مالی و حسابداری مکتب</span>
          <h1>مدیریت فیس، مصارف و بیلان مالی (AFN)</h1>
          <p>صدور قبض شهریه، تبدیل خودکار مبالغ به حروف دری، ثبت مصارف و گزارش تراز مالی.</p>
        </div>
        <div className="hero-actions">
          <div className="module-tabs">
            <button type="button" className={`module-tab-btn ${tab === 'fees' ? 'active' : ''}`} onClick={() => setTab('fees')}>فیس و قبوض</button>
            <button type="button" className={`module-tab-btn ${tab === 'expenses' ? 'active' : ''}`} onClick={() => setTab('expenses')}>مصارف و هزینه‌ها</button>
            <button type="button" className={`module-tab-btn ${tab === 'report' ? 'active' : ''}`} onClick={() => setTab('report')}>بیلان مالی</button>
          </div>
          {tab === 'fees' && (
            <button type="button" className="btn btn-primary" onClick={() => setFeeModalOpen(true)}>
              <i className="fa-solid fa-plus"></i> ثبت قبض فیس
            </button>
          )}
        </div>
      </section>

      {loading ? (
        <div className="page-loader"><div className="spinner"></div><span>در حال بارگذاری اطلاعات مالی...</span></div>
      ) : (
        <>
          {tab === 'fees' && (
            <>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-header"><span className="stat-title">مجموع وصول‌شده</span><div className="stat-icon icon-green"><i className="fa-solid fa-money-bill-trend-up"></i></div></div><div className="stat-value">{Number(feesData.kpis?.total_collected || 0).toLocaleString()} <small className="stat-unit">AFN</small></div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">مبلغ مصوب کل</span><div className="stat-icon icon-blue"><i className="fa-solid fa-file-invoice-dollar"></i></div></div><div className="stat-value">{Number(feesData.kpis?.total_approved || 0).toLocaleString()} <small className="stat-unit">AFN</small></div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">باقی‌دار شاگردان</span><div className="stat-icon icon-rose"><i className="fa-solid fa-hourglass-half"></i></div></div><div className="stat-value">{Number(feesData.kpis?.total_remaining || 0).toLocaleString()} <small className="stat-unit">AFN</small></div></div>
              </div>
              <section className="table-section">
                <div className="table-responsive">
                  <table className="data-table">
                    <thead><tr><th>رسید</th><th>شاگرد</th><th>صنف</th><th>ماه</th><th>مصوب</th><th>پرداختی</th><th>باقی</th><th>وضعیت</th><th>عملیات</th></tr></thead>
                    <tbody>
                      {(feesData.results || []).map((f) => (
                        <tr key={f.id}>
                          <td><span className="code-pill">{f.receipt_number || f.id}</span></td>
                          <td><strong>{f.student_name}</strong></td>
                          <td>{f.class_label}</td>
                          <td>{f.month_name}</td>
                          <td>{Number(f.amount).toLocaleString()}</td>
                          <td><strong>{Number(f.paied).toLocaleString()}</strong></td>
                          <td>{Number(f.remaining).toLocaleString()}</td>
                          <td><span className={`badge ${f.remaining === 0 ? 'badge-success' : 'badge-warning'}`}>{f.status_label}</span></td>
                          <td>
                            <div className="action-btns-group">
                              <button type="button" className="btn-action-view" title="مشاهده قبض" onClick={() => api.get(`/finance/fees/${f.id}/`).then(setReceiptFee)}><i className="fa-solid fa-receipt"></i></button>
                              <button type="button" className="btn-action-delete" title="حذف" onClick={() => setConfirmDelete({ type: 'fee', item: f })}><i className="fa-solid fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === 'expenses' && (
            <>
              <section className="card" style={{ marginBottom: '18px' }}>
                <div className="card-header border-bottom"><h3>ثبت سند هزینه جدید</h3></div>
                <form onSubmit={handleCreateExpense} className="filter-row">
                  <div className="input-group">
                    <label>دسته‌بندی</label>
                    <select className="input-control" value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
                      {(expensesData.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="input-group"><label>شرح هزینه *</label><input className="input-control" required value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} /></div>
                  <div className="input-group"><label>مبلغ (افغانی) *</label><input type="number" className="input-control" required value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} /></div>
                  <div className="input-group"><label>گیرنده</label><input className="input-control" value={expenseForm.recipient} onChange={(e) => setExpenseForm({ ...expenseForm, recipient: e.target.value })} /></div>
                  <button type="submit" className="btn btn-primary"><i className="fa-solid fa-plus"></i> ثبت مصرف</button>
                </form>
              </section>

              <section className="table-section">
                <div className="table-header"><div className="table-title"><h2>سندهای مصرف ({Number(expensesData.total_expenses || 0).toLocaleString()} افغانی)</h2></div></div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead><tr><th>شماره سند</th><th>شرح هزینه</th><th>دسته‌بندی</th><th>گیرنده</th><th>تاریخ</th><th>مبلغ (AFN)</th><th>حذف</th></tr></thead>
                    <tbody>
                      {(expensesData.results || []).map((ex) => (
                        <tr key={ex.id}>
                          <td><span className="code-pill">{ex.receipt_number}</span></td>
                          <td><strong>{ex.title}</strong></td>
                          <td>{ex.category}</td>
                          <td>{ex.recipient || '—'}</td>
                          <td>{ex.payment_date}</td>
                          <td><strong>{Number(ex.amount).toLocaleString()}</strong></td>
                          <td><button type="button" className="btn-action-delete" onClick={() => setConfirmDelete({ type: 'expense', item: ex })}><i className="fa-solid fa-trash"></i></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === 'report' && reportData?.report && (
            <>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-header"><span className="stat-title">کل عواید وصول‌شده</span><div className="stat-icon icon-green"><i className="fa-solid fa-arrow-trend-up"></i></div></div><div className="stat-value">{Number(reportData.report.total_revenue_collected || 0).toLocaleString()} AFN</div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">کل مصارف سال</span><div className="stat-icon icon-rose"><i className="fa-solid fa-arrow-trend-down"></i></div></div><div className="stat-value">{Number(reportData.report.total_expenses || 0).toLocaleString()} AFN</div></div>
                <div className="stat-card"><div className="stat-header"><span className="stat-title">{reportData.report.is_profit ? 'مازاد تراز مالی' : 'کسری بودجه'}</span><div className="stat-icon icon-blue"><i className="fa-solid fa-scale-balanced"></i></div></div><div className="stat-value">{Number(reportData.report.net_operating_balance || 0).toLocaleString()} AFN</div></div>
              </div>
              {reportData.report.monthly_summary?.length > 0 && (
                <section className="table-section">
                  <div className="table-header"><div className="table-title"><h2>بیلان ماهوار عواید و مصارف</h2></div></div>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead><tr><th>ماه</th><th>عواید (AFN)</th><th>مصارف (AFN)</th><th>تراز خالص (AFN)</th></tr></thead>
                      <tbody>
                        {reportData.report.monthly_summary.map((m) => (
                          <tr key={m.month_id}>
                            <td><strong>{m.month_name}</strong></td>
                            <td>{Number(m.revenue).toLocaleString()}</td>
                            <td>{Number(m.expense).toLocaleString()}</td>
                            <td><span className={`badge ${m.is_positive ? 'badge-success' : 'badge-danger'}`}>{Number(m.net).toLocaleString()}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}

      {feeModalOpen && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setFeeModalOpen(false)}>
          <div className="app-modal-card">
            <div className="app-modal-header"><h3>صدور قبض پرداختی فیس</h3><button type="button" className="confirm-modal-close-btn" onClick={() => setFeeModalOpen(false)}><i className="fa-solid fa-xmark"></i></button></div>
            <form onSubmit={handleCreateFee}>
              <div className="form-grid">
                <div className="input-group"><label>شاگرد</label><select className="input-control" value={feeForm.student_id} onChange={(e) => setFeeForm({ ...feeForm, student_id: e.target.value })}>{studentsList.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.school_id})</option>)}</select></div>
                <div className="input-group"><label>ماه</label><select className="input-control" value={feeForm.month_id} onChange={(e) => setFeeForm({ ...feeForm, month_id: e.target.value })}>{(lookups?.months || []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                <div className="input-group"><label>مبلغ مصوب (AFN)</label><input type="number" className="input-control" value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} /></div>
                <div className="input-group"><label>مبلغ پرداختی (AFN)</label><input type="number" className="input-control" value={feeForm.paied} onChange={(e) => setFeeForm({ ...feeForm, paied: e.target.value })} /></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-surface" onClick={() => setFeeModalOpen(false)}>انصراف</button>
                <button type="submit" className="btn btn-primary">صدور قبض</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receiptFee && (
        <div className="app-modal-overlay" onClick={(e) => e.target === e.currentTarget && setReceiptFee(null)}>
          <div className="app-modal-card">
            <div className="app-modal-header">
              <h3>قبض رسمی پرداختی #{receiptFee.receipt_number}</h3>
              <button type="button" className="confirm-modal-close-btn" onClick={() => setReceiptFee(null)}><i className="fa-solid fa-xmark"></i></button>
            </div>
            <p><strong>شاگرد:</strong> {receiptFee.student_name} (اساس: {receiptFee.student_school_id})</p>
            <p><strong>بابت:</strong> {receiptFee.fee_category} — ماه {receiptFee.month_name}</p>
            <p><strong>مبلغ پرداختی:</strong> {Number(receiptFee.paied).toLocaleString()} افغانی ({receiptFee.paied_words})</p>
            <p><strong>باقی‌مانده:</strong> {Number(receiptFee.remaining).toLocaleString()} افغانی ({receiptFee.remaining_words})</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><i className="fa-solid fa-print"></i> چاپ رسید</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="تأیید حذف سند مالی"
        message="آیا از حذف این سند مالی اطمینان دارید؟"
        targetName={confirmDelete?.item?.receipt_number || confirmDelete?.item?.title || ''}
        confirmText="بله، حذف شود"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
