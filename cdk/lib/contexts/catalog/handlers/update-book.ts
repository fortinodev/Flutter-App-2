import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { Book, BookRules } from '../domain/book.aggregate'
import { BookUpdatedEvent } from '../domain/events/book-events';

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const eventBridge = new EventBridgeClient({});

const TABLE_NAME = process.env.TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

export const handler = async (event: any) => {
    try {
        console.log('Update Book Handler - Event: ', JSON.stringify(event));
        
        const bookData: Partial<Book> = JSON.parse(event.body);
        
        // Obtener el libro existente
        const existingBookResult = await dynamodb.send(
            new GetCommand({
                TableName: TABLE_NAME,
                Key: { isbn: bookData.isbn },
            })
        );

        if (!existingBookResult.Item) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Book not found' }),
            };
        }

        const existingBook = existingBookResult.Item as Book;
        
        // Validar los cambios
        const updatedBookData = { ...existingBook, ...bookData };
        const errors = BookRules.validateBook(updatedBookData);
        if (errors.length > 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ errors })
            }
        }

        // Preparar los campos a actualizar
        const updatedAt = new Date().toISOString();
        const changes: Record<string, any> = {};
        
        if (bookData.title) changes.title = bookData.title;
        if (bookData.author) changes.author = bookData.author;
        if (bookData.publishedYear !== undefined) changes.publishedYear = bookData.publishedYear;
        if (bookData.availableCopies !== undefined) changes.availableCopies = bookData.availableCopies;
        if (bookData.totalCopies !== undefined) changes.totalCopies = bookData.totalCopies;

        // Construir UpdateExpression dinámicamente
        const updateExpressions: string[] = [];
        const expressionAttributeValues: Record<string, any> = { ':updatedAt': updatedAt };
        
        Object.keys(changes).forEach(key => {
            updateExpressions.push(`${key} = :${key}`);
            expressionAttributeValues[`:${key}`] = changes[key];
        });

        await dynamodb.send(
            new UpdateCommand({
                TableName: TABLE_NAME, 
                Key: { isbn: bookData.isbn }, 
                UpdateExpression: `SET ${updateExpressions.join(', ')}, updatedAt = :updatedAt`,
                ExpressionAttributeValues: expressionAttributeValues,
            })
        );

        const domainEvent: BookUpdatedEvent = {
            eventType: 'BookUpdated',
            timestamp: new Date().toISOString(),
            data: {
                isbn: bookData.isbn!,
                changes: changes,
            }
        }


        await eventBridge.send(
            new PutEventsCommand({
                Entries: [
                    {
                    Source: 'library.catalog',
                    DetailType: domainEvent.eventType,
                    Detail: JSON.stringify(domainEvent),
                    EventBusName: EVENT_BUS_NAME,
            }]
        })
        );

        const updatedBook: Book = {
            ...existingBook,
            ...changes,
            updatedAt,
        };

        return {
            statusCode: 200,
            body: JSON.stringify({ message: 'Book updated successfully', book: updatedBook }),
        };
    } catch (error) {
        console.error('Error in Update Book Handler: ', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error' }),
        };
    }
}