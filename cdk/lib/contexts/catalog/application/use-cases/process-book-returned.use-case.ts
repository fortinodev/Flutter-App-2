// Use Case: Restaurar copia disponible cuando un libro es devuelto
// Escucha el evento BookReturned y actualiza Catalog

import { ProcessBookReturnedPort, ProcessBookReturnedCommand, ProcessBookReturnedResult } from '../ports/input/process-book-returned.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';

export class ProcessBookReturnedUseCase implements ProcessBookReturnedPort {
    constructor(
        private readonly bookRepository: BookRepositoryPort,
        private readonly eventPublisher: EventPublisherPort
    ) {}

    async execute(command: ProcessBookReturnedCommand): Promise<ProcessBookReturnedResult> {
        try {
            console.log('[ProcessBookReturnedUseCase] Processing book return:', command);

            // 1. Obtener el libro del catálogo
            const book = await this.bookRepository.findByIsbn(command.isbn);

            if (!book) {
                console.error('[ProcessBookReturnedUseCase] Book not found:', command.isbn);
                return {
                    success: false,
                    message: `Book with ISBN ${command.isbn} not found in catalog`,
                };
            }

            // 2. Incrementar availableCopies (restaurar copia devuelta)
            const newAvailableCopies = book.availableCopies + 1;
            
            console.log(`[ProcessBookReturnedUseCase] Restoring copy for book ${command.isbn}: ${book.availableCopies} → ${newAvailableCopies}`);

            // 3. Actualizar libro en el repositorio
            await this.bookRepository.update(command.isbn, {
                availableCopies: newAvailableCopies,
            });

            // 4. Publicar evento de dominio "BookCopyRestored"
            await this.eventPublisher.publish({
                eventType: 'BookCopyRestored',
                timestamp: new Date().toISOString(),
                data: {
                    isbn: command.isbn,
                    loanId: command.loanId,
                    availableCopies: newAvailableCopies,
                    borrowerId: command.borrowerId,
                },
            });

            console.log('[ProcessBookReturnedUseCase] Book copy restored successfully');

            return {
                success: true,
                message: 'Book copy restored successfully',
                availableCopies: newAvailableCopies,
            };

        } catch (error: any) {
            console.error('[ProcessBookReturnedUseCase] Error processing book return:', error);
            return {
                success: false,
                message: `Failed to restore book copy: ${error.message}`,
            };
        }
    }
}
