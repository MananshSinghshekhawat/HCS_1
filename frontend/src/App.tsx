import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useSelector } from 'react-redux';
import type { RootState } from './store/store';

// Pages
import Login from './pages/Login.tsx';
import Home from './pages/Home.tsx';
import RegisterDoctor from './pages/RegisterDoctor.tsx';
import PatientDashboard from './pages/PatientDashboard.tsx';
import DoctorDashboard from './pages/DoctorDashboard.tsx';
import AdminDashboard from './pages/AdminDashboard.tsx';
import ForgotPassword from './pages/ForgotPassword.tsx';
import Chat from './pages/Chat.tsx';
import AppLayout from './layouts/AppLayout.tsx';
import OrganizationProfile from './pages/OrganizationProfile.tsx';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { userInfo } = useSelector((state: RootState) => state.auth);

  if (!userInfo) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userInfo.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  const { userInfo } = useSelector((state: RootState) => state.auth);

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={userInfo ? <Navigate to="/" /> : <Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/register-doctor" element={userInfo ? <Navigate to="/" /> : <RegisterDoctor />} />

          {/* Protected Routes directly under AppLayout */}
          <Route element={<AppLayout />}>
            {/* Universal Home Selection Hub */}
            <Route path="/" element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } />

            {/* Specific Dashboards */}
            <Route path="/patient" element={
              <ProtectedRoute allowedRoles={['Patient', 'Doctor', 'Admin']}>
                <PatientDashboard />
              </ProtectedRoute>
            } />

            <Route path="/doctor" element={
              <ProtectedRoute allowedRoles={['Doctor']}>
                <DoctorDashboard />
              </ProtectedRoute>
            } />

            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            <Route path="/chat/:consultationId/:otherUserId" element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            } />

            {/* Direct chat without consultation ID yet */}
            <Route path="/chat/direct/:otherUserId" element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            } />

            <Route path="/organization/:id" element={
              <ProtectedRoute>
                <OrganizationProfile />
              </ProtectedRoute>
            } />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <ToastContainer position="bottom-right" />
    </Router>
  );
}

export default App;
