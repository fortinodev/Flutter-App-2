import { DomainEvent } from "../../../domain/events/loan-events";

export interface EventPublisherPort {
    publish(event: DomainEvent): Promise<void>
}