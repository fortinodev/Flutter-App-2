import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

/**
 * Tabla para trackear eventos procesados (Idempotencia)
 * Cada bounded context tiene su propia tabla de tracking
 */
export class LendingEventTrackingTable extends Construct {
  public readonly table: dynamodb.Table;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.table = new dynamodb.Table(this, 'EventTrackingTable', {
      tableName: 'Library-Lending-EventsProcessed',
      partitionKey: {
        name: 'eventId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'consumerName',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
      
      // TTL para limpiar eventos antiguos (opcional)
      timeToLiveAttribute: 'ttl',
    });
  }
}
