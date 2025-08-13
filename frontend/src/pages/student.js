// pages/student.js
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { useGlobal } from '../src/context';
import StudentDashboard from '../src/components/StudentDashboard';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import ErrorMessage from '../src/components/ui/ErrorMessage';
import AppLayout from '../src/components/AppLayout';

const StudentPage = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const { setPageContext } = useGlobal();
  const router = useRouter();

  useEffect(() => {
    // Set page context for breadcrumbs and navigation
    setPageContext('Student Dashboard', [
      { label: 'Student', href: '/student' }
    ]);
  }, [setPageContext]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      if (user && user.role !== 'student') {
        // Redirect to appropriate dashboard if not a student
        const redirectPath = utils.getRedirectPath(user.role);
        router.push(redirectPath);
        return;
      }
    }
  }, [user, isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner fullscreen message="Loading student dashboard..." />;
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

  if (user.role !== 'student') {
    return <LoadingSpinner fullscreen message="Redirecting to your dashboard..." />;
  }

  return (
    <AppLayout>
      <div className="page-container">
        <StudentDashboard />
      </div>
    </AppLayout>
  );
};

// Add authentication requirement
StudentPage.requireAuth = true;
StudentPage.allowedRoles = ['student'];

export default StudentPage;
