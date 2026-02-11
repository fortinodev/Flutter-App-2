import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';


const dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = process.env.TABLENAME!;

export const handler = async (event: any) => {
    try {
        console.log('Get Book Handler - Event: ', JSON.stringify(event)); 

        const isbn = event.pathParameters?.isbn;

        if (!isbn) {
            return {
                statusCode: 400, 
                body: JSON.stringify({error: 'ISBN is required'}), 
            };
        }

        const result = await dynamodb.send(
            new GetCommand({
                TableName: TABLE_NAME, 
                Key: { isbn }
            })
        ); 

        

        if (!result.Item) {
            return {
                statusCode: 404,
                body: JSON.stringify({error: 'Book not found'}), 
            };
        }

        return {
            statusCode: 200,
            body: JSON.stringify(result.Item),
        };
    } catch (error) {
        console.error('Error in Get Book Handler: ', error);
        return {
            statusCode: 500,
            body: JSON.stringify({error: 'Internal Server Error'}),
        };
    }
};