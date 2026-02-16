// Use Case: Prestar un libro
import { BorrowBookPort, BorrowBookCommand} from '../ports/input/borrow-book.port'
import { LendingRepositoryPort } from '../ports/output/lending-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port'
import { Loan, LoanRules } from '../../domain/loan.aggregate';
import { BookBorrowedEvent } from '../../domain/events/loan-events'
import { randomUUID } from 'crypto';

export class BorrowBookUseCase implements BorrowBookPort {
    constructor(
        private readonly lendingRepository: LendingRepositoryPort,
        private readonly eventPublisher: EventPublisherPort
    ) {}

    async execute(command: BorrowBookCommand): Promise<Loan> {
        // 1. Validar reglas de negocio: máximo 5 préstamos activos
        const activeLoans = await this.lendingRepository.getActiveLoansByBorrower(command.borrowerId);
        const errors = LoanRules.canBorrow(activeLoans);
        
        if (errors.length > 0) {
            throw new Error(`Cannot borrow book: ${errors.join(', ')}`);
        }

        // 2. Crear loan aggregate
        const loan: Loan = {
            loanId: randomUUID(), // Sistema genera ID
            isbn: command.isbn,
            borrowerId: command.borrowerId,
            borrowedAt: new Date().toISOString(), // Sistema genera timestamp
            dueDate: command.dueDate,
            status: 'BORROWED' // Sistema asigna estado inicial
        };

        // 3. Persistir
        await this.lendingRepository.save(loan);

        // 4. Publicar evento de dominio
        const event: BookBorrowedEvent = {
            eventType: 'BookBorrowed',
            timestamp: new Date().toISOString(),
            data: {
                loanId: loan.loanId,
                isbn: loan.isbn,
                borrowerId: loan.borrowerId
            }
        };

        await this.eventPublisher.publish(event);

        return loan;
   }
}
