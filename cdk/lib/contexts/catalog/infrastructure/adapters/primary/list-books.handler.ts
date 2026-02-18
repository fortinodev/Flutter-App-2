// Primary Adapter: Lambda handler para listar todos los libros
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { ListBooksUseCase } from '../../../application/use-cases/list-books.use-case';

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  console.log('List books request received', { event });

  try {
    // DI: Create repository and use case
    const tableName = process.env.TABLE_NAME!;
    const bookRepository = new DynamoBookRepository(tableName);
    const listBooksUseCase = new ListBooksUseCase(bookRepository);

    // Execute use case
    const books = await listBooksUseCase.execute();

    console.log(`Retrieved ${books.length} books from catalog`);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success: true,
        data: books,
        count: books.length,
      }),
    };
  } catch (error: any) {
    console.error('Error listing books:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        success: false,
        error: error.message || 'Internal server error',
      }),
    };
  }
};
