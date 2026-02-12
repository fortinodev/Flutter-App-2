// Use Case: Agregar libro al catálogo
import { AddBookPort, AddBookCommand } from '../ports/input/add-book.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { Book, BookRules } from '../../domain/book.aggregate';
import { BookAddedEvent } from '../../domain/events/book-events';

export class AddBookUseCase implements AddBookPort {
  constructor(
    private readonly bookRepository: BookRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(command: AddBookCommand): Promise<Book> {
    // 1. Validar con reglas de dominio (puras)
    const errors = BookRules.validateBook(command);
    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }

    // 2. Crear agregado de dominio
    const book: Book = {
      isbn: command.isbn,
      title: command.title,
      author: command.author,
      publishedYear: command.publishedYear,
      availableCopies: command.totalCopies,
      totalCopies: command.totalCopies,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 3. Persistir (usando port - no conocemos si es DynamoDB, Postgres, etc.)
    await this.bookRepository.save(book);

    // 4. Publicar evento de dominio (usando port - no conocemos si es EventBridge, Kafka, etc.)
    const event: BookAddedEvent = {
      eventType: 'BookAdded',
      timestamp: new Date().toISOString(),
      data: {
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        availableCopies: book.availableCopies,
      },
    };
    await this.eventPublisher.publish(event);

    // 5. Retornar resultado
    return book;
  }
}
