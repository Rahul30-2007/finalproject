// pages/teacher.js
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { useGlobal } from '../src/context';
import { utils } from '../src/app';
import TeacherDashboard from '../src/components/TeacherDashboard';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import ErrorMessage from '../src/components/ui/ErrorMessage';
import AppLayout from '../src/components/AppLayout';

const TeacherPage = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const { setPageContext } = useGlobal();
  const router = useRouter();

  useEffect(() => {
    setPageContext('Teacher Dashboard', [
      { label: 'Teacher', href: '/teacher' }
    ]);
  }, [setPageContext]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      if (user && user.role !== 'teacher') {
        const redirectPath = utils.getRedirectPath(user.role);
        router.push(redirectPath);
        return;
      }
    }
  }, [user, isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner fullscreen message="Loading teacher dashboard..." />;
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

  if (user.role !== 'teacher') {
    return <LoadingSpinner fullscreen message="Redirecting to your dashboard..." />;
  }

  return (
    <AppLayout>
      <div className="page-container">
        <TeacherDashboard />
      </div>
    </AppLayout>
  );
};

TeacherPage.requireAuth = true;
TeacherPage.allowedRoles = ['teacher'];

export default TeacherPage;
