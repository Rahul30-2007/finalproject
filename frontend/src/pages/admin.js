// pages/admin.js
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { useGlobal } from '../src/context';
import { utils } from '../src/app';
import AdminDashboard from '../src/components/AdminDashboard';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import ErrorMessage from '../src/components/ui/ErrorMessage';
import AppLayout from '../src/components/AppLayout';

const AdminPage = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const { setPageContext } = useGlobal();
  const router = useRouter();

  useEffect(() => {
    setPageContext('Admin Dashboard', [
      { label: 'Administration', href: '/admin' }
    ]);
  }, [setPageContext]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      if (user && user.role !== 'admin') {
        const redirectPath = utils.getRedirectPath(user.role);
        router.push(redirectPath);
        return;
      }
    }
  }, [user, isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner fullscreen message="Loading admin dashboard..." />;
  }

  if (!isAuthenticated) {
    return <LoadingSpinner fullscreen message="Redirecting to login..." />;
  }

  if (!user) {
    return (
      <AppLayout>
        <ErrorMessage message="Unable to load user data. Please try refreshing the page." />
      </AppLayout>
    );
  }

  if (user.role !== 'admin') {
    return <LoadingSpinner fullscreen message="Redirecting to your dashboard..." />;
  }

  return (
    <AppLayout>
      <div className="page-container">
        <AdminDashboard />
      </div>
    </AppLayout>
  );
};

AdminPage.requireAuth = true;
AdminPage.allowedRoles = ['admin'];

export default AdminPage;
