import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";

const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = process.env.TABLE_NAME!;

export const handler = async (event: any) => {
    try {
        console.log('Get Active Loans by Borrower Handler - Event: ', JSON.stringify(event));

        const borrowerId = event.pathParameters?.borrowerId;

        if (!borrowerId) {
            return {
                statusCode: 400, 
                body: JSON.stringify({ error: 'Borrower ID is required' }),
            };
        }

        // Query al GSI BorrowerIndex
        const result = await dynamodb.send(
            new QueryCommand({
                TableName: TABLE_NAME,
                IndexName: 'BorrowerIndex',
                KeyConditionExpression: 'borrowerId = :borrowerId',
                FilterExpression: '#status IN (:borrowed, :overdue)',
                ExpressionAttributeNames: {
                    '#status': 'status',
                },
                ExpressionAttributeValues: {
                    ':borrowerId': borrowerId,
                    ':borrowed': 'BORROWED',
                    ':overdue': 'OVERDUE',
                },
            })
        );

        return {
            statusCode: 200,
            body: JSON.stringify({
                borrowerId,
                activeLoans: result.Items || [],
                count: result.Items?.length || 0,
            }),
        };
    } catch (error) {
        console.error('Error in Get Active Loans by Borrower Handler: ', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error' }),
        };
    }
};