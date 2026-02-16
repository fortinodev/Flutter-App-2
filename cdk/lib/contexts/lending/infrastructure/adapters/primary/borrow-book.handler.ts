// Primary Adapter: Lambda Handler para prestar libro
// Este es el punto de entrada desde AWS Lambda
// AHORA USA SAGA PATTERN para coordinación distribuida
import { BorrowBookCommand } from '../../../application/ports/input/borrow-book.port';
import { BorrowBookUseCase } from '../../../application/use-cases/borrow-book.use-case';
import { DynamoLoanRepository } from '../secondary/dynamo-loan.repository';
import { DynamoSagaStateRepository } from '../secondary/dynamo-saga-state.repository';
import { EventBridgePublisher } from '../secondary/eventbridge.publisher';

// Dependency Injection: Crear instancias de adapters secundarios
const sagaRepository = new DynamoSagaStateRepository(process.env.SAGA_STATE_TABLE_NAME!);
const loanRepository = new DynamoLoanRepository(process.env.LOAN_TABLE_NAME!);
const eventPublisher = new EventBridgePublisher(process.env.EVENT_BUS_NAME!);

// Crear Use Case con dependencias inyectadas (Saga Repository primero)
const borrowBookUseCase = new BorrowBookUseCase(sagaRepository, loanRepository, eventPublisher);

export const handler = async (event: any) => {
  try {
    // 1. Adaptador de entrada: transformar event de Lambda a Command
    const loanData = event.body ? JSON.parse(event.body) : event;
    
    const command: BorrowBookCommand = {
      isbn: loanData.isbn,
      borrowerId: loanData.borrowerId,
      dueDate: loanData.dueDate,
    };

    // 2. Ejecutar Use Case (lógica de negocio - ahora es asíncrono con Saga)
    const result = await borrowBookUseCase.execute(command);

    // 3. Adaptador de salida: transformar resultado a respuesta Lambda
    // 202 = Accepted (procesamiento asíncrono en progreso)
    return {
      statusCode: 202,
      body: JSON.stringify({
        ...result,
        message: 'Borrow book request accepted. Processing asynchronously via Saga.',
      }),
    };
  } catch (error: any) {
    console.error('Error in BorrowBook Handler:', error);
    
    // Manejo de errores específicos
    if (error.message.includes('Cannot borrow book')) {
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
