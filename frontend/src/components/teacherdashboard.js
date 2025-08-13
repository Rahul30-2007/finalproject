// src/components/TeacherDashboard.js
import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../contexts/authcontext';
import api from '../services/api';
import styles from '../styles/dashboard.module.css';

const TeacherDashboard = () => {
  const { user } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState({
    classes: [],
    students: [],
    atRiskStudents: [],
    gradeDistribution: {},
    attendanceStats: {},
    recentActivities: [],
    upcomingDeadlines: []
  });
  const [selectedClass, setSelectedClass] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        const [
          classesRes,
          studentsRes,
          riskStudentsRes,
          gradesRes,
          attendanceRes,
          activitiesRes,
          deadlinesRes
        ] = await Promise.all([
          api.get(`/teachers/${user.id}/classes`),
          api.get(`/teachers/${user.id}/students`),
          api.get(`/teachers/${user.id}/at-risk-students`),
          api.get(`/teachers/${user.id}/grade-distribution`),
          api.get(`/teachers/${user.id}/attendance-stats`),
          api.get(`/teachers/${user.id}/recent-activities`),
          api.get(`/teachers/${user.id}/upcoming-deadlines`)
        ]);

        setDashboardData({
          classes: classesRes.data,
          students: studentsRes.data,
          atRiskStudents: riskStudentsRes.data,
          gradeDistribution: gradesRes.data,
          attendanceStats: attendanceRes.data,
          recentActivities: activitiesRes.data,
          upcomingDeadlines: deadlinesRes.data
        });

        if (classesRes.data.length > 0) {
          setSelectedClass(classesRes.data[0]);
        }
      } catch (error) {
        console.error('Error fetching teacher data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchTeacherData();
    }
  }, [user?.id]);

  const handleGradeUpdate = async (studentId, assignment, grade) => {
    try {
      await api.post(`/grades`, {
        studentId,
        assignment,
        grade,
        teacherId: user.id
      });
      // Refresh data
    } catch (error) {
      console.error('Error updating grade:', error);
    }
  };

  const handleAttendanceUpdate = async (studentId, classId, status) => {
    try {
      await api.post(`/attendance`, {
        studentId,
        classId,
        status,
        date: new Date().toISOString()
      });
      // Refresh data
    } catch (error) {
      console.error('Error updating attendance:', error);
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading teacher dashboard...</div>;
  }

  return (
    <div className={styles.teacherDashboard}>
      <header className={styles.header}>
        <h1>Teacher Dashboard - {user.name}</h1>
        <div className={styles.headerStats}>
          <div className={styles.stat}>
            <span>Total Classes</span>
            <strong>{dashboardData.classes.length}</strong>
          </div>
          <div className={styles.stat}>
            <span>Total Students</span>
            <strong>{dashboardData.students.length}</strong>
          </div>
          <div className={styles.stat}>
            <span>At Risk Students</span>
            <strong style={{ color: '#f44336' }}>
              {dashboardData.atRiskStudents.length}
            </strong>
          </div>
        </div>
      </header>

      <div className={styles.mainContent}>
        {/* Class Selector */}
        <div className={styles.classSelector}>
          <h2>Select Class</h2>
          <div className={styles.classButtons}>
            {dashboardData.classes.map(cls => (
              <button
                key={cls.id}
                className={`${styles.classButton} ${
                  selectedClass?.id === cls.id ? styles.active : ''
                }`}
                onClick={() => setSelectedClass(cls)}
              >
                {cls.name} ({cls.studentCount} students)
              </button>
            ))}
          </div>
        </div>

        {selectedClass && (
          <>
            {/* Class Overview */}
            <div className={styles.classOverview}>
              <h2>{selectedClass.name} Overview</h2>
              <div className={styles.classStats}>
                <div className={styles.statCard}>
                  <h3>Average Grade</h3>
                  <div className={styles.statValue}>
                    {selectedClass.averageGrade || 'N/A'}
                  </div>
                </div>
                <div className={styles.statCard}>
                  <h3>Attendance Rate</h3>
                  <div className={styles.statValue}>
                    {selectedClass.attendanceRate || 0}%
                  </div>
                </div>
                <div className={styles.statCard}>
                  <h3>Assignment Completion</h3>
                  <div className={styles.statValue}>
                    {selectedClass.completionRate || 0}%
                  </div>
                </div>
              </div>
            </div>

            {/* Student List */}
            <div className={styles.studentList}>
              <h2>Students in {selectedClass.name}</h2>
              <div className={styles.tableContainer}>
                <table className={styles.studentsTable}>
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Student ID</th>
                      <th>Current Grade</th>
                      <th>Attendance</th>
                      <th>Risk Level</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedClass.students?.map(student => (
                      <tr key={student.id}>
                        <td>{student.name}</td>
                        <td>{student.studentId}</td>
                        <td>
                          <input
                            type="text"
                            value={student.currentGrade || ''}
                            onChange={(e) => handleGradeUpdate(
                              student.id, 
                              'current', 
                              e.target.value
                            )}
                            className={styles.gradeInput}
                          />
                        </td>
                        <td>
                          <span className={`${styles.attendanceBadge} ${
                            student.attendanceRate >= 80 ? styles.good :
                            student.attendanceRate >= 60 ? styles.warning :
                            styles.poor
                          }`}>
                            {student.attendanceRate}%
                          </span>
                        </td>
                        <td>
                          <span className={`${styles.riskBadge} ${
                            student.riskLevel === 'high' ? styles.high :
                            student.riskLevel === 'medium' ? styles.medium :
                            styles.low
                          }`}>
                            {student.riskLevel}
                          </span>
                        </td>
                        <td>
                          <div className={styles.actionButtons}>
                            <button 
                              className={styles.viewButton}
                              onClick={() => {/* View student details */}}
                            >
                              View
                            </button>
                            <button 
                              className={styles.contactButton}
                              onClick={() => {/* Contact student */}}
                            >
                              Contact
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* At Risk Students Alert */}
        {dashboardData.atRiskStudents.length > 0 && (
          <div className={styles.alertSection}>
            <h2>⚠️ Students At Risk</h2>
            <div className={styles.riskStudentsList}>
              {dashboardData.atRiskStudents.map(student => (
                <div key={student.id} className={styles.riskStudentCard}>
                  <div className={styles.studentInfo}>
                    <h3>{student.name}</h3>
                    <p>Class: {student.className}</p>
                    <p>Risk Score: {student.riskScore}%</p>
                  </div>
                  <div className={styles.riskFactors}>
                    <h4>Risk Factors:</h4>
                    <ul>
                      {student.riskFactors?.map((factor, index) => (
                        <li key={index}>{factor}</li>
                      ))}
                    </ul>
                  </div>
                  <div className={styles.actions}>
                    <button className={styles.interventionButton}>
                      Plan Intervention
                    </button>
                    <button className={styles.counselorButton}>
                      Refer to Counselor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grade Distribution Chart */}
        <div className={styles.gradeDistribution}>
          <h2>Grade Distribution</h2>
          <div className={styles.gradeChart}>
            {Object.entries(dashboardData.gradeDistribution).map(([grade, count]) => (
              <div key={grade} className={styles.gradeBar}>
                <div className={styles.gradeLabel}>{grade}</div>
                <div 
                  className={styles.bar}
                  style={{ height: `${(count / dashboardData.students.length) * 100}%` }}
                >
                  {count}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className={styles.recentActivities}>
          <h2>Recent Activities</h2>
          <div className={styles.activitiesList}>
            {dashboardData.recentActivities.map(activity => (
              <div key={activity.id} className={styles.activityItem}>
                <div className={styles.activityIcon}>📝</div>
                <div className={styles.activityContent}>
                  <p>{activity.description}</p>
                  <span className={styles.activityTime}>
                    {new Date(activity.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className={styles.upcomingDeadlines}>
          <h2>Upcoming Deadlines</h2>
          <div className={styles.deadlinesList}>
            {dashboardData.upcomingDeadlines.map(deadline => (
              <div key={deadline.id} className={styles.deadlineItem}>
                <h3>{deadline.title}</h3>
                <p>{deadline.description}</p>
                <span className={`${styles.deadline} ${
                  new Date(deadline.dueDate) < new Date(Date.now() + 7*24*60*60*1000) 
                    ? styles.urgent : ''
                }`}>
                  Due: {new Date(deadline.dueDate).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
