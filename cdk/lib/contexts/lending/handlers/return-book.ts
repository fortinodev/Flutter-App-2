import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { Loan, LoanRules } from "../domain/loan.aggregate";
import { BookReturnedEvent } from "../domain/events/loan-events";

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const eventBridge = new EventBridgeClient({});

const TABLE_NAME = process.env.TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

export const handler = async (event: any) => {
    try {
        console.log('Return Book Handler - Event: ', JSON.stringify(event));
        
        const { loanId } = JSON.parse(event.body);

        if (!loanId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'loanId is required' }),
            };
        }

        // Obtener el préstamo existente
        const existingLoanResult = await dynamodb.send(
            new GetCommand({
                TableName: TABLE_NAME,
                Key: { loanId },
            })
        );

        if (!existingLoanResult.Item) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Loan not found' }),
            };
        }

        const existingLoan = existingLoanResult.Item as Loan;

        // Validar que el préstamo pueda ser devuelto
        const errors = LoanRules.canReturn(existingLoan.status);
        if (errors.length > 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ message: 'Validation failed', errors }),
            };
        }

        const returnedAt = new Date().toISOString();

        // Actualizar el préstamo
        await dynamodb.send(
            new UpdateCommand({
                TableName: TABLE_NAME,
                Key: { loanId },
                UpdateExpression: 'SET returnedAt = :returnedAt, #status = :status',
                ExpressionAttributeNames: {
                    '#status': 'status',
                },
                ExpressionAttributeValues: {
                    ':returnedAt': returnedAt,
                    ':status': 'RETURNED',
                },
            })
        );

        const updatedLoan: Loan = {
            ...existingLoan,
            returnedAt,
            status: 'RETURNED',
        };

        const domainEvent: BookReturnedEvent = {
            eventType: 'BookReturned', 
            timestamp: new Date().toISOString(),
            data: {
                loanId: updatedLoan.loanId,
                isbn: updatedLoan.isbn,
                borrowerId: updatedLoan.borrowerId,
            }
        }

        await eventBridge.send(
            new PutEventsCommand({
                Entries: [
                    {
                        Source: 'library.lending', 
                        DetailType: domainEvent.eventType,
                        Detail: JSON.stringify(domainEvent), 
                        EventBusName: EVENT_BUS_NAME,
                    }
                ]
            })
        );

        return {
            statusCode: 200,
            body: JSON.stringify({ message: 'Book returned successfully', loan: updatedLoan })
        };

    } catch (error) {
        console.error('Error in Return Book Handler: ', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error' }),
        };
    }
}