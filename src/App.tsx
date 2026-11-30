import { Route, Routes } from "react-router";
import AppLayout from "./components/layout/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import { NotFoundPage } from "./pages/ModulePage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import UpdatePasswordPage from "./pages/UpdatePasswordPage";
import AccessDeniedPage from "./pages/AccessDeniedPage";
import RequireAuth from "./features/auth/RequireAuth";
import GuestOnlyRoute from "./features/auth/GuestOnlyRoute";
import MaterialsPage from "./features/materiales/MaterialsPage";
import ProductsPage from "./features/productos/ProductsPage";
import RecipesPage from "./features/recetas/RecipesPage";
import ProvidersPage from "./features/compras/ProvidersPage";
import PurchasesPage from "./features/compras/PurchasesPage";
import InventoryPage from "./features/inventario/InventoryPage";
import ProductionPage from "./features/produccion/ProductionPage";
import QuotesPage from "./features/cotizaciones/QuotesPage";
import ClientsPage from "./features/clientes/ClientsPage";
import OrdersPage from "./features/pedidos/OrdersPage";
import SalesPage from "./features/ventas/SalesPage";
import ExpensesPage from "./features/gastos/ExpensesPage";
import PayrollPage from "./features/sueldos/PayrollPage";
import FinancePage from "./features/finanzas/FinancePage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
      <Route path="/recuperar-contrasena" element={<GuestOnlyRoute><ForgotPasswordPage /></GuestOnlyRoute>} />
      <Route path="/actualizar-contrasena" element={<UpdatePasswordPage />} />
      <Route path="/acceso-denegado" element={<AccessDeniedPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="materiales" element={<MaterialsPage />} />
          <Route path="productos" element={<ProductsPage />} />
          <Route path="recetas" element={<RecipesPage />} />
          <Route path="proveedores" element={<ProvidersPage />} />
          <Route path="compras" element={<PurchasesPage />} />
          <Route path="inventario" element={<InventoryPage />} />
          <Route path="produccion" element={<ProductionPage />} />
          <Route path="cotizaciones" element={<QuotesPage />} />
          <Route path="clientes" element={<ClientsPage />} />
          <Route path="pedidos" element={<OrdersPage />} />
          <Route path="ventas" element={<SalesPage />} />
          <Route path="gastos" element={<ExpensesPage />} />
          <Route path="sueldos" element={<PayrollPage />} />
          <Route path="finanzas" element={<FinancePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
