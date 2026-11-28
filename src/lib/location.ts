import * as Location from 'expo-location';

export type Place = { label: string; lat: number; lon: number };

/** Asks for permission (once), then returns a human label like "Lisbon, Portugal". */
export async function currentPlace(): Promise<Place | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;

  const pos =
    (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  const { latitude: lat, longitude: lon } = pos.coords;

  let label = `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
  try {
    const [addr] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
    if (addr) {
      const local = addr.city ?? addr.subregion ?? addr.region ?? addr.name;
      label = [local, addr.country].filter(Boolean).join(', ') || label;
    }
  } catch {
    // offline — keep coordinates
  }
  return { label, lat, lon };
}
