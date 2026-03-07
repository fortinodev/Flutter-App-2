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
    onBookReservationRequestedHandler: lambda.Function,
    onReservationCancellationRequestedHandler: lambda.Function,
    onBookReturnedHandler: lambda.Function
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

    // Regla: ReservationCancellationRequested (Compensation) → Catalog
    new events.Rule(this, 'OnReservationCancellationRequestedRule', {
      ruleName: 'Catalog-OnReservationCancellationRequested',
      description: 'Trigger Catalog compensation when Lending Saga needs to rollback reservation',
      eventBus: eventBus,
      eventPattern: {
        source: ['library.lending'],
        detailType: ['ReservationCancellationRequested'],
      },
      targets: [new targets.LambdaFunction(onReservationCancellationRequestedHandler)],
    });

    // Regla: BookReturned (desde Lending) → Catalog
    new events.Rule(this, 'OnBookReturnedRule', {
      ruleName: 'Catalog-OnBookReturned',
      description: 'Trigger Catalog to restore available copies when a book is returned',
      eventBus: eventBus,
      eventPattern: {
        source: ['library.lending'],
        detailType: ['BookReturned'],
      },
      targets: [new targets.LambdaFunction(onBookReturnedHandler)],
    });
  }
}
