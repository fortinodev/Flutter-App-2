// Use Case: Procesar cancelación de reserva (COMPENSACIÓN SAGA)
import { ProcessReservationCancellationPort, ProcessReservationCancellationCommand, ProcessReservationCancellationResult } from '../ports/input/process-reservation-cancellation.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';

interface ReservationCancelledEvent {
  eventType: 'ReservationCancelled';
  timestamp: string;
  data: {
    sagaId: string;
    reservationId: string;
    reason: string;
  };
}

export class ProcessReservationCancellationUseCase implements ProcessReservationCancellationPort {
  constructor(
    private readonly bookRepository: BookRepositoryPort,
    private readonly eventPublisher: EventPublisherPort
  ) {}

  async execute(command: ProcessReservationCancellationCommand): Promise<ProcessReservationCancellationResult> {
    console.log(`🔄 COMPENSATION: Processing reservation cancellation for saga ${command.sagaId}`);
    console.log(`📍 ISBN: ${command.isbn}, ReservationId: ${command.reservationId}, Reason: ${command.reason}`);

    try {
      // Restaurar copias disponibles (rollback de la reserva)
      await this.restoreBookCopies(command.isbn, command.sagaId);

      // Publicar evento de compensación completada
      const event: ReservationCancelledEvent = {
        eventType: 'ReservationCancelled',
        timestamp: new Date().toISOString(),
        data: {
          sagaId: command.sagaId,
          reservationId: command.reservationId,
          reason: command.reason,
        },
      };

      await this.eventPublisher.publish(event);
      console.log(`✅ ReservationCancelled event published for saga ${command.sagaId}`);

      return {
        success: true,
        message: 'Reservation cancellation acknowledged (compensation logged)',
      };

    } catch (error) {
      console.error(`❌ Error processing reservation cancellation:`, error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Método auxiliar para restaurar copias (requiere ISBN)
  private async restoreBookCopies(isbn: string, sagaId: string): Promise<void> {
    console.log(`📚 COMPENSATION: Restoring book copy for ISBN: ${isbn}`);
    
    const book = await this.bookRepository.findByIsbn(isbn);
    if (!book) {
      console.error(`❌ Book not found during compensation: ${isbn}`);
      return;
    }

    // Incrementar copias disponibles (rollback de la reserva)
    const updatedBook = await this.bookRepository.update(isbn, {
      availableCopies: book.availableCopies + 1,
      updatedAt: new Date().toISOString(),
    });

    console.log(`✅ COMPENSATION: Book copy restored for ${isbn} (${updatedBook.availableCopies} copies now available)`);
  }
}
