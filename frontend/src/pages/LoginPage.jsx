import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'teacher' ? '/teachers' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      navigate(loggedUser.role === 'teacher' ? '/teachers' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'ایمیل یا رمز عبور اشتباه است!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page-root">
      <div className="login-wrapper">
        <div className="login-header-section">
          <div className="login-logo-circle">
            <img src="/assets/logo.png" alt="لوگوی لیسه عالی اهل بیت (ص)" />
          </div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '4px' }}>
            لیسه عالی خصوصی اهل بیت رسول‌الله (ص)
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.92rem' }}>
            سامانه جامع نظارت تعلیمی و پورتال مدیریت (نسخه React + Django API)
          </p>
        </div>

        <div className="login-card">
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
              <div className="alert-icon">
                <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                <span>{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="login-form-group">
              <label htmlFor="email">شناسه کاربری / آدرس ایمیل</label>
              <input
                id="email"
                type="email"
                className="input-control"
                placeholder="admin@school.af"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                dir="ltr"
                style={{ textAlign: 'right' }}
              />
            </div>

            <div className="login-form-group">
              <label htmlFor="password">رمز عبور امنیتی</label>
              <input
                id="password"
                type="password"
                className="input-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                dir="ltr"
                style={{ textAlign: 'right' }}
              />
            </div>

            <button type="submit" className="login-submit-btn" disabled={submitting}>
              <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
              <span>{submitting ? 'در حال احراز هویت...' : 'ورود به پورتال سامانه'}</span>
            </button>
          </form>

          <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #e2e8f0', fontSize: '12.5px', color: '#64748b', textAlign: 'center' }}>
            <i className="fa-solid fa-shield-halved" style={{ color: '#2563eb', marginLeft: '6px' }} aria-hidden="true"></i>
            تشخیص خودکار نقش مدیر مکتب و استاد هنگام ورود با توکن امنیتی JWT.
          </div>
        </div>
      </div>
    </div>
  );
}
