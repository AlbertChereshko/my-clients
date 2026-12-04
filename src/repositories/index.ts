import type { AppRepository } from './types';
import { MockRepository } from './mockRepository';
import { createDemoData, createEmptyData } from '../data/demo';
import { locale } from '../i18n';
import { loadDataMode } from '../lib/dataMode';
import { loadPersisted, savePersisted } from '../lib/persist';

// Switch to the n8n implementation here once the backend exists.
// Demo data is generated fresh on each load. The empty mode keeps what the master enters.
const seed =
  loadDataMode() === 'empty' ? (loadPersisted() ?? createEmptyData()) : createDemoData(new Date(), locale.value);

export const mockRepository = new MockRepository(seed, 300, (data) => {
  if (loadDataMode() === 'empty') savePersisted(data);
});
export const repository: AppRepository = mockRepository;
