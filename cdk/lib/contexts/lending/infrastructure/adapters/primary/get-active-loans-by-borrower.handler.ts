// Primary Adapter: Lambda Handler para consultar préstamos activos
// Este es el punto de entrada desde AWS Lambda
import { GetActiveLoansbyBorrowerQuery } from '../../../application/ports/input/get-active-loans-by-borrower.port';
import { GetActiveLoansByBorrowerUseCase } from '../../../application/use-cases/get-active-loans-by-borrower.use-case';
import { DynamoLoanRepository } from '../secondary/dynamo-loan.repository';

// Dependency Injection: Crear instancia de adapter secundario
const loanRepository = new DynamoLoanRepository(process.env.LOAN_TABLE_NAME!);

// Crear Use Case con dependencia inyectada
const getActiveLoansByBorrowerUseCase = new GetActiveLoansByBorrowerUseCase(loanRepository);

export const handler = async (event: any) => {
  try {
    // 1. Adaptador de entrada: transformar event de Lambda a Query
    // borrowerId viene como query string parameter: GET /lending/loans?borrowerId=123
    const borrowerId = event.queryStringParameters?.borrowerId;

    if (!borrowerId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          message: 'borrowerId query parameter is required' 
        }),
      };
    }
    
    const query: GetActiveLoansbyBorrowerQuery = {
      borrowerId,
    };

    // 2. Ejecutar Use Case (lógica de consulta)
    const loans = await getActiveLoansByBorrowerUseCase.execute(query);

    // 3. Adaptador de salida: transformar resultado a respuesta Lambda
    return {
      statusCode: 200,
      body: JSON.stringify({
        borrowerId: query.borrowerId,
        activeLoans: loans,
        count: loans.length,
      }),
    };
  } catch (error: any) {
    console.error('Error in GetActiveLoansByBorrower Handler:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
