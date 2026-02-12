// Primary Adapter: Lambda Handler para actualizar libro
import { UpdateBookCommand } from '../../../application/ports/input/update-book.port';
import { UpdateBookUseCase } from '../../../application/use-cases/update-book.use-case';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection
const bookRepository = new DynamoBookRepository(process.env.TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);
const updateBookUseCase = new UpdateBookUseCase(bookRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    const bookData = JSON.parse(event.body);
    
    const command: UpdateBookCommand = {
      isbn: bookData.isbn,
      availableCopies: bookData.availableCopies,
      totalCopies: bookData.totalCopies,
    };

    const book = await updateBookUseCase.execute(command);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Book updated successfully',
        book,
      }),
    };
  } catch (error: any) {
    console.error('Error in UpdateBook Handler:', error);
    
    if (error.message.includes('not found')) {
      return {
        statusCode: 404,
        body: JSON.stringify({ message: error.message }),
      };
    }
    
    if (error.message.includes('Validation failed')) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: error.message }),
      };
    }
    
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
