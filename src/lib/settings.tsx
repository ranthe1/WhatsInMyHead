import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { Themes, type ThemeId } from '@/data/prompts';
import { getSetting, setSetting } from '@/lib/db';
import { rescheduleReminders } from '@/lib/reminders';

export type Settings = {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  themes: ThemeId[];
  /** Set once the user has answered the "want a reminder?" card. */
  reminderAsked: boolean;
};

export const defaultSettings: Settings = {
  reminderEnabled: false,
  reminderHour: 21,
  reminderMinute: 0,
  themes: Themes.map((t) => t.id),
  reminderAsked: false,
};

type Ctx = {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => Promise<void>;
  /** Re-plan upcoming notifications (call after an entry is saved, a prompt is shuffled, etc.) */
  refreshReminders: () => Promise<void>;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await getSetting<Partial<Settings>>(db, 'settings', {});
      const merged = { ...defaultSettings, ...stored };
      setSettings(merged);
      setReady(true);
      // Top up the queue of upcoming reminders every launch.
      rescheduleReminders(db, merged).catch(() => {});
    })();
  }, [db]);

  const update = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await setSetting(db, 'settings', next);
      await rescheduleReminders(db, next).catch(() => {});
    },
    [db, settings],
  );

  const refreshReminders = useCallback(
    () => rescheduleReminders(db, settings).catch(() => {}),
    [db, settings],
  );

  return (
    <SettingsContext.Provider value={{ settings, ready, update, refreshReminders }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
