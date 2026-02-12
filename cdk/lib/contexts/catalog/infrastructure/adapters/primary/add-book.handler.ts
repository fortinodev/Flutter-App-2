// Primary Adapter: Lambda Handler para agregar libro
// Este es el punto de entrada desde AWS Lambda
import { AddBookCommand } from '../../../application/ports/input/add-book.port';
import { AddBookUseCase } from '../../../application/use-cases/add-book.use-case';
import { DynamoBookRepository } from '../secondary/dynamo-book.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection: Crear instancias de adapters secundarios
const bookRepository = new DynamoBookRepository(process.env.TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

// Crear Use Case con dependencias inyectadas
const addBookUseCase = new AddBookUseCase(bookRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    // 1. Adaptador de entrada: transformar event de Lambda a Command
    const bookData = event.body ? JSON.parse(event.body) : event;
    
    const command: AddBookCommand = {
      isbn: bookData.isbn,
      title: bookData.title,
      author: bookData.author,
      publishedYear: bookData.publishedYear,
      totalCopies: bookData.totalCopies || bookData.availableCopies, // Backward compatibility
    };

    // 2. Ejecutar Use Case (lógica de negocio)
    const book = await addBookUseCase.execute(command);

    // 3. Adaptador de salida: transformar resultado a respuesta Lambda
    return {
      statusCode: 201,
      body: JSON.stringify({
        message: 'Book added successfully',
        book,
      }),
    };
  } catch (error: any) {
    console.error('Error in AddBook Handler:', error);
    
    // Manejo de errores específicos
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
