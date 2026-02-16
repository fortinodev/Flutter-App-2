// Primary Adapter: Lambda Handler para procesar evento BookAdded
// Este es un Event Consumer (invocado por EventBridge)
import { ProcessBookAddedEventCommand } from '../../../application/ports/input/on-book-added.port';
import { ProcessBookAddedEventUseCase } from '../../../application/use-cases/process-book-added-event.use-case';
import { DynamoEventTrackingRepository } from '../secondary/dynamo-event-tracking.repository';

// Dependency Injection: Solo necesita repository de tracking (idempotencia)
const eventTrackingRepository = new DynamoEventTrackingRepository(process.env.PROCESSED_EVENTS_TABLE_NAME!);

// Crear Use Case con dependencia inyectada
const processBookAddedEventUseCase = new ProcessBookAddedEventUseCase(eventTrackingRepository);

export const handler = async (event: any) => {
  try {
    // 1. Adaptador de entrada: transformar EventBridge event a Command
    console.log('Received BookAdded event:', JSON.stringify(event, null, 2));

    const command: ProcessBookAddedEventCommand = {
      eventId: event.id, // EventBridge event ID (para idempotencia)
      eventType: event.detail.eventType,
      timestamp: event.detail.timestamp,
      isbn: event.detail.data.isbn,
      title: event.detail.data.title,
      author: event.detail.data.author,
      availableCopies: event.detail.data.totalCopies || event.detail.data.availableCopies,
    };

    // 2. Ejecutar Use Case (procesamiento idempotente)
    await processBookAddedEventUseCase.execute(command);

    console.log(`✅ BookAdded event ${command.eventId} processed successfully`);
    
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Event processed successfully' }),
    };
  } catch (error: any) {
    console.error('❌ Error processing BookAdded event:', error);
    
    // EventBridge reintenta automáticamente en caso de error
    // Si queremos DLQ, se configura en CDK
    throw error;
  }
};
