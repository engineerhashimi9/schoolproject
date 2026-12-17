import React, { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import StudentsPage from './pages/admin/StudentsPage';
import WorkersPage from './pages/admin/WorkersPage';
import ClassesPage from './pages/admin/ClassesPage';
import AttendancePage from './pages/admin/AttendancePage';
import AssessmentsPage from './pages/admin/AssessmentsPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import ExamsPage from './pages/admin/ExamsPage';
import FinancePage from './pages/admin/FinancePage';
import TimetablePage from './pages/admin/TimetablePage';
import {
  TeacherAssessmentPage,
  TeacherAttendancePage,
  TeacherDashboardPage,
  TeacherProfilePage,
  TeacherShaqqaPage,
  TeacherStudentsPage,
  TeacherTimetablePage,
} from './pages/teacher/TeacherPages';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-loader" style={{ minHeight: '100vh' }}>
        <div className="spinner"></div>
        <span>در حال بررسی نشست کاربری...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'teacher' ? '/teachers' : '/dashboard'} replace />;
  }
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'teacher' ? '/teachers' : '/dashboard'} replace />;
}

function AppRoutes() {
  const [flashMessage, setFlashMessage] = useState(null);

  const notify = useCallback((text, type = 'success') => {
    setFlashMessage({ text, type });
    setTimeout(() => setFlashMessage(null), 6000);
  }, []);

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Admin Routes */}
      <Route
        path="/dashboard/*"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout mode="admin" flashMessage={flashMessage} onDismissFlash={() => setFlashMessage(null)}>
              <Routes>
                <Route index element={<AdminDashboardPage onNotify={notify} />} />
                <Route path="students" element={<StudentsPage onNotify={notify} />} />
                <Route path="workers" element={<WorkersPage onNotify={notify} />} />
                <Route path="classes" element={<ClassesPage onNotify={notify} />} />
                <Route path="attendance" element={<AttendancePage onNotify={notify} />} />
                <Route path="assessments" element={<AssessmentsPage onNotify={notify} />} />
                <Route path="subjects" element={<SubjectsPage onNotify={notify} />} />
                <Route path="exams" element={<ExamsPage onNotify={notify} />} />
                <Route path="finance" element={<FinancePage onNotify={notify} />} />
                <Route path="timetable" element={<TimetablePage onNotify={notify} />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Teacher Portal Routes (accessible by teachers & staff admins) */}
      <Route
        path="/teachers/*"
        element={
          <ProtectedRoute allowedRoles={['teacher', 'admin']}>
            <Layout mode="teacher" flashMessage={flashMessage} onDismissFlash={() => setFlashMessage(null)}>
              <Routes>
                <Route index element={<TeacherDashboardPage onNotify={notify} />} />
                <Route path="attendance" element={<TeacherAttendancePage onNotify={notify} />} />
                <Route path="assessment" element={<TeacherAssessmentPage onNotify={notify} />} />
                <Route path="shaqqa" element={<TeacherShaqqaPage onNotify={notify} />} />
                <Route path="timetable" element={<TeacherTimetablePage onNotify={notify} />} />
                <Route path="students" element={<TeacherStudentsPage onNotify={notify} />} />
                <Route path="profile" element={<TeacherProfilePage onNotify={notify} />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
