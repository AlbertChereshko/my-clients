import type { Appointment, Client, Service } from '../lib/types';

/**
 * The only contract the UI knows about. Today it is served by MockRepository.
 * Later an N8nRepository implements the same methods and calls n8n webhooks,
 * which talk to SeaTable. The UI does not change.
 */
export interface AppRepository {
  listClients(): Promise<Client[]>;
  saveClient(client: Client): Promise<Client>;
  deleteClient(id: string): Promise<void>; // soft delete

  listServices(): Promise<Service[]>;
  saveService(service: Service): Promise<Service>;

  listAppointments(): Promise<Appointment[]>;
  saveAppointment(appointment: Appointment): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>; // soft delete
}
