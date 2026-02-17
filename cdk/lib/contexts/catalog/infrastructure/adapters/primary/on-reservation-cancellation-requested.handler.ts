// Primary Adapter (Lambda Handler): Procesar cancelación de reserva
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';
import { ProcessReservationCancellationUseCase } from '../../../application/use-cases/process-reservation-cancellation.use-case';

export const handler = async (event: any) => {
  console.log('📨 OnReservationCancellationRequested handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  // Create dependencies (Dependency Injection)
  const tableName = process.env.TABLE_NAME!;
  const eventBusName = process.env.EVENT_BUS_NAME!;

  const bookRepository = new DynamoBookRepository(tableName);
  const eventPublisher = new EventBridgePublisher(eventBusName);

  // Create Use Case
  const useCase = new ProcessReservationCancellationUseCase(bookRepository, eventPublisher);

  // Extract data from EventBridge event
  const { sagaId, isbn, reservationId, reason } = event.detail.data;

  // Execute Use Case
  const result = await useCase.execute({
    sagaId,
    isbn,
    reservationId,
    reason,
  });

  console.log('Result:', result);
  return result;
};
