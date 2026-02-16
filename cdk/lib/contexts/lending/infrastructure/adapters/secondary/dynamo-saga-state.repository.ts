// Secondary Adapter: DynamoDB implementation for Saga State Repository
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { SagaStateRepositoryPort } from '../../../application/ports/output/saga-state-repository.port';
import { BorrowBookSagaState } from '../../../domain/sagas/borrow-book-saga.types';

export class DynamoSagaStateRepository implements SagaStateRepositoryPort {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string, region: string = 'us-east-1') {
    const client = new DynamoDBClient({ region });
    this.docClient = DynamoDBDocumentClient.from(client);
    this.tableName = tableName;
  }

  async save(sagaState: BorrowBookSagaState): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          ...sagaState,
          // DynamoDB optimization: Add pk/sk for GSI queries
          pk: `SAGA#${sagaState.sagaId}`,
          sk: 'METADATA',
          statusIndex: sagaState.status, // For GSI: find by status
        },
      })
    );
    console.log(`💾 Saga state saved: ${sagaState.sagaId} (${sagaState.status})`);
  }

  async getById(sagaId: string): Promise<BorrowBookSagaState | null> {
    const response = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: {
          sagaId,
        },
      })
    );

    if (!response.Item) {
      return null;
    }

    // Remove DynamoDB-specific fields
    const { pk, sk, statusIndex, ...sagaState } = response.Item;
    return sagaState as BorrowBookSagaState;
  }

  async findCompensating(): Promise<BorrowBookSagaState[]> {
    // Query GSI: StatusIndex to find sagas in COMPENSATING state
    const response = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'StatusIndex',
        KeyConditionExpression: 'statusIndex = :status',
        ExpressionAttributeValues: {
          ':status': 'COMPENSATING',
        },
      })
    );

    return (response.Items || []).map(item => {
      const { pk, sk, statusIndex, ...sagaState } = item;
      return sagaState as BorrowBookSagaState;
    });
  }

  async findFailed(limit: number = 100): Promise<BorrowBookSagaState[]> {
    // Query GSI: StatusIndex to find failed sagas
    const response = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'StatusIndex',
        KeyConditionExpression: 'statusIndex = :status',
        ExpressionAttributeValues: {
          ':status': 'FAILED',
        },
        Limit: limit,
        ScanIndexForward: false, // Most recent first
      })
    );

    return (response.Items || []).map(item => {
      const { pk, sk, statusIndex, ...sagaState } = item;
      return sagaState as BorrowBookSagaState;
    });
  }

  async markCompleted(sagaId: string): Promise<void> {
    const now = new Date().toISOString();
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { sagaId },
        UpdateExpression: 'SET #status = :completed, completedAt = :now, updatedAt = :now, statusIndex = :completed',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':completed': 'COMPLETED',
          ':now': now,
        },
      })
    );
    console.log(`✅ Saga ${sagaId} marked as COMPLETED`);
  }

  async markFailed(sagaId: string, reason: string): Promise<void> {
    const now = new Date().toISOString();
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { sagaId },
        UpdateExpression: 'SET #status = :failed, failureReason = :reason, updatedAt = :now, statusIndex = :failed',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':failed': 'FAILED',
          ':reason': reason,
          ':now': now,
        },
      })
    );
    console.log(`❌ Saga ${sagaId} marked as FAILED: ${reason}`);
  }
}
