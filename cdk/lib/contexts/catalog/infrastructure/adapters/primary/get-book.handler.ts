// Primary Adapter: Lambda Handler para obtener libro
import { GetBookQuery } from '../../../application/ports/input/get-book.port';
import { GetBookUseCase } from '../../../application/use-cases/get-book.use-case';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';

// Dependency Injection
const bookRepository = new DynamoBookRepository(process.env.TABLE_NAME!);
const getBookUseCase = new GetBookUseCase(bookRepository);

export const handler = async (event: any) => {
  try {
    // 1. Extraer ISBN del event (puede venir de path params o query)
    const isbn = event.pathParameters?.isbn || event.isbn;
    
    if (!isbn) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'ISBN is required' }),
      };
    }

    const query: GetBookQuery = { isbn };

    // 2. Ejecutar Use Case
    const book = await getBookUseCase.execute(query);

    // 3. Responder
    if (!book) {
      return {
        statusCode: 404,
        body: JSON.stringify({ message: 'Book not found' }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ book }),
    };
  } catch (error: any) {
    console.error('Error in GetBook Handler:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
