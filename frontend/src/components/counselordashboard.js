// src/components/CounselorDashboard.js
import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../contexts/authcontext';
import api from '../services/api';
import styles from '../styles/dashboard.module.css';

const CounselorDashboard = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    studentsAtRisk: [],
    interventionPlans: [],
    appointments: [],
    caseLoad: {},
    successMetrics: {},
    recentActivities: [],
    upcomingSessions: [],
    resourceRecommendations: [],
    emergencyCases: []
  });

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [newInterventionPlan, setNewInterventionPlan] = useState({
    studentId: '',
    objectives: [],
    strategies: [],
    timeline: '',
    resources: []
  });

  useEffect(() => {
    const fetchCounselorData = async () => {
      try {
        setLoading(true);
        const [
          riskStudentsRes,
          interventionRes,
          appointmentsRes,
          caseLoadRes,
          metricsRes,
          activitiesRes,
          sessionsRes,
          resourcesRes,
          emergencyRes
        ] = await Promise.all([
          api.get(`/counselors/${user.id}/students-at-risk`),
          api.get(`/counselors/${user.id}/intervention-plans`),
          api.get(`/counselors/${user.id}/appointments`),
          api.get(`/counselors/${user.id}/case-load`),
          api.get(`/counselors/${user.id}/success-metrics`),
          api.get(`/counselors/${user.id}/recent-activities`),
          api.get(`/counselors/${user.id}/upcoming-sessions`),
          api.get(`/counselors/${user.id}/resource-recommendations`),
          api.get(`/counselors/${user.id}/emergency-cases`)
        ]);

        setDashboardData({
          studentsAtRisk: riskStudentsRes.data,
          interventionPlans: interventionRes.data,
          appointments: appointmentsRes.data,
          caseLoad: caseLoadRes.data,
          successMetrics: metricsRes.data,
          recentActivities: activitiesRes.data,
          upcomingSessions: sessionsRes.data,
          resourceRecommendations: resourcesRes.data,
          emergencyCases: emergencyRes.data
        });
      } catch (error) {
        console.error('Error fetching counselor data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchCounselorData();
    }
  }, [user?.id]);

  const handleCreateInterventionPlan = async (studentId) => {
    try {
      const response = await api.post('/intervention-plans', {
        ...newInterventionPlan,
        studentId,
        counselorId: user.id
      });
      
      // Update local state
      setDashboardData(prev => ({
        ...prev,
        interventionPlans: [...prev.interventionPlans, response.data]
      }));
      
      setShowCreatePlan(false);
      setNewInterventionPlan({
        studentId: '',
        objectives: [],
        strategies: [],
        timeline: '',
        resources: []
      });
    } catch (error) {
      console.error('Error creating intervention plan:', error);
    }
  };

  const handleScheduleAppointment = async (studentId, appointmentData) => {
    try {
      await api.post('/appointments', {
        studentId,
        counselorId: user.id,
        ...appointmentData
      });
      // Refresh data
    } catch (error) {
      console.error('Error scheduling appointment:', error);
    }
  };

  const handleEmergencyResponse = async (caseId, action) => {
    try {
      await api.post(`/emergency-cases/${caseId}/respond`, {
        action,
        counselorId: user.id
      });
      // Refresh emergency cases
    } catch (error) {
      console.error('Error handling emergency:', error);
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading counselor dashboard...</div>;
  }

  return (
    <div className={styles.counselorDashboard}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1>Counselor Dashboard - {user.name}</h1>
          <p>Specialization: {user.specialization}</p>
          <p>Department: {user.department}</p>
        </div>
        <div className={styles.headerStats}>
          <div className={styles.stat}>
            <span>Active Cases</span>
            <strong>{dashboardData.caseLoad.activeCases || 0}</strong>
          </div>
          <div className={styles.stat}>
            <span>Success Rate</span>
            <strong>{dashboardData.successMetrics.successRate || 0}%</strong>
          </div>
          <div className={styles.stat}>
            <span>Emergency Cases</span>
            <strong style={{ color: '#f44336' }}>
              {dashboardData.emergencyCases.length}
            </strong>
          </div>
        </div>
      </header>

      {/* Emergency Cases Alert */}
      {dashboardData.emergencyCases.length > 0 && (
        <div className={styles.emergencySection}>
          <h2>🚨 Emergency Cases - Immediate Attention Required</h2>
          <div className={styles.emergencyList}>
            {dashboardData.emergencyCases.map(emergency => (
              <div key={emergency.id} className={styles.emergencyCard}>
                <div className={styles.emergencyHeader}>
                  <h3>{emergency.studentName}</h3>
                  <span className={`${styles.emergencyLevel} ${styles[emergency.level]}`}>
                    {emergency.level} Priority
                  </span>
                </div>
                <div className={styles.emergencyDetails}>
                  <p><strong>Issue:</strong> {emergency.issue}</p>
                  <p><strong>Reported:</strong> {new Date(emergency.reportedAt).toLocaleString()}</p>
                  <p><strong>Risk Factors:</strong> {emergency.riskFactors.join(', ')}</p>
                </div>
                <div className={styles.emergencyActions}>
                  <button 
                    className={styles.respondButton}
                    onClick={() => handleEmergencyResponse(emergency.id, 'immediate_contact')}
                  >
                    Contact Immediately
                  </button>
                  <button 
                    className={styles.escalateButton}
                    onClick={() => handleEmergencyResponse(emergency.id, 'escalate')}
                  >
                    Escalate
                  </button>
                  <button 
                    className={styles.planButton}
                    onClick={() => handleEmergencyResponse(emergency.id, 'create_plan')}
                  >
                    Create Plan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.mainContent}>
        {/* Students At Risk */}
        <div className={styles.riskStudentsSection}>
          <h2>⚠️ Students At Risk</h2>
          <div className={styles.riskFilters}>
            <select className={styles.riskFilter}>
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>
            <select className={styles.riskFilter}>
              <option value="all">All Departments</option>
              <option value="cs">Computer Science</option>
              <option value="math">Mathematics</option>
              <option value="eng">Engineering</option>
            </select>
          </div>
          
          <div className={styles.riskStudentsList}>
            {dashboardData.studentsAtRisk.map(student => (
              <div 
                key={student.id} 
                className={styles.riskStudentCard}
                onClick={() => setSelectedStudent(student)}
              >
                <div className={styles.studentHeader}>
                  <div className={styles.studentInfo}>
                    <h3>{student.name}</h3>
                    <p>ID: {student.studentId}</p>
                    <p>Department: {student.department}</p>
                  </div>
                  <div className={styles.riskIndicator}>
                    <div 
                      className={`${styles.riskScore} ${styles[student.riskLevel]}`}
                    >
                      {student.riskScore}%
                    </div>
                    <span className={styles.riskLabel}>{student.riskLevel} Risk</span>
                  </div>
                </div>
                
                <div className={styles.studentMetrics}>
                  <div className={styles.metric}>
                    <span>GPA:</span>
                    <strong>{student.currentGPA}</strong>
                  </div>
                  <div className={styles.metric}>
                    <span>Attendance:</span>
                    <strong>{student.attendanceRate}%</strong>
                  </div>
                  <div className={styles.metric}>
                    <span>Last Contact:</span>
                    <strong>{student.lastContact ? new Date(student.lastContact).toLocaleDateString() : 'Never'}</strong>
                  </div>
                </div>
                
                <div className={styles.riskFactors}>
                  <h4>Primary Risk Factors:</h4>
                  <ul>
                    {student.riskFactors?.slice(0, 3).map((factor, index) => (
                      <li key={index}>{factor}</li>
                    ))}
                  </ul>
                </div>
                
                <div className={styles.studentActions}>
                  <button 
                    className={styles.contactButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleScheduleAppointment(student.id, {
                        type: 'immediate',
                        priority: 'high'
                      });
                    }}
                  >
                    Schedule Session
                  </button>
                  <button 
                    className={styles.planButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStudent(student);
                      setShowCreatePlan(true);
                    }}
                  >
                    Create Plan
                  </button>
                  <button 
                    className={styles.referButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      // Handle referral
                    }}
                  >
                    Refer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Intervention Plans */}
        <div className={styles.interventionSection}>
          <h2>📋 Active Intervention Plans</h2>
          <div className={styles.interventionList}>
            {dashboardData.interventionPlans.map(plan => (
              <div key={plan.id} className={styles.interventionCard}>
                <div className={styles.planHeader}>
                  <h3>{plan.studentName}</h3>
                  <span className={`${styles.planStatus} ${styles[plan.status]}`}>
                    {plan.status}
                  </span>
                </div>
                
                <div className={styles.planDetails}>
                  <div className={styles.planObjectives}>
                    <h4>Objectives:</h4>
                    <ul>
                      {plan.objectives?.map((obj, index) => (
                        <li key={index}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className={styles.planProgress}>
                    <h4>Progress:</h4>
                    <div className={styles.progressBar}>
                      <div 
                        className={styles.progressFill}
                        style={{ width: `${plan.completionPercentage}%` }}
                      ></div>
                    </div>
                    <span>{plan.completionPercentage}% Complete</span>
                  </div>
                  
                  <div className={styles.planTimeline}>
                    <p><strong>Created:</strong> {new Date(plan.createdAt).toLocaleDateString()}</p>
                    <p><strong>Target Completion:</strong> {new Date(plan.targetDate).toLocaleDateString()}</p>
                    <p><strong>Next Review:</strong> {new Date(plan.nextReview).toLocaleDateString()}</p>
                  </div>
                </div>
                
                <div className={styles.planActions}>
                  <button className={styles.updateButton}>Update Progress</button>
                  <button className={styles.reviewButton}>Review Plan</button>
                  <button className={styles.notesButton}>Add Notes</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className={styles.sessionsSection}>
          <h2>📅 Upcoming Counseling Sessions</h2>
          <div className={styles.sessionsList}>
            {dashboardData.upcomingSessions.map(session => (
              <div key={session.id} className={styles.sessionCard}>
                <div className={styles.sessionTime}>
                  <div className={styles.sessionDate}>
                    {new Date(session.scheduledAt).toLocaleDateString()}
                  </div>
                  <div className={styles.sessionHour}>
                    {new Date(session.scheduledAt).toLocaleTimeString()}
                  </div>
                </div>
                
                <div className={styles.sessionDetails}>
                  <h3>{session.studentName}</h3>
                  <p><strong>Type:</strong> {session.sessionType}</p>
                  <p><strong>Location:</strong> {session.location}</p>
                  <p><strong>Duration:</strong> {session.duration} minutes</p>
                  {session.notes && (
                    <p><strong>Notes:</strong> {session.notes}</p>
                  )}
                </div>
                
                <div className={styles.sessionActions}>
                  <button className={styles.prepareButton}>Prepare Session</button>
                  <button className={styles.rescheduleButton}>Reschedule</button>
                  <button className={styles.cancelButton}>Cancel</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Success Metrics */}
        <div className={styles.metricsSection}>
          <h2>📊 Counseling Success Metrics</h2>
          <div className={styles.metricsGrid}>
            <div className={styles.metricCard}>
              <h3>Students Helped</h3>
              <div className={styles.metricValue}>
                {dashboardData.successMetrics.studentsHelped || 0}
              </div>
              <div className={styles.metricChange}>
                +{dashboardData.successMetrics.monthlyGrowth}% this month
              </div>
            </div>
            
            <div className={styles.metricCard}>
              <h3>Success Rate</h3>
              <div className={styles.metricValue}>
                {dashboardData.successMetrics.successRate || 0}%
              </div>
              <div className={styles.metricSubtext}>
                Students showing improvement
              </div>
            </div>
            
            <div className={styles.metricCard}>
              <h3>Average Sessions</h3>
              <div className={styles.metricValue}>
                {dashboardData.successMetrics.averageSessions || 0}
              </div>
              <div className={styles.metricSubtext}>
                Per successful case
              </div>
            </div>
            
            <div className={styles.metricCard}>
              <h3>Retention Rate</h3>
              <div className={styles.metricValue}>
                {dashboardData.successMetrics.retentionRate || 0}%
              </div>
              <div className={styles.metricSubtext}>
                Students staying in program
              </div>
            </div>
          </div>
        </div>

        {/* Resource Recommendations */}
        <div className={styles.resourcesSection}>
          <h2>📚 Recommended Resources</h2>
          <div className={styles.resourcesList}>
            {dashboardData.resourceRecommendations.map(resource => (
              <div key={resource.id} className={styles.resourceCard}>
                <div className={styles.resourceHeader}>
                  <h3>{resource.title}</h3>
                  <span className={`${styles.resourceType} ${styles[resource.type]}`}>
                    {resource.type}
                  </span>
                </div>
                <div className={styles.resourceContent}>
                  <p>{resource.description}</p>
                  <div className={styles.resourceTags}>
                    {resource.tags?.map(tag => (
                      <span key={tag} className={styles.resourceTag}>{tag}</span>
                    ))}
                  </div>
                </div>
                <div className={styles.resourceActions}>
                  <button className={styles.viewResourceButton}>View Resource</button>
                  <button className={styles.shareButton}>Share with Student</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className={styles.activitiesSection}>
          <h2>📝 Recent Activities</h2>
          <div className={styles.activitiesList}>
            {dashboardData.recentActivities.map(activity => (
              <div key={activity.id} className={styles.activityItem}>
                <div className={styles.activityIcon}>
                  {activity.type === 'session' ? '💬' :
                   activity.type === 'plan' ? '📋' :
                   activity.type === 'emergency' ? '🚨' : '📝'}
                </div>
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
      </div>

      {/* Create Intervention Plan Modal */}
      {showCreatePlan && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <h2>Create Intervention Plan</h2>
            {selectedStudent && (
              <p>For: {selectedStudent.name} ({selectedStudent.studentId})</p>
            )}
            
            <div className={styles.planForm}>
              <div className={styles.formGroup}>
                <label>Objectives:</label>
                <textarea
                  value={newInterventionPlan.objectives.join('\n')}
                  onChange={(e) => setNewInterventionPlan(prev => ({
                    ...prev,
                    objectives: e.target.value.split('\n').filter(obj => obj.trim())
                  }))}
                  placeholder="Enter objectives, one per line"
                  rows="4"
                />
              </div>
              
              <div className={styles.formGroup}>
                <label>Strategies:</label>
                <textarea
                  value={newInterventionPlan.strategies.join('\n')}
                  onChange={(e) => setNewInterventionPlan(prev => ({
                    ...prev,
                    strategies: e.target.value.split('\n').filter(str => str.trim())
                  }))}
                  placeholder="Enter strategies, one per line"
                  rows="4"
                />
              </div>
              
              <div className={styles.formGroup}>
                <label>Timeline:</label>
                <input
                  type="text"
                  value={newInterventionPlan.timeline}
                  onChange={(e) => setNewInterventionPlan(prev => ({
                    ...prev,
                    timeline: e.target.value
                  }))}
                  placeholder="e.g., 8 weeks, 1 semester"
                />
              </div>
            </div>
            
            <div className={styles.modalActions}>
              <button 
                className={styles.createButton}
                onClick={() => handleCreateInterventionPlan(selectedStudent.id)}
              >
                Create Plan
              </button>
              <button 
                className={styles.cancelButton}
                onClick={() => {
                  setShowCreatePlan(false);
                  setSelectedStudent(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CounselorDashboard;
