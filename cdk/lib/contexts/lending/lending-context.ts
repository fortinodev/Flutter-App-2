import { Construct } from 'constructs';
import * as events from 'aws-cdk-lib/aws-events';
import { LendingTable } from './infrastructure/lending-table';
import { LendingLambdas } from './infrastructure/lending-lambdas';
import { LendingEventRules } from './infrastructure/lending-event-rules';
import { LendingEventTrackingTable } from './infrastructure/lending-event-tracking-table';

/**
 * Bounded Context: Lending
 * Responsabilidad: Gestión de préstamos de libros
 */
export class LendingContext extends Construct {
  public readonly table: LendingTable;
  public readonly trackingTable: LendingEventTrackingTable;
  public readonly lambdas: LendingLambdas;

  constructor(scope: Construct, id: string, eventBus: events.EventBus) {
    super(scope, id);

    // Crear tabla de DynamoDB para Loans
    this.table = new LendingTable(this, 'LendingTable');

    // Crear tabla de tracking para idempotencia
    this.trackingTable = new LendingEventTrackingTable(this, 'TrackingTable');

    // Crear Lambdas
    this.lambdas = new LendingLambdas(
      this,
      'LendingLambdas',
      this.table.table,
      this.trackingTable.table,
      eventBus
    );
    
    new LendingEventRules(
        this,
        'LendingEventRules',
        eventBus,
        this.lambdas.onBookAddedHandler
    )

  }
}
