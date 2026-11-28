import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Native: write to the cache folder and open the iOS share sheet. */
export async function saveFile(name: string, content: string, mimeType: string, uti?: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType, UTI: uti, dialogTitle: name });
  }
}
