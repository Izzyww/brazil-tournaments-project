import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';
import clearLegacyStorage from '@/components/navigation/clearLegacyStorage';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

//Create a client with authentication required
export const base44 = createClient({
  appId,
  token,
  functionsVersion,
  serverUrl: '',
  requiresAuth: false,
  analytics: { enabled: false },
  appBaseUrl
});
// Remove automatic SDK initialization persistence; request credentials stay in memory.
clearLegacyStorage();