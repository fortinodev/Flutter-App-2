import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { Loan, LoanRules } from "../domain/loan.aggregate";
import { BookBorrowedEvent } from "../domain/events/loan-events";

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const eventBridge = new EventBridgeClient({});  

const TABLE_NAME = process.env.TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

export const handler = async (event: any) => {
    try {
        console.log('Borrow Book Handler - Event: ', JSON.stringify(event));
        const loanData: Partial<Loan> = JSON.parse(event.body);

        // Validar datos básicos del préstamo
        const errors = LoanRules.validateLoan(loanData);
        if (errors.length > 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ errors })
            }
        }

        // Obtener préstamos activos del borrower para validar reglas de negocio
        const activeLoansResult = await dynamodb.send(
            new QueryCommand({
                TableName: TABLE_NAME,
                IndexName: 'BorrowerIndex',
                KeyConditionExpression: 'borrowerId = :borrowerId',
                FilterExpression: '#status IN (:borrowed, :overdue)',
                ExpressionAttributeNames: {
                    '#status': 'status',
                },
                ExpressionAttributeValues: {
                    ':borrowerId': loanData.borrowerId,
                    ':borrowed': 'BORROWED',
                    ':overdue': 'OVERDUE',
                },
            })
        );

        const activeLoans = (activeLoansResult.Items || []) as Loan[];

        // Validar reglas de negocio
        const businessErrors = LoanRules.canBorrow(activeLoans);
        if (businessErrors.length > 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ errors: businessErrors })
            }
        }

        // Crear el préstamo
        const loan: Loan = {
            loanId: loanData.loanId!,
            isbn: loanData.isbn!,
            borrowerId: loanData.borrowerId!,
            borrowedAt: new Date().toISOString(),
            dueDate: loanData.dueDate!,
            status: 'BORROWED', // El handler establece el status, no el cliente
        }

        await dynamodb.send(
            new PutCommand({
                TableName: TABLE_NAME,
                Item: loan,
            })
        )

        const domainEvent: BookBorrowedEvent = {
            eventType: 'BookBorrowed', 
            timestamp: new Date().toISOString(),
            data: {
                loanId: loan.loanId, 
                isbn: loan.isbn,
                borrowerId: loan.borrowerId
            }
        }

        await eventBridge.send(
            new PutEventsCommand({
                Entries: [
                    {
                        Source: 'library.lending', 
                        DetailType: domainEvent.eventType, 
                        Detail: JSON.stringify(domainEvent), // Evento completo, no solo data
                        EventBusName: EVENT_BUS_NAME,
                    }
                ]
            })
        )

        return {
            statusCode: 201,
            body: JSON.stringify(loan),
        };

    } catch (error) {
        console.error('Error in Borrow Book Handler: ', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error' }),
        };  
    }
}