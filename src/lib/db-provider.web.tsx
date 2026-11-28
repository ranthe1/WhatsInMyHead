import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { startCloudBackup } from '@/lib/cloud-backup.web';
import { openWebDb, type Db } from '@/lib/db.web';
import { requestPersistence } from '@/lib/idb';
import { loadPhotos } from '@/lib/photos.web';

const DbContext = createContext<Db | null>(null);

/** Web: loads the journal from IndexedDB before rendering the app. */
export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  useEffect(() => {
    (async () => {
      requestPersistence();
      await loadPhotos();
      const opened = await openWebDb();
      startCloudBackup(opened);
      setDb(opened);
    })();
  }, []);
  if (!db) return null;
  return <DbContext.Provider value={db}>{children}</DbContext.Provider>;
}

export function useDb(): Db {
  const db = useContext(DbContext);
  if (!db) throw new Error('useDb must be used inside <DbProvider>');
  return db;
}
