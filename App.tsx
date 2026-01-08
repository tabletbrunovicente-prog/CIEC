
import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import NewAnomaly from './pages/NewAnomaly';
import AnomalyList from './pages/AnomalyList';
import AnomalyDetail from './pages/AnomalyDetail';
import MapAnomalies from './pages/MapAnomalies';
import Settings from './pages/Settings';
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { UserRole } from './types';
import { SyncService } from './services/syncService';

function App() {
  useEffect(() => {
    // Inicializa o serviço de sincronização offline/online
    SyncService.init();
  }, []);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/new" element={
            <ProtectedRoute>
              <Layout><NewAnomaly /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/list" element={
            <ProtectedRoute>
              <Layout><AnomalyList /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/detail/:id" element={
            <ProtectedRoute>
              <Layout><AnomalyDetail /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/map" element={
            <ProtectedRoute>
              <Layout><MapAnomalies /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/settings" element={
            <ProtectedRoute allowedRoles={[UserRole.PCM]}>
              <Layout><Settings /></Layout>
            </ProtectedRoute>
          } />

        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
