// pages/500.js
import React from 'react';
import { useRouter } from 'next/router';
import styles from '../src/styles/error.module.css';

const ServerErrorPage = () => {
  const router = useRouter();

  const handleGoHome = () => {
    router.push('/');
  };

  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div className={styles.errorContainer}>
      <div className={styles.errorContent}>
        <h1 className={styles.errorCode}>500</h1>
        <h2 className={styles.errorTitle}>Server Error</h2>
        <p className={styles.errorMessage}>
          Something went wrong on our servers. We're working to fix this issue.
        </p>
        
        <div className={styles.errorActions}>
          <button 
            onClick={handleRetry}
            className={styles.primaryButton}
          >
            Try Again
          </button>
          <button 
            onClick={handleGoHome}
            className={styles.secondaryButton}
          >
            Go to Home
          </button>
        </div>

        <div className={styles.helpSection}>
          <h3>What can you do?</h3>
          <ul>
            <li>Try refreshing the page</li>
            <li>Check your internet connection</li>
            <li>Try again in a few minutes</li>
            <li>Contact our support team if the issue persists</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ServerErrorPage;
