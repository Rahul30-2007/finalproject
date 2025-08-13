// src/context.js
import React, { createContext, useState, useContext, useEffect } from 'react';

const GlobalContext = createContext();

export const GlobalProvider = ({ children }) => {
  // Global app state
  const [globalState, setGlobalState] = useState({
    loading: false,
    theme: 'light',
    sidebarOpen: true,
    currentPage: '',
    breadcrumbs: [],
    appVersion: '1.0.0',
    lastUpdated: null
  });

  // Settings state
  const [settings, setSettings] = useState({
    notifications: true,
    autoSave: true,
    darkMode: false,
    language: 'en',
    timezone: 'UTC'
  });

  // Error handling
  const [globalError, setGlobalError] = useState(null);

  // Update global state
  const updateGlobalState = (newState) => {
    setGlobalState(prev => ({ 
      ...prev, 
      ...newState,
      lastUpdated: new Date().toISOString()
    }));
  };

  // Update settings
  const updateSettings = (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
    localStorage.setItem('appSettings', JSON.stringify({ ...settings, ...newSettings }));
  };

  // Set page context
  const setPageContext = (page, breadcrumbs = []) => {
    updateGlobalState({
      currentPage: page,
      breadcrumbs: [{ label: 'Home', href: '/' }, ...breadcrumbs]
    });
  };

  // Global loading
  const setGlobalLoading = (loading) => {
    updateGlobalState({ loading });
  };

  // Error handling
  const setError = (error) => {
    setGlobalError(error);
    setTimeout(() => setGlobalError(null), 5000); // Auto clear after 5 seconds
  };

  const clearError = () => {
    setGlobalError(null);
  };

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    }
  }, []);

  // Theme effect
  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.darkMode]);

  const value = {
    // State
    globalState,
    settings,
    globalError,

    // Actions
    updateGlobalState,
    updateSettings,
    setPageContext,
    setGlobalLoading,
    setError,
    clearError,

    // Computed values
    isLoading: globalState.loading,
    isDarkMode: settings.darkMode,
    currentTheme: settings.darkMode ? 'dark' : 'light'
  };

  return (
    <GlobalContext.Provider value={value}>
      {children}
    </GlobalContext.Provider>
  );
};

export const useGlobal = () => {
  const context = useContext(GlobalContext);
  if (!context) {
    throw new Error('useGlobal must be used within a GlobalProvider');
  }
  return context;
};

export default GlobalContext;
