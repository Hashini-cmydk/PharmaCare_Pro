import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Billing from './pages/Billing';
import Suppliers from './pages/Suppliers';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Availability from './pages/Availability';
import Branches from './pages/Branches';
function Private() {
  const { user, loading } = useAuth();
  if (loading)
    return <div className="min-h-screen grid place-items-center">Loading PharmaCare Pro...</div>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}
function HomeRedirect() {
  const { user } = useAuth();
  if (user.role === 'BRANCH') return <Navigate to="/inventory" replace />;
  return <Dashboard />;
}
function RolePage({ allowed, children }) {
  const { user } = useAuth();
  return allowed.includes(user.role) ? children : <Navigate to="/" replace />;
}
function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Private />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/inventory" element={<RolePage allowed={['OWNER', 'BRANCH']}><Inventory /></RolePage>} />
        <Route path="/billing" element={<RolePage allowed={['OWNER', 'CASHIER']}><Billing /></RolePage>} />
        <Route path="/suppliers" element={<RolePage allowed={['OWNER']}><Suppliers /></RolePage>} />
        <Route path="/sales" element={<RolePage allowed={['OWNER', 'CASHIER']}><Sales /></RolePage>} />
        <Route path="/reports" element={<RolePage allowed={['OWNER', 'CASHIER']}><Reports /></RolePage>} />
        <Route path="/users" element={<RolePage allowed={['OWNER']}><Users /></RolePage>} />
        <Route path="/availability" element={<RolePage allowed={['OWNER', 'BRANCH']}><Availability /></RolePage>} />
        <Route path="/branches" element={<RolePage allowed={['OWNER']}><Branches /></RolePage>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
