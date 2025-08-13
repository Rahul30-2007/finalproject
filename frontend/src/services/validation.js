// src/services/validation.js
export const validationRules = {
  email: {
    required: 'Email is required',
    pattern: {
      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: 'Please enter a valid email address'
    }
  },
  password: {
    required: 'Password is required',
    minLength: {
      value: 8,
      message: 'Password must be at least 8 characters'
    },
    pattern: {
      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      message: 'Password must contain uppercase, lowercase, number, and special character'
    }
  },
  studentId: {
    required: 'Student ID is required',
    pattern: {
      value: /^[A-Z]{2}\d{6}$/,
      message: 'Student ID must be in format: AB123456'
    }
  },
  phone: {
    pattern: {
      value: /^\+?[\d\s-()]+$/,
      message: 'Please enter a valid phone number'
    }
  }
};

export const validateField = (value, rules) => {
  if (rules.required && (!value || value.toString().trim() === '')) {
    return rules.required;
  }

  if (value && rules.minLength && value.length < rules.minLength.value) {
    return rules.minLength.message;
  }

  if (value && rules.maxLength && value.length > rules.maxLength.value) {
    return rules.maxLength.message;
  }

  if (value && rules.pattern && !rules.pattern.value.test(value)) {
    return rules.pattern.message;
  }

  return null;
};

export const validateForm = (formData, validationSchema) => {
  const errors = {};
  
  Object.keys(validationSchema).forEach(field => {
    const error = validateField(formData[field], validationSchema[field]);
    if (error) {
      errors[field] = error;
    }
  });
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
