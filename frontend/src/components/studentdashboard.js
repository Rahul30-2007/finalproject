import React from 'react';
import styles from '../styles/dashboard.module.css';

const StudentDashboard = ({ user }) => {
  return (
    <div className={styles.dashboardContainer}>
      <h1>Welcome, {user.name} (Student)</h1>
      <div className={styles.grid}>
        <div className={styles.card}>
          <h2>My Courses</h2>
          <p>View and manage your enrolled courses</p>
        </div>
        <div className={styles.card}>
          <h2>Assignments</h2>
          <p>Check pending and submitted assignments</p>
        </div>
        <div className={styles.card}>
          <h2>Grades</h2>
          <p>View your academic performance</p>
        </div>
        <div className={styles.card}>
          <h2>AI Tutor</h2>
          <p>Get personalized learning assistance</p>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;