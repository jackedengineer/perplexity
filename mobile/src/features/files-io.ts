import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';
import { API_URL } from '@/api/config';
import { conversations } from '@/api/endpoints';
import { authHeaders } from '@/api/http';
import type { Source } from '@/api/types';

const DOCUMENT_LINK = /\/documents\/([0-9a-f-]{36})(?:\?page=(\d+))?/iu;
// Opens one of the person's own PDFs. The file needs the session, so the app downloads it with
// the session attached and hands it to the system viewer.
export async function openDocument(id: string) {
  if (Platform.OS === 'web') { await Linking.openURL(`${API_URL}/api/documents/${id}/file`); return; }
  const file = await File.downloadFileAsync(`${API_URL}/api/documents/${id}/file`, new File(Paths.cache, `document-${id}.pdf`), { headers: await authHeaders(), idempotent: true });
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
// Web sources open in the browser; file sources open the PDF itself.
export async function openSource(source: Source) {
  const match = source.contentKind === 'DOCUMENT_PAGE' ? DOCUMENT_LINK.exec(source.url) : null;
  if (match) await openDocument(match[1]);
  else await Linking.openURL(source.url);
}
export async function exportConversation(id: string) {
  const text = JSON.stringify(await conversations.exported(id), null, 2);
  if (Platform.OS === 'web') return;
  const file = new File(Paths.cache, `conversation-${id}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}
