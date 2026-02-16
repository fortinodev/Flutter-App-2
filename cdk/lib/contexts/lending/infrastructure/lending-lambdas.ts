import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as events from 'aws-cdk-lib/aws-events';
import * as path from 'path';
import { Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class LendingLambdas extends Construct {
    public readonly borrowBookLambda: lambda.Function;
    public readonly returnBookLambda: lambda.Function;
    public readonly getActiveLoansByBorrowerLambda: lambda.Function;
    public readonly onBookAddedHandler: lambda.Function;
    public readonly onBookReservedHandler: lambda.Function;
    public readonly onBookReservationFailedHandler: lambda.Function; 

    constructor(
        scope: Construct,
        id: string,
        table: dynamodb.Table,
        trackingTable: dynamodb.Table,
        sagaStateTable: dynamodb.Table,
        eventBus: events.EventBus
    ) {
        super(scope, id);

        this.borrowBookLambda = new nodejs.NodejsFunction(this, 'BorrowBookFunction', {
            functionName: 'Lending-Borrow-Book',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/borrow-book.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                LOAN_TABLE_NAME: table.tableName,
                SAGA_STATE_TABLE_NAME: sagaStateTable.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        this.returnBookLambda = new nodejs.NodejsFunction(this, 'ReturnBookFunction', {
            functionName: 'Lending-Return-Book',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/return-book.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                LOAN_TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        this.getActiveLoansByBorrowerLambda = new nodejs.NodejsFunction(this, 'GetActiveLoansByBorrowerFunction', {
            functionName: 'Lending-GetActiveLoansByBorrower',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/get-active-loans-by-borrower.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                LOAN_TABLE_NAME: table.tableName,
            }
        });

        //Event handlers

        this.onBookAddedHandler = new nodejs.NodejsFunction(this, 'OnBookAddedHandler', {
            functionName: 'Lending-OnBookAdded', 
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler', 
            entry: path.join(__dirname, './adapters/primary/on-book-added.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                PROCESSED_EVENTS_TABLE_NAME: trackingTable.tableName,  // ✅ Tabla de tracking para idempotencia
            }
        });

        // Saga Event Handlers
        this.onBookReservedHandler = new nodejs.NodejsFunction(this, 'OnBookReservedHandler', {
            functionName: 'Lending-OnBookReserved',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/on-book-reserved.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                SAGA_STATE_TABLE_NAME: sagaStateTable.tableName,
                LOAN_TABLE_NAME: table.tableName,
                EVENT_BUS_NAME: eventBus.eventBusName,
            }
        });

        this.onBookReservationFailedHandler = new nodejs.NodejsFunction(this, 'OnBookReservationFailedHandler', {
            functionName: 'Lending-OnBookReservationFailed',
            runtime: lambda.Runtime.NODEJS_20_X,
            handler: 'handler',
            entry: path.join(__dirname, './adapters/primary/on-book-reservation-failed.handler.ts'),
            timeout: Duration.seconds(10),
            environment: {
                SAGA_STATE_TABLE_NAME: sagaStateTable.tableName,
            }
        });

        // Permisos para DynamoDB
        table.grantReadWriteData(this.borrowBookLambda);
        table.grantReadWriteData(this.returnBookLambda);
        table.grantReadData(this.getActiveLoansByBorrowerLambda);
        table.grantReadData(this.onBookAddedHandler);
        table.grantReadWriteData(this.onBookReservedHandler);
        
        // Permisos para tabla de tracking (idempotencia)
        trackingTable.grantReadWriteData(this.onBookAddedHandler);

        // Permisos para tabla de Saga State
        sagaStateTable.grantReadWriteData(this.borrowBookLambda);
        sagaStateTable.grantReadWriteData(this.onBookReservedHandler);
        sagaStateTable.grantReadWriteData(this.onBookReservationFailedHandler);

        // Permisos para publicar eventos
        eventBus.grantPutEventsTo(this.borrowBookLambda);
        eventBus.grantPutEventsTo(this.returnBookLambda);
        eventBus.grantPutEventsTo(this.onBookReservedHandler);
    }
}