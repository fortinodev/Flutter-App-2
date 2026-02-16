// Secondary Adapter: Implementación de LendingRepositoryPort usando DynamoDB
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { LendingRepositoryPort } from '../../../application/ports/output/lending-repository.port';
import { Loan } from '../../../domain/loan.aggregate';

export class DynamoLoanRepository implements LendingRepositoryPort {
  private readonly dynamodb: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
    this.tableName = tableName;
  }

  async save(loan: Loan): Promise<void> {
    await this.dynamodb.send(
      new PutCommand({
        TableName: this.tableName,
        Item: loan,
      })
    );
  }

  async getActiveLoansByBorrower(borrowerId: string): Promise<Loan[]> {
    // Query usando GSI (BorrowerIndex) para obtener préstamos activos
    const result = await this.dynamodb.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'BorrowerIndex', // GSI definido en CDK
        KeyConditionExpression: 'borrowerId = :borrowerId',
        FilterExpression: '#status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':borrowerId': borrowerId,
          ':status': 'BORROWED',
        },
      })
    );

    return result.Items ? (result.Items as Loan[]) : [];
  }

  async update(loanId: string, updates: Partial<Loan>): Promise<Loan> {
    // Construir UpdateExpression dinámicamente
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'loanId') {
        updateExpressions.push(`#${key} = :${key}`);
        expressionAttributeNames[`#${key}`] = key;
        expressionAttributeValues[`:${key}`] = value;
      }
    });

    if (updateExpressions.length === 0) {
      // No hay cambios, retornar el loan actual
      const existingLoan = await this.getLoanById(loanId);
      if (!existingLoan) {
        throw new Error(`Loan with ID ${loanId} not found`);
      }
      return existingLoan;
    }

    const result = await this.dynamodb.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { loanId },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      })
    );

    return result.Attributes as Loan;
  }

  async getLoanById(loanId: string): Promise<Loan | null> {
    const result = await this.dynamodb.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { loanId },
      })
    );
    return result.Item ? (result.Item as Loan) : null;
  }
}
