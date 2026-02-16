// Use Case: Devolver un libro
import { ReturnBookCommand, ReturnBookPort} from '../ports/input/return-book.port'
import { LendingRepositoryPort } from '../ports/output/lending-repository.port'
import { EventPublisherPort } from '../ports/output/event-publisher.port'
import { Loan, LoanRules } from '../../domain/loan.aggregate'
import { BookReturnedEvent } from '../../domain/events/loan-events'

export class ReturnBookUseCase implements ReturnBookPort {
    constructor(
        private readonly lendingRepository: LendingRepositoryPort, 
        private readonly eventPublisher: EventPublisherPort
    ) {}

    async execute(command: ReturnBookCommand): Promise<Loan> {
        // 1. Recuperar préstamo existente
        const existingLoan = await this.lendingRepository.getLoanById(command.loanId);
        if (!existingLoan) {
            throw new Error('Loan not found.');
        }
        
        // 2. Validar reglas de negocio: solo puede devolver préstamos 'BORROWED'
        const errors = LoanRules.canReturn(existingLoan.status);
        if (errors.length > 0) {
            throw new Error(`Cannot return book: ${errors.join(', ')}`);
        }

        // 3. Actualizar loan con nuevos valores
        const updates: Partial<Loan> = {
            returnedAt: new Date().toISOString(),   // Sistema genera timestamp de devolución
            status: 'RETURNED'                      // Sistema cambia estado
        };

        // 4. Persistir actualización (NO save, usa update) - retorna loan actualizado
        const updatedLoan = await this.lendingRepository.update(existingLoan.loanId, updates);

        // 5. Publicar evento de dominio
        const event: BookReturnedEvent = {
            eventType: 'BookReturned',
            timestamp: new Date().toISOString(),
            data: {
                loanId: updatedLoan.loanId,
                isbn: updatedLoan.isbn,
                borrowerId: updatedLoan.borrowerId
            }
        };

        await this.eventPublisher.publish(event);

        return updatedLoan;
    }
}