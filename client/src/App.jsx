import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';
import Items from './pages/Items';
import NewOrder from './pages/NewOrder';
import Orders from './pages/Orders';


function Protected({ children }) {
  const { seller, loading } = useAuth();
  if (loading) return <p className="center">Loading...</p>;
  return seller ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Protected><Home /></Protected>} />
      <Route path="/items" element={<Protected><Items /></Protected>} />
      <Route path="/orders/new" element={<Protected><NewOrder /></Protected>} />
      <Route path="/orders" element={<Protected><Orders /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}