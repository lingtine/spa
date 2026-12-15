/**
 * Browser Storage Utility
 * Provides safe access to sessionStorage and localStorage with error handling
 */

export type StorageType = 'session' | 'local';

export interface BrowserStorageError {
  type: 'quota_exceeded' | 'access_denied' | 'not_supported' | 'corrupted_data' | 'unknown';
  message: string;
  originalError?: Error;
}

export class BrowserStorage {
  private storage: Storage;
  private storageType: StorageType;

  constructor(type: StorageType = 'session') {
    this.storageType = type;
    this.storage = type === 'session' ? window.sessionStorage : window.localStorage;
  }

  /**
   * Check if storage is available
   */
  isAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      this.storage.setItem(testKey, 'test');
      this.storage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get item from storage
   */
  getItem<T = any>(key: string): { data: T | null; error: BrowserStorageError | null } {
    try {
      if (!this.isAvailable()) {
        return {
          data: null,
          error: {
            type: 'not_supported',
            message: `${this.storageType}Storage is not available`,
          },
        };
      }

      const item = this.storage.getItem(key);
      if (item === null) {
        return { data: null, error: null };
      }

      const parsedData = JSON.parse(item);
      return { data: parsedData, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          type: 'corrupted_data',
          message: `Failed to parse stored data for key: ${key}`,
          originalError: error as Error,
        },
      };
    }
  }

  /**
   * Set item in storage
   */
  setItem<T = any>(key: string, value: T): { success: boolean; error: BrowserStorageError | null } {
    try {
      if (!this.isAvailable()) {
        return {
          success: false,
          error: {
            type: 'not_supported',
            message: `${this.storageType}Storage is not available`,
          },
        };
      }

      const serializedValue = JSON.stringify(value);
      this.storage.setItem(key, serializedValue);
      return { success: true, error: null };
    } catch (error) {
      if (error instanceof DOMException && error.code === 22) {
        return {
          success: false,
          error: {
            type: 'quota_exceeded',
            message: 'Storage quota exceeded',
            originalError: error,
          },
        };
      }

      return {
        success: false,
        error: {
          type: 'unknown',
          message: 'Failed to store data',
          originalError: error as Error,
        },
      };
    }
  }

  /**
   * Remove item from storage
   */
  removeItem(key: string): { success: boolean; error: BrowserStorageError | null } {
    try {
      if (!this.isAvailable()) {
        return {
          success: false,
          error: {
            type: 'not_supported',
            message: `${this.storageType}Storage is not available`,
          },
        };
      }

      this.storage.removeItem(key);
      return { success: true, error: null };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'unknown',
          message: 'Failed to remove item',
          originalError: error as Error,
        },
      };
    }
  }

  /**
   * Clear all items from storage
   */
  clear(): { success: boolean; error: BrowserStorageError | null } {
    try {
      if (!this.isAvailable()) {
        return {
          success: false,
          error: {
            type: 'not_supported',
            message: `${this.storageType}Storage is not available`,
          },
        };
      }

      this.storage.clear();
      return { success: true, error: null };
    } catch (error) {
      return {
        success: false,
        error: {
          type: 'unknown',
          message: 'Failed to clear storage',
          originalError: error as Error,
        },
      };
    }
  }

  /**
   * Get storage usage information
   */
  getUsage(): { totalSize: number; availableSpace: number } {
    try {
      if (!this.isAvailable()) {
        return { totalSize: 0, availableSpace: 0 };
      }

      let totalSize = 0;
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (key) {
          const value = this.storage.getItem(key);
          if (value) {
            totalSize += key.length + value.length;
          }
        }
      }

      // Estimate available space (5MB typical limit for sessionStorage)
      const estimatedLimit = 5 * 1024 * 1024; // 5MB
      const availableSpace = Math.max(0, estimatedLimit - totalSize);

      return { totalSize, availableSpace };
    } catch {
      return { totalSize: 0, availableSpace: 0 };
    }
  }

  /**
   * Get all keys in storage
   */
  getAllKeys(): string[] {
    try {
      if (!this.isAvailable()) {
        return [];
      }

      const keys: string[] = [];
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (key) {
          keys.push(key);
        }
      }
      return keys;
    } catch {
      return [];
    }
  }
}

// Create default instances
export const sessionStorage = new BrowserStorage('session');
export const localStorage = new BrowserStorage('local');
