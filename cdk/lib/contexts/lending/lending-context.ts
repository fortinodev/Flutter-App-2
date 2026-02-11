import { Construct } from 'constructs';
import * as events from 'aws-cdk-lib/aws-events';
import { LendingTable } from './infrastructure/lending-table';
import { LendingLambdas } from './infrastructure/lending-lambdas';
import { LendingEventRules } from './infrastructure/lending-event-rules';

/**
 * Bounded Context: Lending
 * Responsabilidad: Gestión de préstamos de libros
 */
export class LendingContext extends Construct {
  public readonly table: LendingTable;
  public readonly lambdas: LendingLambdas;

  constructor(scope: Construct, id: string, eventBus: events.EventBus) {
    super(scope, id);

    // Crear tabla de DynamoDB
    this.table = new LendingTable(this, 'LendingTable');

    // Crear Lambdas
    this.lambdas = new LendingLambdas(
      this,
      'LendingLambdas',
      this.table.table,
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
