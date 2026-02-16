// Primary Adapter: Lambda Handler para procesar BookReservationRequested
// Event Consumer - Escucha eventos del EventBridge
import { ProcessBookReservationCommand } from '../../../application/ports/input/process-book-reservation.port';
import { ProcessBookReservationUseCase } from '../../../application/use-cases/process-book-reservation.use-case';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection
const bookRepository = new DynamoBookRepository(process.env.BOOK_TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

const useCase = new ProcessBookReservationUseCase(bookRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    console.log('📥 Received BookReservationRequested event:', JSON.stringify(event, null, 2));

    // Extraer datos del evento de EventBridge
    const eventDetail = event.detail;
    
    const command: ProcessBookReservationCommand = {
      sagaId: eventDetail.data.sagaId,
      isbn: eventDetail.data.isbn,
      userId: eventDetail.data.userId,
      reservedFor: eventDetail.data.reservedFor,
    };

    // Ejecutar Use Case
    const result = await useCase.execute(command);

    console.log(`✅ Book reservation processed: ${result.success ? 'SUCCESS' : 'FAILED'}`);
    
    return {
      statusCode: 200,
      body: JSON.stringify(result),
    };
  } catch (error: any) {
    console.error('❌ Error in ProcessBookReservation Handler:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: 'Internal server error',
      }),
    };
  }
};
