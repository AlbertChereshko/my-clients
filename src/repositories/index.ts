import type { AppRepository } from './types';
import { MockRepository } from './mockRepository';

// Switch to the n8n implementation here once the backend exists.
export const repository: AppRepository = new MockRepository();
