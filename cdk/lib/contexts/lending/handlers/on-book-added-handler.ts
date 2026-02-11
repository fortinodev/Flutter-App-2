import { EventBridgeEvent } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { BookAddedEvent } from '../../catalog/domain/events/book-events';

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TRACKING_TABLE = process.env.TRACKING_TABLE_NAME!;

/**
 * Event Handler Idempotente
 * 
 * Garantiza que el evento se procesa solo UNA vez, incluso si
 * EventBridge lo entrega múltiples veces (at-least-once delivery)
 */
export const handler = async (event: EventBridgeEvent<string, BookAddedEvent>) => {
    try {
        console.log('📚 Lending Context: Received BookAddedEvent');
        
        // 1. Generar ID único del evento
        const eventId = `${event.id}-${event.detail.eventType}-${event.detail.data.isbn}`;
        console.log(`Event ID: ${eventId}`);
        
        // 2. Verificar si ya procesamos este evento (Idempotencia)
        try {
            await dynamodb.send(
                new PutCommand({
                    TableName: TRACKING_TABLE,
                    Item: {
                        eventId: eventId,
                        processedAt: new Date().toISOString(),
                        eventType: event.detail.eventType,
                        isbn: event.detail.data.isbn,
                        ttl: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 días TTL
                    },
                    ConditionExpression: 'attribute_not_exists(eventId)', // ✅ Solo si NO existe
                })
            );
        } catch (error: any) {
            if (error.name === 'ConditionalCheckFailedException') {
                console.log('⚠️  Event already processed - Idempotency check passed. Skipping.');
                return {
                    statusCode: 200,
                    body: JSON.stringify({ 
                        message: 'Event already processed (idempotent)',
                        eventId 
                    }),
                };
            }
            throw error;
        }

        // 3. Procesar el evento (solo si es la primera vez)
        console.log('Event Detail:', JSON.stringify(event.detail, null, 2));
        
        const bookEvent = event.detail;

        console.log(`✅ Book "${bookEvent.data.title}" is now available for lending`);
        console.log(`   ISBN: ${bookEvent.data.isbn}`);
        console.log(`   Available copies: ${bookEvent.data.availableCopies}`);
        
        // Aquí podrías:
        // - Actualizar una tabla de libros disponibles en Lending
        // - Enviar notificaciones
        // - Actualizar caché
        // etc.
        
        return {
            statusCode: 200, 
            body: JSON.stringify({
                message: 'Lending context notified of new book', 
                isbn: bookEvent.data.isbn,
                eventId,
            }),
        };
    } catch (error) {
        console.error('❌ Error in BookAdded event handler:', error);
        throw error; // EventBridge reintentar
    }
}