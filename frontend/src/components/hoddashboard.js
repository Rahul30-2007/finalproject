import React from 'react';
import styles from '../styles/dashboard.module.css';

const HodDashboard = ({ user }) => {
  return (
    <div className={styles.dashboardContainer}>
      <h1>Welcome, {user.name} (HOD)</h1>
      <div className={styles.grid}>
        <div className={styles.card}>
          <h2>Department Overview</h2>
          <p>View department statistics</p>
        </div>
        <div className={styles.card}>
          <h2>Faculty Management</h2>
          <p>Manage teaching staff</p>
        </div>
        <div className={styles.card}>
          <h2>Curriculum Review</h2>
          <p>Monitor and update course content</p>
        </div>
        <div className={styles.card}>
          <h2>Performance Reports</h2>
          <p>Generate academic reports</p>
        </div>
      </div>
    </div>
  );
};

export default HodDashboard;