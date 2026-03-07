import { Construct } from 'constructs';
import { CatalogTable } from './infrastructure/catalog-table';
import { CatalogLambdas } from './infrastructure/catalog-lambdas';
import { CatalogEventRules } from './infrastructure/catalog-event-rules';
import * as events from 'aws-cdk-lib/aws-events';

export class CatalogContext extends Construct {
    public readonly table: CatalogTable;
    public readonly lambdas: CatalogLambdas;

    constructor(scope: Construct, id: string, eventBus: events.EventBus) {
        super(scope, id);

        this.table = new CatalogTable(this, 'CatalogTable');
        this.lambdas = new CatalogLambdas(this, 'CatalogLambdas', this.table.table, eventBus);
        
        // Event Rules: Conectar eventos con handlers
        new CatalogEventRules(
            this,
            'CatalogEventRules',
            eventBus,
            this.lambdas.onBookReservationRequestedHandler,
            this.lambdas.onReservationCancellationRequestedHandler,
            this.lambdas.onBookReturnedHandler
        );
    }
}