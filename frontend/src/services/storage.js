// src/services/storage.js
class StorageService {
  // Local Storage
  setItem(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      return false;
    }
  }

  getItem(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return defaultValue;
    }
  }

  removeItem(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Error removing from localStorage:', error);
      return false;
    }
  }

  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }

  // Session Storage
  setSessionItem(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Error saving to sessionStorage:', error);
      return false;
    }
  }

  getSessionItem(key, defaultValue = null) {
    try {
      const item = sessionStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Error reading from sessionStorage:', error);
      return defaultValue;
    }
  }

  // Cache with expiry
  setCacheItem(key, value, expiryMinutes = 60) {
    const expiryTime = new Date().getTime() + (expiryMinutes * 60 * 1000);
    const cacheItem = { value, expiryTime };
    return this.setItem(`cache_${key}`, cacheItem);
  }

  getCacheItem(key) {
    const cacheItem = this.getItem(`cache_${key}`);
    if (!cacheItem) return null;

    if (new Date().getTime() > cacheItem.expiryTime) {
      this.removeItem(`cache_${key}`);
      return null;
    }

    return cacheItem.value;
  }
}

export default new StorageService();
