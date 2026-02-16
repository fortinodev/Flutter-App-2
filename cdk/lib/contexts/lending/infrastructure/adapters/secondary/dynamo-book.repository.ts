import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, PutCommand, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { LendingRepositoryPort } from "../../../application/ports/output/lending-repository.port";
import { Loan } from "../../../domain/loan.aggregate";

export class DynamoDBBookRepository implements LendingRepositoryPort {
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
                Item: loan  
            })
        )
    }

    async getActiveLoansByBorrower(borroweId: string): Promise<Loan[]> {
        const result = await this.dynamodb.send(
            new QueryCommand({
                TableName: this.tableName,
                IndexName: 'BorrowerIdIndex',
                KeyConditionExpression: 'borrowerId = :borrowerId AND #status = :status',
                ExpressionAttributeNames: {
                    '#status': 'status'
                },
                ExpressionAttributeValues: {
                    ':borrowerId': borroweId,
                    ':status': 'BORROWED'
                }
            })
        );
        return result.Items as Loan[] || [];
    }

    async getLoanById(loanId: string): Promise<Loan | null> {
        const result = await this.dynamodb.send(
            new GetCommand({
                TableName: this.tableName,
                Key: { loanId }
            })
        );
        return result.Item as Loan || null;
    }

    async update(loanId: string, updates: Partial<Loan>): Promise<Loan> {
        const existingLoan = await this.getLoanById(loanId);
        if (!existingLoan) {
            throw new Error(`Loan with ID ${loanId} not found`);
        }

        const updateExpressions: string[] = [];
        const expressionAttributeNames: Record<string, string> = {};
        const expressionAttributeValues: Record<string, any> = {};

        Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined) {
                updateExpressions.push(`#attr${Object.keys(expressionAttributeNames).length} = :val${Object.keys(expressionAttributeValues).length}`);
                expressionAttributeNames[`#attr${Object.keys(expressionAttributeNames).length}`] = key;
                expressionAttributeValues[`:val${Object.keys(expressionAttributeValues).length}`] = value;
            }
        })

        if (updateExpressions.length === 0) {
            throw new Error(`No valid updates provided for loan with ID ${loanId}`);
        }

        const result = await this.dynamodb.send(
            new UpdateCommand({
                TableName: this.tableName,
                Key: { loanId },
                UpdateExpression: `SET ${updateExpressions.join(', ')}`,
                ExpressionAttributeNames: expressionAttributeNames,
                ExpressionAttributeValues: expressionAttributeValues,
                ReturnValues: 'ALL_NEW'
            })
        );
        return result.Attributes as Loan;
    }
}