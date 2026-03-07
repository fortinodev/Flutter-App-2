// Primary Adapter: Lambda Handler para evento BookReturned
// Escucha eventos de EventBridge cuando un libro es devuelto

import { ProcessBookReturnedCommand } from '../../../application/ports/input/process-book-returned.port';
import { ProcessBookReturnedUseCase } from '../../../application/use-cases/process-book-returned.use-case';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection
const bookRepository = new DynamoBookRepository(process.env.BOOK_TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

// Crear Use Case
const processBookReturnedUseCase = new ProcessBookReturnedUseCase(
    bookRepository,
    eventPublisher
);

export const handler = async (event: any) => {
    try {
        console.log('[OnBookReturned] Received event:', JSON.stringify(event, null, 2));

        // Extraer datos del evento BookReturned
        const eventData = event.detail.data;

        const command: ProcessBookReturnedCommand = {
            isbn: eventData.isbn,
            loanId: eventData.loanId,
            borrowerId: eventData.borrowerId,
        };

        // Ejecutar use case
        const result = await processBookReturnedUseCase.execute(command);

        console.log('[OnBookReturned] Result:', result);

        return {
            statusCode: 200,
            body: JSON.stringify(result),
        };

    } catch (error: any) {
        console.error('[OnBookReturned] Error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                success: false,
                message: error.message,
            }),
        };
    }
};
