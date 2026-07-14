import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Medicines from './pages/Medicines.jsx';
import Inventory from './pages/Inventory.jsx';
import Suppliers from './pages/Suppliers.jsx';
import Categories from './pages/Categories.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Shop from './pages/Shop.jsx';
import Cart from './pages/Cart.jsx';
import Reports from './pages/Reports.jsx';
import Forbidden from './pages/Forbidden.jsx';
import NotFound from './pages/NotFound.jsx';

import { useAuth } from './hooks/useAuth.js';
import { ROLES, STAFF_ROLES } from './utils/constants.js';

/** Staff land on the dashboard, customers on the shop. */
function Home() {
  const { isAuthenticated, isStaff, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isStaff ? '/dashboard' : '/shop'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
            <Routes>
              {/* Public */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              {/* Signed in */}
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                {/* Staff only */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/medicines"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Medicines />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Inventory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/suppliers"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Suppliers />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/categories"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Categories />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute allowedRoles={STAFF_ROLES}>
                      <Reports />
                    </ProtectedRoute>
                  }
                />

                {/* Customer only */}
                <Route
                  path="/shop"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                      <Shop />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                      <Cart />
                    </ProtectedRoute>
                  }
                />

                {/* Everyone signed in — the API scopes customers to their own orders */}
                <Route path="/orders" element={<Orders />} />
                <Route path="/orders/:id" element={<OrderDetail />} />
              </Route>

              <Route path="/" element={<Home />} />
              <Route path="/forbidden" element={<Forbidden />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
