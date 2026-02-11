import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import { CatalogContext } from './contexts/catalog/catalog-context';
import { LendingContext } from './contexts/lending/lending-context';
import { DomainEventBus } from './shared/event-bus';

export class CdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const eventBus = new DomainEventBus(this, 'DomainEventBus');

    const catalogContext = new CatalogContext(this, 'CatalogContext', eventBus.eventBus);
    const lendingContext = new LendingContext(this, 'LendingContext', eventBus.eventBus);

    new cdk.CfnOutput(this, 'EventBusName', {
      value: eventBus.eventBus.eventBusName || 'Unknown',
      description: 'The name of the domain event bus',
    });

    new cdk.CfnOutput(this, 'CatalogTableName', {
      value: catalogContext.table.table.tableName || 'Unknown',
      description: 'The name of the catalog DynamoDB table',
    });

    new cdk.CfnOutput(this, 'LendingTableName', {
      value: lendingContext.table.table.tableName || 'Unknown',
      description: 'The name of the lending DynamoDB table',
    })

  }
}
