import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as path from 'path';
import { Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';


export class CatalogLambdas extends Construct {
    public readonly addBookLamda: lambda.Function;
    public readonly getBookLambda: lambda.Function;
    public readonly updateBookLambda: lambda.Function;

    constructor(
        scope: Construct,
        id: string,
        table: dynamodb.Table,
        eventBus: events.EventBus
    ) {
        super(scope, id);

        this.addBookLamda = new nodejs.NodejsFunction(this, 'AddBookFunction', {
            functionName: 'Catalog-AddBook',
            runtime: lambda.Runtime.NODEJS_20_X, 
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/add-book.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            },
        });

        this.getBookLambda = new nodejs.NodejsFunction(this, 'GetBookFunction', {
            functionName: 'Catalog-GetBook',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/get-book.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                TABLE_NAME: table.tableName
            }
        });

        this.updateBookLambda = new nodejs.NodejsFunction(this, 'UpdateBookFunction', {
            functionName: 'Catalog-UpdateBook',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/update-book.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        // Grant permissions
        table.grantReadWriteData(this.addBookLamda);
        table.grantReadData(this.getBookLambda);
        table.grantReadWriteData(this.updateBookLambda);

        eventBus.grantPutEventsTo(this.addBookLamda);
        eventBus.grantPutEventsTo(this.updateBookLambda);
    }
}