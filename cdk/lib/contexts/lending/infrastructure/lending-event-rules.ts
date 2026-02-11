import * as events from 'aws-cdk-lib/aws-events'
import * as targets from 'aws-cdk-lib/aws-events-targets'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import { Construct } from 'constructs'

export class LendingEventRules extends Construct {
    constructor(
        scope: Construct, 
        id: string, 
        eventBus: events.EventBus, 
        onBookAddedHandler: lambda.Function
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
    }
}