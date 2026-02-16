// Use Case: Iniciar Saga de Préstamo de Libro (Choreography Pattern)
// Este Use Case implementa el PRIMER PASO de la saga distribuida

import { randomUUID } from 'crypto';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { SagaStateRepositoryPort } from '../ports/output/saga-state-repository.port';
import { 
  BorrowBookSagaState, 
  BookReservationRequested 
} from '../../domain/sagas/borrow-book-saga.types';
import {
  InitiateBorrowBookSagaPort,
  InitiateBorrowBookSagaCommand,
  InitiateBorrowBookSagaResult
} from '../ports/input/initiate-borrow-book-saga.port';

/**
 * SAGA STEP 1: Iniciar proceso de préstamo
 * 
 * Flow (Choreography):
 * 1. Create saga state (INITIATED)
 * 2. Publish BookReservationRequested event
 * 3. Catalog context will react → Reserve book → Publish BookReserved/BookReservationFailed
 * 4. Este context reacciona en ProcessBookReservedUseCase o ProcessBookReservationFailedUseCase
 */
export class InitiateBorrowBookSagaUseCase implements InitiateBorrowBookSagaPort {
  constructor(
    private readonly sagaRepository: SagaStateRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(command: InitiateBorrowBookSagaCommand): Promise<InitiateBorrowBookSagaResult> {
    // 1. Crear estado inicial de la saga
    const sagaId = randomUUID();
    const sagaState: BorrowBookSagaState = {
      sagaId,
      userId: command.userId,
      isbn: command.isbn,
      dueDate: command.dueDate,
      status: 'INITIATED',
      currentStep: 1,
      compensationAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await this.sagaRepository.save(sagaState);
    console.log(`📝 Saga ${sagaId} initiated for user ${command.userId}, isbn ${command.isbn}`);

    // 2. Publicar evento: Solicitar reserva de libro
    const event: BookReservationRequested = {
      eventType: 'BookReservationRequested',
      timestamp: new Date().toISOString(),
      data: {
        sagaId,
        isbn: command.isbn,
        userId: command.userId,
        reservedFor: 'LOAN',
      },
    };

    await this.eventPublisher.publish(event);
    console.log(`📤 BookReservationRequested published for saga ${sagaId}`);

    return {
      sagaId,
      status: 'INITIATED',
      message: 'Book reservation requested. Waiting for Catalog confirmation.',
      estimatedCompletionTime: new Date(Date.now() + 5000).toISOString(), // ~5 segundos
    };
  }
}
