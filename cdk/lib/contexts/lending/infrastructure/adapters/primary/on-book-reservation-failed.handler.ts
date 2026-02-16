// Primary Adapter: Handler para procesar BookReservationFailed (SAGA Step 2 Failure)
// Event Consumer - Escucha cuando Catalog no puede reservar el libro
import { ProcessBookReservationFailedUseCase } from '../../../application/use-cases/process-book-reservation-failed.use-case';
import { DynamoSagaStateRepository } from '../secondary/dynamo-saga-state.repository';

// Dependency Injection
const sagaRepository = new DynamoSagaStateRepository(process.env.SAGA_STATE_TABLE_NAME!);

const useCase = new ProcessBookReservationFailedUseCase(sagaRepository);

export const handler = async (event: any) => {
  try {
    console.log('📥 Received BookReservationFailed event:', JSON.stringify(event, null, 2));

    // Extraer el evento completo de EventBridge y pasarlo al use case
    const bookReservationFailedEvent = {
      eventType: event.detail.eventType,
      timestamp: event.detail.timestamp,
      data: event.detail.data
    };

    // Ejecutar Use Case con el evento completo
    await useCase.execute(bookReservationFailedEvent);

    console.log(`✅ BookReservationFailed processed for saga ${event.detail.data.sagaId}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'BookReservationFailed processed successfully' }),
    };
  } catch (error: any) {
    console.error('❌ Error in ProcessBookReservationFailed Handler:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
