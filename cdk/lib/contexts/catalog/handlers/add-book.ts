import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';  
import { Book, BookRules } from '../domain/book.aggregate'
import { BookAddedEvent } from '../domain/events/book-events';

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const eventBridge = new EventBridgeClient({});

const TABLE_NAME = process.env.TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

export const handler = async (event: any) => {
    try {
        console.log('AddBook Handler - Event:', JSON.parse(event.body));
        const bookData: Partial<Book> = JSON.parse(event.body);

        const errors = BookRules.validateBook(bookData);
        if (errors.length > 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ message: 'Validation failed', errors }),
            };
        }

        const book: Book = {
            isbn: bookData.isbn!,
            title: bookData.title!,
            author: bookData.author!,
            publishedYear: bookData.publishedYear!,
            availableCopies: bookData.totalCopies!,
            totalCopies: bookData.totalCopies!,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };


        await dynamodb.send(
            new PutCommand({
                TableName: TABLE_NAME,
                Item: book,
            })
        )

        const domainEvent: BookAddedEvent = {
            eventType: 'BookAdded',
            timestamp: new Date().toISOString(),
            data: {
                isbn: book.isbn,
                title: book.title,
                author: book.author,
                availableCopies: book.availableCopies,
            },
        };

        await eventBridge.send(
            new PutEventsCommand({
                Entries: [
                    {
                        Source: 'library.catalog',
                        DetailType: domainEvent.eventType,
                        Detail: JSON.stringify(domainEvent),
                        EventBusName: EVENT_BUS_NAME,
                    },
                ],
            })
        );

        return {
            statusCode: 201,
            body: JSON.stringify({ message: 'Book added successfully', book }),
        };
    } catch (error) {
        console.error('Error in AddBook Handler:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ message: 'Internal server error' }),
        };
    }
        }

