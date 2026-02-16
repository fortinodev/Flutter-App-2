// Use Case: Prestar un libro
// Ahora usa SAGA PATTERN para coordinación distribuida
import { BorrowBookPort, BorrowBookCommand, BorrowBookResult } from '../ports/input/borrow-book.port'
import { LendingRepositoryPort } from '../ports/output/lending-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port'
import { SagaStateRepositoryPort } from '../ports/output/saga-state-repository.port';
import { LoanRules } from '../../domain/loan.aggregate';
import { BorrowBookSagaState, BookReservationRequested } from '../../domain/sagas/borrow-book-saga.types';
import { randomUUID } from 'crypto';

export class BorrowBookUseCase implements BorrowBookPort {
    constructor(
        private readonly sagaRepository: SagaStateRepositoryPort,
        private readonly lendingRepository: LendingRepositoryPort,
        private readonly eventPublisher: EventPublisherPort
    ) {}

    async execute(command: BorrowBookCommand): Promise<BorrowBookResult> {
        // 1. Validar reglas de negocio: máximo 5 préstamos activos
        const activeLoans = await this.lendingRepository.getActiveLoansByBorrower(command.borrowerId);
        const errors = LoanRules.canBorrow(activeLoans);
        
        if (errors.length > 0) {
            throw new Error(`Cannot borrow book: ${errors.join(', ')}`);
        }

        // 2. Iniciar SAGA (transacción distribuida)
        const sagaId = randomUUID();
        const now = new Date().toISOString();

        const sagaState: BorrowBookSagaState = {
            sagaId,
            userId: command.borrowerId,
            isbn: command.isbn,
            dueDate: command.dueDate,
            status: 'INITIATED',
            currentStep: 1,
            compensationAttempts: 0,
            createdAt: now,
            updatedAt: now
        };

        // 3. Persistir estado del saga
        await this.sagaRepository.save(sagaState);
        console.log(`✅ Saga ${sagaId} initiated for user ${command.borrowerId}`);

        // 4. Publicar evento para Catalog: Reservar libro (STEP 1 → STEP 2)
        const event: BookReservationRequested = {
            eventType: 'BookReservationRequested',
            timestamp: now,
            data: {
                sagaId,
                isbn: command.isbn,
                userId: command.borrowerId,
                reservedFor: 'LOAN'
            }
        };

        await this.eventPublisher.publish(event);
        console.log(`📤 BookReservationRequested published for saga ${sagaId}`);

        // 5. Retornar inmediatamente (proceso asíncrono)
        return {
            sagaId,
            status: 'INITIATED',
            message: 'Book reservation requested. Saga will complete asynchronously.',
            estimatedCompletionTime: new Date(Date.now() + 5000).toISOString() // ~5 segundos
        };
   }
}
