import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';

import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { HomePage } from './pages/user/HomePage';
import { ProfilePage } from './pages/user/ProfilePage';
import { ComingSoonPage } from './pages/user/ComingSoonPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

import { NoticesPage } from './features/notices/NoticesPage';
import { NoticeDetailPage } from './features/notices/NoticeDetailPage';
import { StudyMaterialPage } from './features/study-material/StudyMaterialPage';
import { FacultyFinderPage } from './features/faculty-finder/FacultyFinderPage';
import { FacultyDetailsPage } from './features/faculty-finder/FacultyDetailsPage';
import { FacultyTimetableManager } from './features/faculty-finder/FacultyTimetableManager';
import { EventsPage } from './features/events/EventsPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Protected Routes wrapped in MainLayout */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<HomePage />} />
              <Route path="notices" element={<NoticesPage />} />
              <Route path="notices/:id" element={<NoticeDetailPage />} />
              <Route path="study-material" element={<StudyMaterialPage />} />
              <Route path="faculty-info" element={<FacultyFinderPage />} />
              <Route path="faculty-info/:id" element={<FacultyDetailsPage />} />
              <Route
                path="faculty/manage-timetable"
                element={
                  <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
                    <FacultyTimetableManager />
                  </ProtectedRoute>
                }
              />
              <Route path="events" element={<EventsPage />} />
              <Route path="placements" element={<ComingSoonPage />} />
              <Route path="profile" element={<ProfilePage />} />

              {/* Admin-only console */}
              <Route
                path="admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

