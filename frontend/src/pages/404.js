// pages/404.js
import React from 'react';
import { useRouter } from 'next/router';
import styles from '../src/styles/error.module.css';

const NotFoundPage = () => {
  const router = useRouter();

  const handleGoHome = () => {
    router.push('/');
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <div className={styles.errorContainer}>
      <div className={styles.errorContent}>
        <h1 className={styles.errorCode}>404</h1>
        <h2 className={styles.errorTitle}>Page Not Found</h2>
        <p className={styles.errorMessage}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className={styles.errorActions}>
          <button 
            onClick={handleGoHome}
            className={styles.primaryButton}
          >
            Go to Home
          </button>
          <button 
            onClick={handleGoBack}
            className={styles.secondaryButton}
          >
            Go Back
          </button>
        </div>

        <div className={styles.helpSection}>
          <h3>Need help?</h3>
          <ul>
            <li>Check if the URL is correct</li>
            <li>Go back to the previous page</li>
            <li>Visit our home page</li>
            <li>Contact support if the problem persists</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
