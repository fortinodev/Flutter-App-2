// Output Port: Interfaz para publicar eventos
import { DomainEvent } from '../../../domain/events/book-events';

export interface EventPublisherPort {
  publish(event: DomainEvent): Promise<void>;
}
