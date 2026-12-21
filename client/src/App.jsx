import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from './AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';
import Items from './pages/Items';
import NewOrder from './pages/NewOrder';
import Orders from './pages/Orders';
import Settings from './pages/Settings';
import Windows from './pages/Windows';
import Forgot from './pages/Forgot';
import Reset from './pages/Reset';
import EditOrder from './pages/EditOrder';

function Protected({ children }) {
  const { seller, loading } = useAuth();
  if (loading) return null;
    return seller ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const location = useLocation();
  return (
      <div key={location.pathname} className="page-anim">
        <Routes location={location}>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Protected><Home /></Protected>} />
          <Route path="/items" element={<Protected><Items /></Protected>} />
          <Route path="/orders/new" element={<Protected><NewOrder /></Protected>} />
          <Route path="/orders" element={<Protected><Orders /></Protected>} />
          <Route path="/settings" element={<Protected><Settings /></Protected>} />
          <Route path="/windows" element={<Protected><Windows /></Protected>} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/orders/:id/edit" element={<Protected><EditOrder /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
  );
}