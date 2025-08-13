// pages/index.js
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { utils } from '../src/app';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import styles from '../src/styles/pages.module.css';

const HomePage = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isAuthenticated && user) {
      // Redirect to appropriate dashboard based on user role
      const redirectPath = utils.getRedirectPath(user.role);
      router.push(redirectPath);
    }
  }, [user, isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner fullscreen message="Loading..." />;
  }

  if (isAuthenticated) {
    return <LoadingSpinner fullscreen message="Redirecting to dashboard..." />;
  }

  return (
    <div className={styles.homePage}>
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <h1>Student Dropout Prediction System</h1>
          <p>AI-powered early warning system to identify at-risk students and prevent dropouts</p>
          
          <div className={styles.features}>
            <div className={styles.feature}>
              <h3>🎯 Risk Prediction</h3>
              <p>Advanced machine learning algorithms predict student dropout risk</p>
            </div>
            <div className={styles.feature}>
              <h3>📊 Real-time Analytics</h3>
              <p>Comprehensive dashboards for all stakeholders</p>
            </div>
            <div className={styles.feature}>
              <h3>🤝 Intervention Support</h3>
              <p>Tools for counselors to create and manage intervention plans</p>
            </div>
          </div>

          <div className={styles.actions}>
            <button 
              className={styles.loginButton}
              onClick={() => router.push('/login')}
            >
              Login to Dashboard
            </button>
            <button 
              className={styles.learnMoreButton}
              onClick={() => router.push('/about')}
            >
              Learn More
            </button>
          </div>
        </div>
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <h3>95%</h3>
          <p>Prediction Accuracy</p>
        </div>
        <div className={styles.stat}>
          <h3>10,000+</h3>
          <p>Students Monitored</p>
        </div>
        <div className={styles.stat}>
          <h3>85%</h3>
          <p>Intervention Success Rate</p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
