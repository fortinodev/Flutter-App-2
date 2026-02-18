// Primary Adapter: Lambda Handler para devolver libro
// Este es el punto de entrada desde AWS Lambda
import { ReturnBookCommand } from '../../../application/ports/input/return-book.port';
import { ReturnBookUseCase } from '../../../application/use-cases/return-book.use-case';
import { DynamoLoanRepository } from '../secondary/dynamo-loan.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection: Crear instancias de adapters secundarios
const loanRepository = new DynamoLoanRepository(process.env.LOAN_TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

// Crear Use Case con dependencias inyectadas
const returnBookUseCase = new ReturnBookUseCase(loanRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    // 1. Adaptador de entrada: transformar event de Lambda a Command
    // loanId viene como path parameter: PUT /lending/loans/{loanId}/return
    const loanId = event.pathParameters?.loanId;

    if (!loanId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          message: 'loanId path parameter is required' 
        }),
      };
    }
    
    const command: ReturnBookCommand = {
      loanId,
    };

    // 2. Ejecutar Use Case (lógica de negocio)
    const loan = await returnBookUseCase.execute(command);

    // 3. Adaptador de salida: transformar resultado a respuesta Lambda
    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Book returned successfully',
        loan,
      }),
    };
  } catch (error: any) {
    console.error('Error in ReturnBook Handler:', error);
    
    // Manejo de errores específicos
    if (error.message.includes('Cannot return book') || error.message.includes('not found')) {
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
