import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout, ProtectedRoute, PublicLayout } from './components/layout/Layouts';
import { useAuth, homeFor } from './context/AuthContext';
import Landing from './pages/Landing';
import ExploreServices from './pages/ExploreServices';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/auth/AuthPages';
import CustomerHome from './pages/customer/CustomerHome';
import BookService from './pages/customer/BookService';
import BookingsList from './pages/BookingsList';
import BookingTrack from './pages/BookingTrack';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import ProviderHome from './pages/provider/ProviderHome';
import Earnings from './pages/provider/Earnings';
import AdminOverview from './pages/admin/AdminOverview';
import { AdminProviders, AdminUsers, AdminBookings, AdminServices } from './pages/admin/AdminPages';

function NotFound() {
  const { user } = useAuth();
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="gradient-text text-7xl font-extrabold">404</p>
        <h1 className="mt-2 text-2xl font-bold">This page took a day off</h1>
        <p className="mt-2 text-navy-400">The page you're looking for doesn't exist.</p>
        <Link to={user ? homeFor(user.role) : '/'} className="btn-primary mt-6">Take me home</Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/services" element={<ExploreServices />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      <Route element={<ProtectedRoute roles={['customer']} />}>
        <Route path="/app" element={<DashboardLayout />}>
          <Route index element={<CustomerHome />} />
          <Route path="book" element={<BookService />} />
          <Route path="bookings" element={<BookingsList />} />
          <Route path="bookings/:id" element={<BookingTrack />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['provider']} />}>
        <Route path="/provider" element={<DashboardLayout />}>
          <Route index element={<ProviderHome />} />
          <Route path="bookings" element={<BookingsList />} />
          <Route path="bookings/:id" element={<BookingTrack />} />
          <Route path="earnings" element={<Earnings />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="providers" element={<AdminProviders />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="bookings/:id" element={<BookingTrack />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>
      </Route>

      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
