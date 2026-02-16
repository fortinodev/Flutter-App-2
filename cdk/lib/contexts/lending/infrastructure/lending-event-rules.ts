import * as events from 'aws-cdk-lib/aws-events'
import * as targets from 'aws-cdk-lib/aws-events-targets'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import { Construct } from 'constructs'

export class LendingEventRules extends Construct {
    constructor(
        scope: Construct, 
        id: string, 
        eventBus: events.EventBus, 
        onBookAddedHandler: lambda.Function,
        onBookReservedHandler: lambda.Function,
        onBookReservationFailedHandler: lambda.Function
    ) {
        super(scope, id);

        new events.Rule(this, 'onBookAddedRule', {
            ruleName: 'Lending-OnBookAdded', 
            description: 'Trigger Lending when a book is added to Catalog', 
            eventBus: eventBus, 
            eventPattern: {
                source: ['library.catalog'], 
                detailType: ['BookAdded'], 
        },
        targets: [new targets.LambdaFunction(onBookAddedHandler)]
    });

        // Saga Event Rules
        new events.Rule(this, 'OnBookReservedRule', {
            ruleName: 'Lending-OnBookReserved',
            description: 'Trigger Lending when Catalog reserves a book (Saga Step 2 Success)',
            eventBus: eventBus,
            eventPattern: {
                source: ['library.catalog'],
                detailType: ['BookReserved'],
            },
            targets: [new targets.LambdaFunction(onBookReservedHandler)],
        });

        new events.Rule(this, 'OnBookReservationFailedRule', {
            ruleName: 'Lending-OnBookReservationFailed',
            description: 'Trigger Lending when Catalog fails to reserve a book (Saga Step 2 Failure)',
            eventBus: eventBus,
            eventPattern: {
                source: ['library.catalog'],
                detailType: ['BookReservationFailed'],
            },
            targets: [new targets.LambdaFunction(onBookReservationFailedHandler)],
        });
    }
}