import { EventBridgeEvent } from 'aws-lambda'
import { BookAddedEvent } from '../../catalog/domain/events/book-events'


export const handler = async (event: EventBridgeEvent<string, BookAddedEvent>) => {
    try {
        console.log('Lending Context: Received BookAddedEvent');
        console.log('Event Detail:', JSON.stringify(event.detail, null, 2));

        const bookEvent = event.detail;

        console.log(`   Book "${bookEvent.data.title}" is now available for lending`);
        console.log(`   ISBN: ${bookEvent.data.isbn}`);
        console.log(`   Available copies: ${bookEvent.data.availableCopies}`);
        
        return {
            statusCode: 200, 
            body: JSON.stringify({
                message: 'Lending context notified of new book', 
                isbn: bookEvent.data.isbn
            }),
        };
    } catch (error) {
        console.error('Error in BookAdded event handler: ', error)
        throw error; 
    }
}