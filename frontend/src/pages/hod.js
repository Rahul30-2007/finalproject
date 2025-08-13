// pages/hod.js
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { useGlobal } from '../src/context';
import { utils } from '../src/app';
import HodDashboard from '../src/components/HodDashboard';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import ErrorMessage from '../src/components/ui/ErrorMessage';
import AppLayout from '../src/components/AppLayout';

const HodPage = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const { setPageContext } = useGlobal();
  const router = useRouter();

  useEffect(() => {
    setPageContext('HOD Dashboard', [
      { label: 'Head of Department', href: '/hod' }
    ]);
  }, [setPageContext]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      if (user && user.role !== 'hod') {
        const redirectPath = utils.getRedirectPath(user.role);
        router.push(redirectPath);
        return;
      }
    }
  }, [user, isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner fullscreen message="Loading HOD dashboard..." />;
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

  if (user.role !== 'hod') {
    return <LoadingSpinner fullscreen message="Redirecting to your dashboard..." />;
  }

  return (
    <AppLayout>
      <div className="page-container">
        <HodDashboard />
      </div>
    </AppLayout>
  );
};

HodPage.requireAuth = true;
HodPage.allowedRoles = ['hod'];

export default HodPage;
