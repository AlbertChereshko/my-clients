import { createDemoData, createEmptyData } from '../data/demo';
import { locale } from '../i18n';
import { mockRepository } from '../repositories';
import { reactive } from 'vue';
import type { Appointment, Client, Service } from '../lib/types';
import { repository } from '../repositories';
import { applyQuickAction, type QuickAction } from '../lib/quickActions';
import { type DataMode, saveDataMode } from '../lib/dataMode';
import { clearPersisted } from '../lib/persist';
import { showToast } from './toast';
import { t } from '../i18n';

export const data = reactive({
  loading: false,
  loaded: false,
  error: null as string | null,
  clients: [] as Client[],
  services: [] as Service[],
  appointments: [] as Appointment[],
});

export async function loadAll(force = false): Promise<void> {
  if (data.loaded && !force) return;
  data.loading = true;
  data.error = null;
  try {
    const [clients, services, appointments] = await Promise.all([
      repository.listClients(),
      repository.listServices(),
      repository.listAppointments(),
    ]);
    data.clients = clients;
    data.services = services;
    data.appointments = appointments;
    data.loaded = true;
  } catch {
    data.error = 'errors.loadFailed';
  } finally {
    data.loading = false;
  }
}

function upsertLocal<T extends { id: string }>(list: T[], item: T): void {
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item;
  else list.push(item);
}

export async function saveClient(client: Client): Promise<Client> {
  const saved = await repository.saveClient(client);
  upsertLocal(data.clients, saved);
  return saved;
}

export async function deleteClient(id: string): Promise<void> {
  await repository.deleteClient(id);
  const c = data.clients.find((x) => x.id === id);
  if (c) c.deletedAt = new Date().toISOString();
}

export async function saveService(service: Service): Promise<Service> {
  const saved = await repository.saveService(service);
  upsertLocal(data.services, saved);
  return saved;
}

export async function saveAppointment(appointment: Appointment): Promise<Appointment> {
  const saved = await repository.saveAppointment(appointment);
  upsertLocal(data.appointments, saved);
  return saved;
}

export async function deleteAppointment(id: string): Promise<void> {
  await repository.deleteAppointment(id);
  const a = data.appointments.find((x) => x.id === id);
  if (a) a.deletedAt = new Date().toISOString();
}

const QUICK_DONE = {
  complete: 'quick.done.complete',
  paid: 'quick.done.paid',
  no_show: 'quick.done.no_show',
} as const;

/** One-tap status change used by every list. Saves and reports the result. */
export async function quickAction(a: Appointment, action: QuickAction): Promise<void> {
  try {
    await saveAppointment(applyQuickAction(a, action));
    showToast(t(QUICK_DONE[action]));
  } catch {
    showToast(t('errors.saveFailed'), 'error');
  }
}

/** Replace all data with the demo set or an empty base. Demo data uses the current language. */
export async function resetData(mode: DataMode): Promise<void> {
  mockRepository.reseed(mode === 'empty' ? createEmptyData() : createDemoData(new Date(), locale.value));
  await loadAll(true);
}

/** Switch between demo data and an empty base. Replaces what is stored in the browser. */
export async function switchDataMode(mode: DataMode): Promise<void> {
  saveDataMode(mode);
  if (mode === 'demo') clearPersisted();
  await resetData(mode);
}
