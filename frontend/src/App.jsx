import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts & Common
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './auth/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardOverview from './pages/DashboardOverview';
import NotFoundPage from './pages/NotFoundPage';

// Feature Modules (Entry points for 4 individual developers)
import Feature1Entry from './features/feature1';
import Feature2Entry from './features/feature2';
import Feature3Entry from './features/feature3';
import Feature4Entry from './features/feature4';

export function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Dashboard Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardOverview />} />
            <Route path="feature1" element={<Feature1Entry />} />
            <Route path="feature2" element={<Feature2Entry />} />
            <Route path="feature3" element={<Feature3Entry />} />
            <Route path="feature4" element={<Navigate to="/dashboard/feature4/module1" replace />} />
            <Route path="feature4/module1" element={<Feature4Entry module="module1" />} />
            <Route path="feature4/module2" element={<Feature4Entry module="module2" />} />
          </Route>

          {/* 404 Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <Footer />
    </div>
  );
}

export default App;

