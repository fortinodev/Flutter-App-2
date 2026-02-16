import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';

/**
 * Event Rules para Catalog Context
 * Conecta eventos del EventBridge con handlers de Catalog
 */
export class CatalogEventRules extends Construct {
  constructor(
    scope: Construct,
    id: string,
    eventBus: events.EventBus,
    onBookReservationRequestedHandler: lambda.Function
  ) {
    super(scope, id);

    // Regla: BookReservationRequested (desde Lending Saga) → Catalog
    new events.Rule(this, 'OnBookReservationRequestedRule', {
      ruleName: 'Catalog-OnBookReservationRequested',
      description: 'Trigger Catalog when Lending Saga requests book reservation',
      eventBus: eventBus,
      eventPattern: {
        source: ['library.lending'],
        detailType: ['BookReservationRequested'],
      },
      targets: [new targets.LambdaFunction(onBookReservationRequestedHandler)],
    });
  }
}
