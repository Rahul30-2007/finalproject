// pages/login.js
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../src/contexts/AuthContext';
import { useGlobal } from '../src/context';
import { utils } from '../src/app';
import LoadingSpinner from '../src/components/ui/LoadingSpinner';
import styles from '../src/styles/auth.module.css';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, isAuthenticated, user, error, clearError } = useAuth();
  const { showError, showSuccess } = useGlobal();
  const router = useRouter();

  useEffect(() => {
    // Redirect if already authenticated
    if (isAuthenticated && user) {
      const redirectPath = utils.getRedirectPath(user.role);
      router.push(redirectPath);
    }
  }, [isAuthenticated, user, router]);

  useEffect(() => {
    // Clear auth errors when component unmounts
    return () => {
      clearError();
    };
  }, [clearError]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!utils.isValidEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Clear field error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    clearError();

    try {
      const result = await login({
        email: formData.email,
        password: formData.password
      }, formData.rememberMe);

      if (result.success) {
        showSuccess('Login successful! Redirecting to dashboard...');
      } else {
        showError(result.error);
      }
    } catch (err) {
      showError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    router.push('/forgot-password');
  };

  const handleRegister = () => {
    router.push('/register');
  };

  // Show loading if already authenticated and redirecting
  if (isAuthenticated) {
    return <LoadingSpinner fullscreen message="Redirecting to dashboard..." />;
  }

  return (
    <div className={styles.authContainer}>
      <div className={styles.authCard}>
        <div className={styles.authHeader}>
          <h1>Welcome Back</h1>
          <p>Sign in to your Student Dropout Prediction System account</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.authForm}>
          <div className={styles.formGroup}>
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? styles.inputError : ''}
              placeholder="Enter your email"
              disabled={isSubmitting}
            />
            {errors.email && (
              <span className={styles.errorText}>{errors.email}</span>
            )}
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? styles.inputError : ''}
              placeholder="Enter your password"
              disabled={isSubmitting}
            />
            {errors.password && (
              <span className={styles.errorText}>{errors.password}</span>
            )}
          </div>

          <div className={styles.formOptions}>
            <label className={styles.checkboxLabel}>
              <input
                name="rememberMe"
                type="checkbox"
                checked={formData.rememberMe}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              Remember me
            </label>
            
            <button
              type="button"
              onClick={handleForgotPassword}
              className={styles.linkButton}
              disabled={isSubmitting}
            >
              Forgot password?
            </button>
          </div>

          {error && (
            <div className={styles.errorMessage}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <LoadingSpinner size="small" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className={styles.authFooter}>
          <p>
            Don't have an account?{' '}
            <button
              onClick={handleRegister}
              className={styles.linkButton}
              disabled={isSubmitting}
            >
              Sign up here
            </button>
          </p>
        </div>

        <div className={styles.roleInfo}>
          <h3>Role-specific Access:</h3>
          <ul>
            <li><strong>Students:</strong> View personal academic data and risk predictions</li>
            <li><strong>Teachers:</strong> Monitor class performance and at-risk students</li>
            <li><strong>Counselors:</strong> Create intervention plans and manage sessions</li>
            <li><strong>HODs:</strong> Department-wide analytics and resource management</li>
            <li><strong>Admins:</strong> System administration and user management</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
