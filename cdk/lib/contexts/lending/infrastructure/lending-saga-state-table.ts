import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

/**
 * Tabla para rastrear estado de Sagas (Distributed Transactions)
 * Permite monitoreo, compensación y retry de transacciones multi-paso
 */
export class LendingSagaStateTable extends Construct {
  public readonly table: dynamodb.Table;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.table = new dynamodb.Table(this, 'SagaStateTable', {
      tableName: 'Library-Lending-SagaState',
      partitionKey: {
        name: 'sagaId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
      
      // TTL para limpiar sagas completadas después de 30 días (opcional)
      timeToLiveAttribute: 'ttl',
    });

    // GSI para consultar por status (encontrar sagas COMPENSATING o FAILED)
    this.table.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: {
        name: 'statusIndex',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'createdAt',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });
  }
}
