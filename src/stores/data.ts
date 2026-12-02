import { reactive } from 'vue';
import type { Appointment, Client, Service } from '../lib/types';
import { repository } from '../repositories';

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
