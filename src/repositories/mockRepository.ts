import type { Appointment, Client, Service } from '../lib/types';
import type { AppRepository } from './types';
import { createDemoData, type DemoData } from '../data/demo';
import { locale } from '../i18n';

/** In-memory data with a fake network delay, so loading states are visible during development. */
export class MockRepository implements AppRepository {
  private clients: Client[];
  private services: Service[];
  private appointments: Appointment[];

  /** Replace all in-memory data with a fresh seed (used when the demo language changes). */
  reseed(seed: DemoData): void {
    this.clients = structuredClone(seed.clients);
    this.services = structuredClone(seed.services);
    this.appointments = structuredClone(seed.appointments);
  }

  constructor(seed: DemoData = createDemoData(new Date(), locale.value), private delayMs = 300) {
    this.clients = structuredClone(seed.clients);
    this.services = structuredClone(seed.services);
    this.appointments = structuredClone(seed.appointments);
  }

  private async wait<T>(value: T): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return structuredClone(value);
  }

  async listClients() {
    return this.wait(this.clients);
  }

  async saveClient(client: Client) {
    this.clients = upsert(this.clients, client);
    return this.wait(client);
  }

  async deleteClient(id: string) {
    const now = new Date().toISOString();
    this.clients = this.clients.map((c) => (c.id === id ? { ...c, deletedAt: now } : c));
    await this.wait(undefined);
  }

  async listServices() {
    return this.wait(this.services);
  }

  async saveService(service: Service) {
    this.services = upsert(this.services, service);
    return this.wait(service);
  }

  async listAppointments() {
    return this.wait(this.appointments);
  }

  async saveAppointment(appointment: Appointment) {
    this.appointments = upsert(this.appointments, appointment);
    return this.wait(appointment);
  }

  async deleteAppointment(id: string) {
    const now = new Date().toISOString();
    this.appointments = this.appointments.map((a) => (a.id === id ? { ...a, deletedAt: now } : a));
    await this.wait(undefined);
  }
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id);
  return exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}
