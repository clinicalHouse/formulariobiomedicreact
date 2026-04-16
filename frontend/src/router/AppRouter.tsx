import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { AdminAreasPage } from '../pages/AdminAreasPage';
import { AdminSedesPage } from '../pages/AdminSedesPage';
import { AdminSedeFormPage } from '../pages/AdminSedeFormPage';
import { SuperadminDashboard } from '../pages/SuperadminDashboard';
import { AdminFormsPage } from '../pages/AdminFormsPage';
import { AdminFormDetailPage } from '../pages/AdminFormDetailPage';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { AdminUserFormPage } from '../pages/AdminUserFormPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { FormularioPage } from '../pages/FormularioPage';
import { ResetClavePage } from '../pages/ResetClavePage';
import { HomeRedirect } from './HomeRedirect';
import { ProtectedRoute } from './ProtectedRoute';
import { SystemRoute } from './SystemRoute';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/formulario" element={<FormularioPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="admin/dashboard"
          element={
            <SystemRoute>
              <SuperadminDashboard />
            </SystemRoute>
          }
        />
        <Route path="reset-clave" element={<ResetClavePage />} />
        <Route path="admin/formularios/:id" element={<AdminFormDetailPage />} />
        <Route
          path="admin/usuarios"
          element={
            <SystemRoute>
              <AdminUsersPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/usuarios/nuevo"
          element={
            <SystemRoute>
              <AdminUserFormPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/usuarios/editar/:id"
          element={
            <SystemRoute>
              <AdminUserFormPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/areas"
          element={
            <SystemRoute>
              <AdminAreasPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/sedes"
          element={
            <SystemRoute>
              <AdminSedesPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/sedes/nuevo"
          element={
            <SystemRoute>
              <AdminSedeFormPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/sedes/editar/:id"
          element={
            <SystemRoute>
              <AdminSedeFormPage />
            </SystemRoute>
          }
        />
        <Route
          path="admin/formularios"
          element={
            <SystemRoute>
              <AdminFormsPage />
            </SystemRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
