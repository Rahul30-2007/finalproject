// src/components/AdminDashboard.js
import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../contexts/authcontext';
import api from '../services/api';
import styles from '../styles/dashboard.module.css';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    systemStats: {},
    userManagement: [],
    systemHealth: {},
    auditLogs: [],
    securityAlerts: [],
    performanceMetrics: {},
    backupStatus: {},
    integrationStatus: {},
    licenseInfo: {},
    maintenanceSchedule: []
  });

  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    role: '',
    department: '',
    permissions: []
  });

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        const [
          statsRes,
          usersRes,
          healthRes,
          auditRes,
          securityRes,
          performanceRes,
          backupRes,
          integrationRes,
          licenseRes,
          maintenanceRes
        ] = await Promise.all([
          api.get('/admin/system-stats'),
          api.get('/admin/users'),
          api.get('/admin/system-health'),
          api.get('/admin/audit-logs'),
          api.get('/admin/security-alerts'),
          api.get('/admin/performance-metrics'),
          api.get('/admin/backup-status'),
          api.get('/admin/integration-status'),
          api.get('/admin/license-info'),
          api.get('/admin/maintenance-schedule')
        ]);

        setDashboardData({
          systemStats: statsRes.data,
          userManagement: usersRes.data,
          systemHealth: healthRes.data,
          auditLogs: auditRes.data,
          securityAlerts: securityRes.data,
          performanceMetrics: performanceRes.data,
          backupStatus: backupRes.data,
          integrationStatus: integrationRes.data,
          licenseInfo: licenseRes.data,
          maintenanceSchedule: maintenanceRes.data
        });
      } catch (error) {
        console.error('Error fetching admin data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchAdminData();
    }
  }, [user?.id]);

  const handleCreateUser = async () => {
    try {
      const response = await api.post('/admin/users', newUser);
      setDashboardData(prev => ({
        ...prev,
        userManagement: [...prev.userManagement, response.data]
      }));
      setShowCreateUser(false);
      setNewUser({
        username: '',
        email: '',
        role: '',
        department: '',
        permissions: []
      });
    } catch (error) {
      console.error('Error creating user:', error);
    }
  };

  const handleUserAction = async (userId, action) => {
    try {
      await api.post(`/admin/users/${userId}/${action}`);
      // Refresh user data
    } catch (error) {
      console.error('Error performing user action:', error);
    }
  };

  const handleSystemMaintenance = async (action) => {
    try {
      await api.post(`/admin/system/${action}`);
      // Refresh system data
    } catch (error) {
      console.error('Error performing maintenance action:', error);
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading admin dashboard...</div>;
  }

  return (
    <div className={styles.adminDashboard}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1>System Administration Dashboard</h1>
          <p>Administrator: {user.name}</p>
          <p>Last Login: {new Date(user.lastLogin).toLocaleString()}</p>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.maintenanceButton}>
            🔧 Maintenance Mode
          </button>
          <button className={styles.backupButton}>
            💾 Manual Backup
          </button>
          <button className={styles.alertButton}>
            🚨 System Alerts ({dashboardData.securityAlerts.length})
          </button>
        </div>
      </header>

      {/* Security Alerts */}
      {dashboardData.securityAlerts.length > 0 && (
        <div className={styles.securitySection}>
          <h2>🔒 Security Alerts</h2>
          <div className={styles.alertsList}>
            {dashboardData.securityAlerts.map(alert => (
              <div key={alert.id} className={`${styles.securityAlert} ${styles[alert.severity]}`}>
                <div className={styles.alertHeader}>
                  <h3>{alert.title}</h3>
                  <span className={styles.alertSeverity}>{alert.severity}</span>
                </div>
                <div className={styles.alertContent}>
                  <p>{alert.description}</p>
                  <div className={styles.alertDetails}>
                    <p><strong>Source:</strong> {alert.source}</p>
                    <p><strong>Time:</strong> {new Date(alert.timestamp).toLocaleString()}</p>
                    <p><strong>IP Address:</strong> {alert.ipAddress}</p>
                  </div>
                </div>
                <div className={styles.alertActions}>
                  <button className={styles.investigateButton}>Investigate</button>
                  <button className={styles.resolveButton}>Mark Resolved</button>
                  <button className={styles.blockButton}>Block Source</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Overview */}
      <div className={styles.systemOverview}>
        <h2>📊 System Overview</h2>
        <div className={styles.overviewGrid}>
          <div className={styles.overviewCard}>
            <h3>Total Users</h3>
            <div className={styles.overviewValue}>
              {dashboardData.systemStats.totalUsers || 0}
            </div>
            <div className={styles.overviewBreakdown}>
              <div>Students: {dashboardData.systemStats.studentCount}</div>
              <div>Faculty: {dashboardData.systemStats.facultyCount}</div>
              <div>Staff: {dashboardData.systemStats.staffCount}</div>
            </div>
          </div>

          <div className={styles.overviewCard}>
            <h3>Active Sessions</h3>
            <div className={styles.overviewValue}>
              {dashboardData.systemStats.activeSessions || 0}
            </div>
            <div className={styles.sessionChart}>
              <div 
                className={styles.sessionBar}
                style={{ width: `${(dashboardData.systemStats.activeSessions / dashboardData.systemStats.totalUsers) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className={styles.overviewCard}>
            <h3>System Health</h3>
            <div className={`${styles.overviewValue} ${
              dashboardData.systemHealth.status === 'healthy' ? styles.healthy :
              dashboardData.systemHealth.status === 'warning' ? styles.warning : styles.critical
            }`}>
              {dashboardData.systemHealth.status || 'Unknown'}
            </div>
            <div className={styles.healthDetails}>
              <div>CPU: {dashboardData.systemHealth.cpuUsage}%</div>
              <div>Memory: {dashboardData.systemHealth.memoryUsage}%</div>
              <div>Disk: {dashboardData.systemHealth.diskUsage}%</div>
            </div>
          </div>

          <div className={styles.overviewCard}>
            <h3>Response Time</h3>
            <div className={styles.overviewValue}>
              {dashboardData.performanceMetrics.averageResponseTime || 0}ms
            </div>
            <div className={styles.performanceTrend}>
              {dashboardData.performanceMetrics.trend === 'improving' ? '📈' : '📉'}
              {dashboardData.performanceMetrics.trendPercent}%
            </div>
          </div>
        </div>
      </div>

      <div className={styles.mainContent}>
        {/* User Management */}
        <div className={styles.userManagementSection}>
          <div className={styles.sectionHeader}>
            <h2>👥 User Management</h2>
            <button 
              className={styles.addUserButton}
              onClick={() => setShowCreateUser(true)}
            >
              + Add New User
            </button>
          </div>
          
          <div className={styles.userFilters}>
            <select className={styles.userFilter}>
              <option value="all">All Users</option>
              <option value="student">Students</option>
              <option value="teacher">Teachers</option>
              <option value="hod">HODs</option>
              <option value="counselor">Counselors</option>
              <option value="admin">Administrators</option>
            </select>
            <select className={styles.userFilter}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
            <input 
              type="search" 
              placeholder="Search users..." 
              className={styles.userSearch}
            />
          </div>

          <div className={styles.userTable}>
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.userManagement.map(user => (
                  <tr key={user.id}>
                    <td>
                      <div className={styles.userInfo}>
                        <div className={styles.userAvatar}>
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <div className={styles.userName}>{user.name}</div>
                          <div className={styles.userEmail}>{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`${styles.roleTag} ${styles[user.role]}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>{user.department}</td>
                    <td>
                      {user.lastLogin ? 
                        new Date(user.lastLogin).toLocaleDateString() : 
                        'Never'
                      }
                    </td>
                    <td>
                      <span className={`${styles.statusTag} ${styles[user.status]}`}>
                        {user.status}
                      </span>
                    </td>
                    <td>
                      <div className={styles.userActions}>
                        <button 
                          className={styles.viewButton}
                          onClick={() => setSelectedUser(user)}
                        >
                          View
                        </button>
                        <button 
                          className={styles.editButton}
                          onClick={() => handleUserAction(user.id, 'edit')}
                        >
                          Edit
                        </button>
                        <button 
                          className={styles.suspendButton}
                          onClick={() => handleUserAction(user.id, 'suspend')}
                        >
                          Suspend
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* System Performance Metrics */}
        <div className={styles.performanceSection}>
          <h2>⚡ System Performance</h2>
          <div className={styles.performanceGrid}>
            <div className={styles.performanceCard}>
              <h3>Server Performance</h3>
              <div className={styles.performanceMetrics}>
                <div className={styles.performanceMetric}>
                  <span>CPU Usage</span>
                  <div className={styles.performanceBar}>
                    <div 
                      className={styles.performanceBarFill}
                      style={{ width: `${dashboardData.systemHealth.cpuUsage}%` }}
                    ></div>
                  </div>
                  <span>{dashboardData.systemHealth.cpuUsage}%</span>
                </div>
                <div className={styles.performanceMetric}>
                  <span>Memory Usage</span>
                  <div className={styles.performanceBar}>
                    <div 
                      className={styles.performanceBarFill}
                      style={{ width: `${dashboardData.systemHealth.memoryUsage}%` }}
                    ></div>
                  </div>
                  <span>{dashboardData.systemHealth.memoryUsage}%</span>
                </div>
                <div className={styles.performanceMetric}>
                  <span>Disk Usage</span>
                  <div className={styles.performanceBar}>
                    <div 
                      className={styles.performanceBarFill}
                      style={{ width: `${dashboardData.systemHealth.diskUsage}%` }}
                    ></div>
                  </div>
                  <span>{dashboardData.systemHealth.diskUsage}%</span>
                </div>
              </div>
            </div>

            <div className={styles.performanceCard}>
              <h3>Database Performance</h3>
              <div className={styles.dbMetrics}>
                <div className={styles.dbMetric}>
                  <span>Query Time</span>
                  <strong>{dashboardData.performanceMetrics.dbQueryTime}ms</strong>
                </div>
                <div className={styles.dbMetric}>
                  <span>Connections</span>
                  <strong>{dashboardData.performanceMetrics.dbConnections}</strong>
                </div>
                <div className={styles.dbMetric}>
                  <span>Cache Hit Rate</span>
                  <strong>{dashboardData.performanceMetrics.cacheHitRate}%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Backup Status */}
        <div className={styles.backupSection}>
          <h2>💾 Backup & Recovery</h2>
          <div className={styles.backupGrid}>
            <div className={styles.backupCard}>
              <h3>Last Backup</h3>
              <div className={styles.backupDetails}>
                <p><strong>Date:</strong> {new Date(dashboardData.backupStatus.lastBackup).toLocaleString()}</p>
                <p><strong>Status:</strong> 
                  <span className={`${styles.backupStatus} ${styles[dashboardData.backupStatus.status]}`}>
                    {dashboardData.backupStatus.status}
                  </span>
                </p>
                <p><strong>Size:</strong> {dashboardData.backupStatus.size}</p>
                <p><strong>Duration:</strong> {dashboardData.backupStatus.duration}</p>
              </div>
            </div>
            
            <div className={styles.backupCard}>
              <h3>Next Scheduled Backup</h3>
              <div className={styles.backupDetails}>
                <p><strong>Date:</strong> {new Date(dashboardData.backupStatus.nextBackup).toLocaleString()}</p>
                <p><strong>Type:</strong> {dashboardData.backupStatus.nextType}</p>
                <p><strong>Estimated Duration:</strong> {dashboardData.backupStatus.estimatedDuration}</p>
              </div>
              <button 
                className={styles.backupButton}
                onClick={() => handleSystemMaintenance('backup')}
              >
                Start Manual Backup
              </button>
            </div>
          </div>
        </div>

        {/* Audit Logs */}
        <div className={styles.auditSection}>
          <h2>📋 Audit Logs</h2>
          <div className={styles.auditFilters}>
            <select className={styles.auditFilter}>
              <option value="all">All Actions</option>
              <option value="login">User Logins</option>
              <option value="data_access">Data Access</option>
              <option value="admin_action">Admin Actions</option>
              <option value="security">Security Events</option>
            </select>
            <input 
              type="date" 
              className={styles.auditDateFilter}
            />
          </div>
          
          <div className={styles.auditList}>
            {dashboardData.auditLogs.map(log => (
              <div key={log.id} className={styles.auditItem}>
                <div className={styles.auditIcon}>
                  {log.action === 'login' ? '🔐' :
                   log.action === 'data_access' ? '📊' :
                   log.action === 'admin_action' ? '⚙️' : '📝'}
                </div>
                <div className={styles.auditContent}>
                  <div className={styles.auditAction}>{log.description}</div>
                  <div className={styles.auditMeta}>
                    <span>User: {log.userName}</span>
                    <span>IP: {log.ipAddress}</span>
                    <span>Time: {new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Integration Status */}
        <div className={styles.integrationSection}>
          <h2>🔗 System Integrations</h2>
          <div className={styles.integrationGrid}>
            {Object.entries(dashboardData.integrationStatus).map(([service, status]) => (
              <div key={service} className={styles.integrationCard}>
                <div className={styles.integrationHeader}>
                  <h3>{service}</h3>
                  <span className={`${styles.integrationStatus} ${styles[status.status]}`}>
                    {status.status}
                  </span>
                </div>
                <div className={styles.integrationDetails}>
                  <p><strong>Last Check:</strong> {new Date(status.lastCheck).toLocaleString()}</p>
                  <p><strong>Response Time:</strong> {status.responseTime}ms</p>
                  <p><strong>Uptime:</strong> {status.uptime}%</p>
                </div>
                <div className={styles.integrationActions}>
                  <button className={styles.testButton}>Test Connection</button>
                  <button className={styles.configButton}>Configure</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* License Information */}
        <div className={styles.licenseSection}>
          <h2>📄 License Information</h2>
          <div className={styles.licenseCard}>
            <div className={styles.licenseDetails}>
              <div className={styles.licenseInfo}>
                <h3>Current License</h3>
                <p><strong>Type:</strong> {dashboardData.licenseInfo.type}</p>
                <p><strong>Users:</strong> {dashboardData.licenseInfo.currentUsers}/{dashboardData.licenseInfo.maxUsers}</p>
                <p><strong>Expires:</strong> {new Date(dashboardData.licenseInfo.expirationDate).toLocaleDateString()}</p>
              </div>
              <div className={styles.licenseUsage}>
                <div className={styles.usageBar}>
                  <div 
                    className={styles.usageBarFill}
                    style={{ width: `${(dashboardData.licenseInfo.currentUsers / dashboardData.licenseInfo.maxUsers) * 100}%` }}
                  ></div>
                </div>
                <span>{Math.round((dashboardData.licenseInfo.currentUsers / dashboardData.licenseInfo.maxUsers) * 100)}% Used</span>
              </div>
            </div>
            <div className={styles.licenseActions}>
              <button className={styles.upgradeButton}>Upgrade License</button>
              <button className={styles.renewButton}>Renew License</button>
            </div>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreateUser && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <h2>Create New User</h2>
            <div className={styles.userForm}>
              <div className={styles.formGroup}>
                <label>Username:</label>
                <input
                  type="text"
                  value={newUser.username}
                  onChange={(e) => setNewUser(prev => ({
                    ...prev,
                    username: e.target.value
                  }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Email:</label>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser(prev => ({
                    ...prev,
                    email: e.target.value
                  }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Role:</label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser(prev => ({
                    ...prev,
                    role: e.target.value
                  }))}
                >
                  <option value="">Select Role</option>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="hod">HOD</option>
                  <option value="counselor">Counselor</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Department:</label>
                <input
                  type="text"
                  value={newUser.department}
                  onChange={(e) => setNewUser(prev => ({
                    ...prev,
                    department: e.target.value
                  }))}
                />
              </div>
            </div>
            <div className={styles.modalActions}>
              <button 
                className={styles.createButton}
                onClick={handleCreateUser}
              >
                Create User
              </button>
              <button 
                className={styles.cancelButton}
                onClick={() => setShowCreateUser(false)}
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

export default AdminDashboard;
