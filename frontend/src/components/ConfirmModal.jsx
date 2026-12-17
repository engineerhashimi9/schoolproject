import React, { useEffect } from 'react';

export default function ConfirmModal({
  open,
  title = 'تأیید عملیات',
  message = 'آیا از انجام این عملیات اطمینان دارید؟',
  targetName = '',
  confirmText = 'بله، تأیید و اجرا شود',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="confirm-modal-overlay active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="confirm-modal-card" role="dialog" aria-modal="true" aria-labelledby="confirmModalTitle">
        <div className="confirm-modal-header">
          <div className="confirm-modal-icon-badge">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          </div>
          <button type="button" className="confirm-modal-close-btn" onClick={onCancel} aria-label="بستن">
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <div className="confirm-modal-content">
          <h3 className="confirm-modal-title" id="confirmModalTitle">{title}</h3>
          <p className="confirm-modal-text">{message}</p>
          {targetName && (
            <div className="confirm-modal-target-box">
              <span className="confirm-modal-target-label">مورد انتخابی:</span>
              <strong className="confirm-modal-target-name">{targetName}</strong>
            </div>
          )}
          <div className="confirm-modal-subtext">
            <i className="fa-solid fa-circle-info" aria-hidden="true"></i>
            <span>این تغییر در سوابق سیستم ثبت می‌گردد.</span>
          </div>
        </div>

        <div className="confirm-modal-actions">
          <button type="button" className="btn btn-surface" onClick={onCancel}>
            <i className="fa-solid fa-xmark" aria-hidden="true"></i> انصراف
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            <i className="fa-solid fa-check" aria-hidden="true"></i> {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
