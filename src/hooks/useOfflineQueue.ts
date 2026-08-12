import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from './useStore';
import { OfflineQueueItem } from '@/types';

const DB_NAME = 'neox-falco-offline';
const DB_VERSION = 1;

let db: IDBDatabase | null = null;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) { resolve(db); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { db = request.result; resolve(db); };
    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains('queue')) {
        const store = database.createObjectStore('queue', { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('type', 'type', { unique: false });
      }
      if (!database.objectStoreNames.contains('photos')) {
        database.createObjectStore('photos', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('devices')) {
        database.createObjectStore('devices', { keyPath: 'id' });
      }
    };
  });
}

export function useOfflineQueue() {
  const [queue, setQueue] = useState<OfflineQueueItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const { addNotification, isOnline } = useAppStore();

  const loadQueue = useCallback(async () => {
    try {
      const database = await openDB();
      const tx = database.transaction('queue', 'readonly');
      const store = tx.objectStore('queue');
      const request = store.getAll();
      request.onsuccess = () => setQueue(request.result || []);
    } catch (err) {
      console.error('Failed to load offline queue:', err);
    }
  }, []);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  const addToQueue = useCallback(async (item: Omit<OfflineQueueItem, 'id' | 'retry_count' | 'created_at' | 'updated_at'>) => {
    try {
      const database = await openDB();
      const tx = database.transaction('queue', 'readwrite');
      const store = tx.objectStore('queue');
      const fullItem: OfflineQueueItem = {
        ...item,
        id: crypto.randomUUID(),
        retry_count: 0,
        created_at: Date.now(),
        updated_at: Date.now(),
      };
      await new Promise<void>((resolve, reject) => {
        const req = store.put(fullItem);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      await loadQueue();
      addNotification('Saved to offline queue', 'info');
      return fullItem.id;
    } catch (err) {
      addNotification('Failed to save offline', 'error');
      throw err;
    }
  }, [loadQueue, addNotification]);

  const storePhotoOffline = useCallback(async (id: string, blob: Blob) => {
    try {
      const database = await openDB();
      const tx = database.transaction('photos', 'readwrite');
      const store = tx.objectStore('photos');
      await new Promise<void>((resolve, reject) => {
        const req = store.put({ id, blob, created_at: Date.now() });
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error('Failed to store photo offline:', err);
    }
  }, []);

  const getPhotoOffline = useCallback(async (id: string): Promise<Blob | null> => {
    try {
      const database = await openDB();
      const tx = database.transaction('photos', 'readonly');
      const store = tx.objectStore('photos');
      return await new Promise((resolve, reject) => {
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result?.blob || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }, []);

  const removeFromQueue = useCallback(async (id: string) => {
    try {
      const database = await openDB();
      const tx = database.transaction('queue', 'readwrite');
      const store = tx.objectStore('queue');
      await new Promise<void>((resolve, reject) => {
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      const photoTx = database.transaction('photos', 'readwrite');
      const photoStore = photoTx.objectStore('photos');
      await new Promise<void>((resolve, reject) => {
        const req = photoStore.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      await loadQueue();
    } catch (err) {
      console.error('Failed to remove from queue:', err);
    }
  }, [loadQueue]);

  const syncQueue = useCallback(async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    try {
      const pending = queue.filter(q => q.status === 'PENDING' || q.status === 'FAILED');
      if (pending.length === 0) { setSyncing(false); return; }

      addNotification(`Syncing ${pending.length} offline items...`, 'info');

      for (const item of pending) {
        try {
          // This would call actual sync functions based on item.type
          // For now, mark as synced for demo
          const database = await openDB();
          const tx = database.transaction('queue', 'readwrite');
          const store = tx.objectStore('queue');
          item.status = 'SYNCED';
          item.updated_at = Date.now();
          await new Promise<void>((resolve, reject) => {
            const req = store.put(item);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          });
        } catch (err) {
          item.retry_count += 1;
          item.status = item.retry_count > 3 ? 'FAILED' : 'PENDING';
          item.error_message = String(err);
          const database = await openDB();
          const tx = database.transaction('queue', 'readwrite');
          const store = tx.objectStore('queue');
          await new Promise<void>((resolve, reject) => {
            const req = store.put(item);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          });
        }
      }

      await loadQueue();
      addNotification('Offline sync completed', 'success');
    } catch (err) {
      addNotification('Sync failed', 'error');
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, queue, loadQueue, addNotification]);

  // Auto-sync when online
  useEffect(() => {
    if (isOnline && queue.some(q => q.status === 'PENDING' || q.status === 'FAILED')) {
      syncQueue();
    }
  }, [isOnline, queue, syncQueue]);

  return {
    queue,
    syncing,
    addToQueue,
    storePhotoOffline,
    getPhotoOffline,
    removeFromQueue,
    syncQueue,
    pendingCount: queue.filter(q => q.status === 'PENDING').length,
    failedCount: queue.filter(q => q.status === 'FAILED').length,
  };
}
