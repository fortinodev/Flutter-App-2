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
    public readonly listBooksLambda: lambda.Function;
    public readonly updateBookLambda: lambda.Function;
    public readonly onBookReservationRequestedHandler: lambda.Function;
    public readonly onReservationCancellationRequestedHandler: lambda.Function;
    public readonly onBookReturnedHandler: lambda.Function;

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

        this.listBooksLambda = new nodejs.NodejsFunction(this, 'ListBooksFunction', {
            functionName: 'Catalog-ListBooks',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/list-books.handler.ts'),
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

        // Event Handlers (Saga support)
        this.onBookReservationRequestedHandler = new nodejs.NodejsFunction(this, 'OnBookReservationRequestedHandler', {
            functionName: 'Catalog-OnBookReservationRequested',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/on-book-reservation-requested.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                BOOK_TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        // Event Handler: Compensation (Saga rollback)
        this.onReservationCancellationRequestedHandler = new nodejs.NodejsFunction(this, 'OnReservationCancellationRequestedHandler', {
            functionName: 'Catalog-OnReservationCancellationRequested',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/on-reservation-cancellation-requested.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        // Event Handler: Book Returned (restore available copies)
        this.onBookReturnedHandler = new nodejs.NodejsFunction(this, 'OnBookReturnedHandler', {
            functionName: 'Catalog-OnBookReturned',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/on-book-returned.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                BOOK_TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        // Grant permissions
        table.grantReadWriteData(this.addBookLamda);
        table.grantReadData(this.getBookLambda);
        table.grantReadWriteData(this.updateBookLambda);
        table.grantReadWriteData(this.onBookReservationRequestedHandler);
        table.grantReadWriteData(this.onReservationCancellationRequestedHandler);
        table.grantReadWriteData(this.onBookReturnedHandler);
        table.grantReadData(this.listBooksLambda);
        eventBus.grantPutEventsTo(this.addBookLamda);
        eventBus.grantPutEventsTo(this.updateBookLambda);
        eventBus.grantPutEventsTo(this.onBookReservationRequestedHandler);
        eventBus.grantPutEventsTo(this.onReservationCancellationRequestedHandler);
        eventBus.grantPutEventsTo(this.onBookReturnedHandler);
    }
}