import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Label, MoodPicker } from '@/components/ui';
import { Fonts, Spacing, useTheme, type Mood } from '@/constants/theme';
import { promptForDate } from '@/data/prompts';
import { formatLong, isValidKey, todayKey } from '@/lib/dates';
import { deleteEntry, getEntry, hasContent, saveEntry } from '@/lib/db';
import { currentPlace } from '@/lib/location';
import { deletePhoto, importPhoto, photoUri } from '@/lib/photos';
import { shuffleCount } from '@/lib/reminders';
import { useSettings } from '@/lib/settings';

type Draft = {
  body: string;
  mood: Mood | null;
  prompt: string | null;
  place: string | null;
  lat: number | null;
  lon: number | null;
  photos: string[];
};

const empty: Draft = { body: '', mood: null, prompt: null, place: null, lat: null, lon: null, photos: [] };

export default function EntryScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { settings, refreshReminders } = useSettings();
  const params = useLocalSearchParams<{ date: string; prompt?: string }>();
  const date = isValidKey(params.date) ? params.date : todayKey();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [locating, setLocating] = useState(false);
  const [editingPlace, setEditingPlace] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);

  const latest = useRef<Draft | null>(null);
  const existed = useRef(false);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- load ----
  useEffect(() => {
    (async () => {
      const e = await getEntry(db, date);
      existed.current = !!e;
      const d: Draft = e
        ? {
            body: e.body,
            mood: e.mood,
            prompt: e.prompt,
            place: e.place,
            lat: e.lat,
            lon: e.lon,
            photos: e.photos,
          }
        : { ...empty };
      // Opened via "Write about this": attach the prompt unless the page already has one.
      if (params.prompt && !d.prompt) {
        d.prompt = params.prompt;
        dirty.current = true;
      }
      latest.current = d;
      setIsNew(!e);
      setDraft(d);
    })();
  }, [db, date, params.prompt]);

  // ---- save (debounced while typing, immediately on leave) ----
  const persist = useCallback(async () => {
    const d = latest.current;
    if (!d || !dirty.current) return;
    dirty.current = false;
    const meaningful = hasContent(d) || !!d.place;
    if (meaningful) {
      await saveEntry(db, { date, ...d });
      existed.current = true;
    } else if (existed.current) {
      await deleteEntry(db, date);
      existed.current = false;
    }
    refreshReminders();
  }, [db, date, refreshReminders]);

  const change = (patch: Partial<Draft>) => {
    setDraft((prev) => {
      const next = { ...(prev ?? empty), ...patch };
      latest.current = next;
      return next;
    });
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(persist, 700);
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      persist();
    },
    [persist],
  );

  // ---- photos ----
  const addPhotos = async (source: 'library' | 'camera') => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in iOS Settings to take photos.');
        return;
      }
      result = await ImagePicker.launchCameraAsync(opts);
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        ...opts,
        allowsMultipleSelection: true,
        selectionLimit: 6,
      });
    }
    if (result.canceled) return;
    const names: string[] = [];
    for (const asset of result.assets) {
      try {
        names.push(await importPhoto(asset.uri));
      } catch {
        // skip a photo we couldn't copy
      }
    }
    change({ photos: [...(latest.current?.photos ?? []), ...names] });
  };

  const removePhoto = (name: string) => {
    Alert.alert('Remove photo?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          change({ photos: (latest.current?.photos ?? []).filter((p) => p !== name) });
          deletePhoto(name);
          setViewer(null);
        },
      },
    ]);
  };

  // ---- place ----
  const locate = async () => {
    setLocating(true);
    try {
      const place = await currentPlace();
      if (place) change({ place: place.label, lat: place.lat, lon: place.lon });
      else setEditingPlace(true); // no permission — let them type it
    } catch {
      setEditingPlace(true);
    } finally {
      setLocating(false);
    }
  };

  // ---- prompt ----
  const addTodaysPrompt = async () => {
    const s = await shuffleCount(db, date);
    change({ prompt: promptForDate(date, settings.themes, s).text });
  };

  const removeEntry = () => {
    Alert.alert('Delete this page?', 'The writing and photos for this day will be gone for good.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (timer.current) clearTimeout(timer.current);
          latest.current?.photos.forEach(deletePhoto);
          latest.current = { ...empty };
          dirty.current = false;
          await deleteEntry(db, date);
          existed.current = false;
          refreshReminders();
          router.back();
        },
      },
    ]);
  };

  if (!draft) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  }

  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardVerticalOffset={100}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 80 }]}>
        <Text style={[styles.date, { color: c.text }]}>{formatLong(date)}</Text>

        {/* place */}
        <View style={styles.metaRow}>
          {editingPlace ? (
            <TextInput
              autoFocus
              value={draft.place ?? ''}
              onChangeText={(t) => change({ place: t || null, lat: null, lon: null })}
              onBlur={() => setEditingPlace(false)}
              placeholder="Where are you?"
              placeholderTextColor={c.textFaint}
              returnKeyType="done"
              style={[styles.placeInput, { color: c.text, borderColor: c.border }]}
            />
          ) : draft.place ? (
            <Pressable
              onPress={() => setEditingPlace(true)}
              onLongPress={() => change({ place: null, lat: null, lon: null })}>
              <Text style={[styles.meta, { color: c.textSecondary }]}>📍 {draft.place}</Text>
            </Pressable>
          ) : (
            <View style={styles.metaRow}>
              <Pressable onPress={locate} hitSlop={6} disabled={locating}>
                <Text style={[styles.meta, { color: c.accent }]}>
                  {locating ? 'Finding you…' : '📍 Add place'}
                </Text>
              </Pressable>
              <Pressable onPress={() => setEditingPlace(true)} hitSlop={6}>
                <Text style={[styles.meta, { color: c.textFaint }]}>or type it</Text>
              </Pressable>
            </View>
          )}
        </View>

        <MoodPicker value={draft.mood} onChange={(mood) => change({ mood })} compact />

        {/* prompt */}
        {draft.prompt ? (
          <View style={[styles.promptBox, { borderLeftColor: c.accent }]}>
            <Text style={[styles.promptText, { color: c.textSecondary }]}>{draft.prompt}</Text>
            <Pressable
              onPress={() => change({ prompt: null })}
              hitSlop={10}
              accessibilityLabel="Remove prompt">
              <Text style={{ color: c.textFaint, fontSize: 16 }}>✕</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={addTodaysPrompt} hitSlop={6}>
            <Text style={[styles.meta, { color: c.textFaint }]}>Stuck? Add a prompt</Text>
          </Pressable>
        )}

        <TextInput
          value={draft.body}
          onChangeText={(body) => change({ body })}
          placeholder={draft.prompt ? 'Start anywhere…' : 'What’s on your mind?'}
          placeholderTextColor={c.textFaint}
          multiline
          scrollEnabled={false}
          autoFocus={isNew}
          textAlignVertical="top"
          style={[styles.body, { color: c.text }]}
        />

        {/* photos */}
        <View style={{ gap: Spacing.sm }}>
          {draft.photos.length > 0 && <Label>Photos</Label>}
          <View style={styles.photoGrid}>
            {draft.photos.map((p) => (
              <Pressable key={p} onPress={() => setViewer(p)} onLongPress={() => removePhoto(p)}>
                <Image
                  source={{ uri: photoUri(p) }}
                  style={styles.photo}
                  contentFit="cover"
                  transition={150}
                />
              </Pressable>
            ))}
          </View>
          <View style={styles.metaRow}>
            <Pressable onPress={() => addPhotos('library')} hitSlop={6}>
              <Text style={[styles.meta, { color: c.accent }]}>🖼 Add photos</Text>
            </Pressable>
            <Pressable onPress={() => addPhotos('camera')} hitSlop={6}>
              <Text style={[styles.meta, { color: c.accent }]}>📷 Take one</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.footer, { borderTopColor: c.border }]}>
          <Text style={[styles.meta, { color: c.textFaint }]}>
            {words} {words === 1 ? 'word' : 'words'} · saved automatically
          </Text>
          {(hasContent(draft) || !!draft.place) && (
            <Pressable onPress={removeEntry} hitSlop={6}>
              <Text style={[styles.meta, { color: c.danger }]}>Delete</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)}>
          {viewer && (
            <Image source={{ uri: photoUri(viewer) }} style={styles.viewerImage} contentFit="contain" />
          )}
          {viewer && (
            <Pressable
              onPress={() => removePhoto(viewer)}
              style={[styles.viewerButton, { bottom: insets.bottom + 24 }]}>
              <Text style={{ color: '#fff', fontSize: 15 }}>Remove photo</Text>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: Spacing.md, gap: Spacing.md },
  date: { fontSize: 26, fontFamily: Fonts.serif, fontWeight: '600' },
  metaRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  meta: { fontSize: 15 },
  placeInput: { flex: 1, fontSize: 15, borderBottomWidth: 1, paddingVertical: 4 },
  promptBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderLeftWidth: 3,
    paddingLeft: Spacing.md,
    paddingVertical: 2,
  },
  promptText: { flex: 1, fontSize: 18, lineHeight: 26, fontFamily: Fonts.serif, fontStyle: 'italic' },
  body: { fontSize: 19, lineHeight: 29, fontFamily: Fonts.serif, minHeight: 240, padding: 0 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photo: { width: 104, height: 104, borderRadius: 12 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
  },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center' },
  viewerImage: { width: '100%', height: '80%' },
  viewerButton: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
});
