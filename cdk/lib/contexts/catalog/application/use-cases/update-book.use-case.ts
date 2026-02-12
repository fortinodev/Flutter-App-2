// Use Case: Actualizar libro
import { UpdateBookPort, UpdateBookCommand } from '../ports/input/update-book.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { Book, BookRules } from '../../domain/book.aggregate';
import { BookUpdatedEvent } from '../../domain/events/book-events';

export class UpdateBookUseCase implements UpdateBookPort {
  constructor(
    private readonly bookRepository: BookRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(command: UpdateBookCommand): Promise<Book> {
    // 1. Verificar que el libro existe
    const existingBook = await this.bookRepository.findByIsbn(command.isbn);
    if (!existingBook) {
      throw new Error(`Book with ISBN ${command.isbn} not found`);
    }

    // 2. Validar reglas de negocio si se actualizan copias
    if (command.totalCopies !== undefined || command.availableCopies !== undefined) {
      const errors = BookRules.validateCopies(
        command.availableCopies ?? existingBook.availableCopies,
        command.totalCopies ?? existingBook.totalCopies
      );
      if (errors.length > 0) {
        throw new Error(`Validation failed: ${errors.join(', ')}`);
      }
    }

    // 3. Preparar actualizaciones
    const updates: Partial<Book> = {
      ...command,
      updatedAt: new Date().toISOString(),
    };

    // 4. Actualizar en repositorio
    const updatedBook = await this.bookRepository.update(command.isbn, updates);

    // 5. Publicar evento de dominio
    const event: BookUpdatedEvent = {
      eventType: 'BookUpdated',
      timestamp: new Date().toISOString(),
      data: {
        isbn: updatedBook.isbn,
        availableCopies: updatedBook.availableCopies,
      },
    };
    await this.eventPublisher.publish(event);

    return updatedBook;
  }
}
