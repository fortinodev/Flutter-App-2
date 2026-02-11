import { Construct } from 'constructs';
import { CatalogTable } from './infrastructure/catalog-table';
import { CatalogLambdas } from './infrastructure/catalog-lambdas';
import * as events from 'aws-cdk-lib/aws-events';

export class CatalogContext extends Construct {
    public readonly table: CatalogTable;
    public readonly lambdas: CatalogLambdas;

    constructor(scope: Construct, id: string, eventBus: events.EventBus) {
        super(scope, id);

        this.table = new CatalogTable(this, 'CatalogTable');
        this.lambdas = new CatalogLambdas(this, 'CatalogLambdas', this.table.table, eventBus);
    }
}