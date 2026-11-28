import { useDb } from '@/lib/db-provider';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { DEFAULT_DAY_START_HOUR, setDayStartHour } from '@/lib/dates';
import { getSetting, setSetting } from '@/lib/db';
import { rescheduleReminders } from '@/lib/reminders';

export type Settings = {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  /** Set once the user has answered the "want a reminder?" card. */
  reminderAsked: boolean;
  /** Hour (0–12) when the app's day switches to the next date. */
  dayStartHour: number;
};

export const defaultSettings: Settings = {
  reminderEnabled: false,
  reminderHour: 21,
  reminderMinute: 0,
  reminderAsked: false,
  dayStartHour: DEFAULT_DAY_START_HOUR,
};

type Ctx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => Promise<void>;
  /** Re-plan upcoming notifications (call after a journal page is saved). */
  refreshReminders: () => Promise<void>;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const stored = await getSetting<Partial<Settings>>(db, 'settings', {});
      const merged = { ...defaultSettings, ...stored };
      setDayStartHour(merged.dayStartHour);
      setSettings(merged);
      setReady(true);
      // Top up the queue of upcoming reminders every launch.
      rescheduleReminders(db, merged).catch(() => {});
    })();
  }, [db]);

  const update = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setDayStartHour(next.dayStartHour);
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

  // Screens compute "today" from the day-switch hour, so wait for it (a few ms).
  if (!ready) return null;
  return (
    <SettingsContext.Provider value={{ settings, update, refreshReminders }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
