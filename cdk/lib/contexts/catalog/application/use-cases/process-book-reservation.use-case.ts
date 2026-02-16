// Use Case: Procesar solicitud de reserva de libro (SAGA Step 1→2)
import { ProcessBookReservationPort, ProcessBookReservationCommand, ProcessBookReservationResult } from '../ports/input/process-book-reservation.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { BookRules } from '../../domain/book.aggregate';
import { BookReserved, BookReservationFailed } from '../../domain/sagas/reservation-events';
import { randomUUID } from 'crypto';

export class ProcessBookReservationUseCase implements ProcessBookReservationPort {
  constructor(
    private readonly bookRepository: BookRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(command: ProcessBookReservationCommand): Promise<ProcessBookReservationResult> {
    console.log(`📖 Processing book reservation for saga ${command.sagaId}, ISBN: ${command.isbn}`);

    // 1. Buscar el libro
    const book = await this.bookRepository.findByIsbn(command.isbn);
    
    if (!book) {
      // Libro no existe → FALLO
      await this.publishFailure(command.sagaId, command.isbn, 'Book not found');
      return {
        success: false,
        message: 'Book not found',
      };
    }

    // 2. Verificar disponibilidad
    if (!BookRules.canBorrow(book)) {
      // No hay copias disponibles → FALLO
      await this.publishFailure(command.sagaId, command.isbn, 'No copies available');
      return {
        success: false,
        message: 'No copies available',
      };
    }

    // 3. Reservar libro (decrementar copias disponibles)
    const reservationId = randomUUID();
    const updatedBook = await this.bookRepository.update(command.isbn, {
      availableCopies: book.availableCopies - 1,
      updatedAt: new Date().toISOString(),
    });

    console.log(`✅ Book reserved: ${command.isbn} (${updatedBook.availableCopies} copies remaining)`);

    // 4. Publicar evento de éxito (SAGA Step 2 completo)
    const event: BookReserved = {
      eventType: 'BookReserved',
      timestamp: new Date().toISOString(),
      data: {
        sagaId: command.sagaId,
        isbn: command.isbn,
        reservationId,
        userId: command.userId,
      },
    };

    await this.eventPublisher.publish(event);
    console.log(`📤 BookReserved event published for saga ${command.sagaId}`);

    return {
      success: true,
      reservationId,
      message: 'Book reserved successfully',
    };
  }

  private async publishFailure(sagaId: string, isbn: string, reason: string): Promise<void> {
    const event: BookReservationFailed = {
      eventType: 'BookReservationFailed',
      timestamp: new Date().toISOString(),
      data: {
        sagaId,
        isbn,
        reason,
      },
    };

    await this.eventPublisher.publish(event);
    console.log(`❌ BookReservationFailed event published for saga ${sagaId}: ${reason}`);
  }
}
