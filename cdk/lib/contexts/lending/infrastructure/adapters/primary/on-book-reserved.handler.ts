// Primary Adapter: Handler para procesar BookReserved (SAGA Step 2 Success)
// Event Consumer - Escucha cuando Catalog confirma la reserva
import { ProcessBookReservedUseCase } from '../../../application/use-cases/process-book-reserved.use-case';
import { DynamoSagaStateRepository } from '../secondary/dynamo-saga-state.repository';
import { DynamoLoanRepository } from '../secondary/dynamo-loan.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection
const sagaRepository = new DynamoSagaStateRepository(process.env.SAGA_STATE_TABLE_NAME!);
const loanRepository = new DynamoLoanRepository(process.env.LOAN_TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

const useCase = new ProcessBookReservedUseCase(sagaRepository, loanRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    console.log('📥 Received BookReserved event:', JSON.stringify(event, null, 2));

    // Extraer el evento completo de EventBridge y pasarlo al use case
    const bookReservedEvent = {
      eventType: event.detail.eventType,
      timestamp: event.detail.timestamp,
      data: event.detail.data
    };

    // Ejecutar Use Case con el evento completo
    await useCase.execute(bookReservedEvent);

    console.log(`✅ BookReserved processed successfully for saga ${event.detail.data.sagaId}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'BookReserved processed successfully' }),
    };
  } catch (error: any) {
    console.error('❌ Error in ProcessBookReserved Handler:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
