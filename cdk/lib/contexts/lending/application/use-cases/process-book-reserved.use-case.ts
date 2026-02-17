// Use Case: Procesar BookReserved event (SAGA STEP 2 - Success Path)
// Choreography Pattern: Lending reacciona cuando Catalog confirma la reserva

import { randomUUID } from 'crypto';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { SagaStateRepositoryPort } from '../ports/output/saga-state-repository.port';
import { LendingRepositoryPort } from '../ports/output/lending-repository.port';
import { Loan} from '../../domain/loan.aggregate';
import { BookReserved, LoanCreated } from '../../domain/sagas/borrow-book-saga.types';
import { BookBorrowedEvent } from '../../domain/events/loan-events';

/**
 * SAGA STEP 2 (Success Path): Libro reservado exitosamente
 * 
 * Flow:
 * 1. Catalog publicó BookReserved (libro disponible, copias decrementadas)
 * 2. Lending crea el préstamo
 * 3. Update saga state: INITIATED → BOOK_RESERVED → LOAN_CREATED
 * 4. Publish LoanCreated event
 * 5. Publish BookBorrowed event (backward compatibility)
 */
export class ProcessBookReservedUseCase {
  constructor(
    private readonly sagaRepository: SagaStateRepositoryPort,
    private readonly loanRepository: LendingRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(event: BookReserved): Promise<void> {
    const { sagaId, isbn, reservationId, userId } = event.data;

    // 1. Recuperar estado de la saga
    const sagaState = await this.sagaRepository.getById(sagaId);
    if (!sagaState) {
      console.error(`❌ Saga ${sagaId} not found. Ignoring BookReserved event.`);
      return;
    }

    if (sagaState.status !== 'INITIATED') {
      console.warn(`⚠️ Saga ${sagaId} is in ${sagaState.status} state. Expected INITIATED.`);
      return;
    }

    console.log(`📚 Book ${isbn} reserved (reservationId: ${reservationId}). Creating loan...`);

    try {
      // 2. Update saga state: BOOK_RESERVED
      sagaState.status = 'BOOK_RESERVED';
      sagaState.reservationId = reservationId;
      sagaState.currentStep = 2;
      sagaState.updatedAt = new Date().toISOString();
      await this.sagaRepository.save(sagaState);

      // 3. Crear el préstamo
      const loan: Loan = {
        loanId: randomUUID(),
        isbn: sagaState.isbn,
        borrowerId: sagaState.userId,
        borrowedAt: new Date().toISOString(),
        dueDate: sagaState.dueDate,
        status: 'BORROWED',
      };

      await this.loanRepository.save(loan);
      console.log(`✅ Loan ${loan.loanId} created successfully`);

      // 4. Update saga state: LOAN_CREATED → COMPLETED
      sagaState.status = 'COMPLETED';
      sagaState.loanId = loan.loanId;
      sagaState.currentStep = 3;
      sagaState.completedAt = new Date().toISOString();
      sagaState.updatedAt = new Date().toISOString();
      await this.sagaRepository.save(sagaState);

      // 5. Publish LoanCreated event (for saga visibility)
      const loanCreatedEvent: LoanCreated = {
        eventType: 'LoanCreated',
        timestamp: new Date().toISOString(),
        data: {
          sagaId,
          loanId: loan.loanId,
          userId: loan.borrowerId,
          isbn: loan.isbn,
        },
      };
      await this.eventPublisher.publish(loanCreatedEvent);

      // 6. Publish BookBorrowed event (backward compatibility con consumers existentes)
      const bookBorrowedEvent: BookBorrowedEvent = {
        eventType: 'BookBorrowed',
        timestamp: new Date().toISOString(),
        data: {
          loanId: loan.loanId,
          isbn: loan.isbn,
          borrowerId: loan.borrowerId,
        },
      };
      await this.eventPublisher.publish(bookBorrowedEvent);

      console.log(`🎉 Saga ${sagaId} COMPLETED successfully`);

    } catch (error: any) {
      console.error(`❌ Failed to create loan for saga ${sagaId}:`, error);

      // COMPENSATE: Saga falló en Step 2, necesitamos cancelar la reserva
      sagaState.status = 'COMPENSATING';
      sagaState.failureReason = error.message;
      sagaState.updatedAt = new Date().toISOString();
      await this.sagaRepository.save(sagaState);

      // Trigger compensating action (Step 1 rollback)
      await this.compensateBookReservation(sagaId, reservationId);

      // Mark saga as compensated
      sagaState.status = 'COMPENSATED';
      sagaState.updatedAt = new Date().toISOString();
      await this.sagaRepository.save(sagaState);

      throw error; // Re-throw para que vaya a DLQ si es necesario
    }
  }

  private async compensateBookReservation(sagaId: string, reservationId: string): Promise<void> {
    console.log(`🔄 COMPENSATING: Cancelling reservation ${reservationId} for saga ${sagaId}`);
    
    // Get saga state to retrieve ISBN
    const sagaState = await this.sagaRepository.getById(sagaId);
    if (!sagaState) {
      console.error(`❌ Saga state not found for compensation: ${sagaId}`);
      return;
    }

    // Publish ReservationCancellationRequested event
    // Catalog context will react and increment availableCopies again
    const compensationEvent = {
      eventType: 'ReservationCancellationRequested',
      timestamp: new Date().toISOString(),
      data: {
        sagaId,
        isbn: sagaState.isbn, // Include ISBN for compensation
        reservationId,
        reason: 'LOAN_FAILED' as const,
      },
    };

    await this.eventPublisher.publish(compensationEvent);
    console.log(`📤 ReservationCancellationRequested published for saga ${sagaId}`);
  }
}
