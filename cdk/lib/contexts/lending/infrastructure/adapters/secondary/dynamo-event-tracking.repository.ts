// Secondary Adapter: Implementación de EventTrackingRepositoryPort para idempotencia
import { DynamoDBClient } from  '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { EventTrackingRepositoryPort, ProcessedEvent } from '../../../application/ports/output/event-tracking-repository.port';

export class DynamoEventTrackingRepository implements EventTrackingRepositoryPort {
  private readonly dynamodb: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
    this.tableName = tableName;
  }

  async markAsProcessed(eventId: string, consumerName: string): Promise<void> {
    const processedEvent: ProcessedEvent = {
      eventId,
      consumerName,
      processedAt: new Date().toISOString(),
    };

    await this.dynamodb.send(
      new PutCommand({
        TableName: this.tableName,
        Item: processedEvent,
        // Condition para evitar sobrescribir (idempotencia estricta)
        ConditionExpression: 'attribute_not_exists(eventId)',
      })
    );
  }

  async isAlreadyProcessed(eventId: string, consumerName: string): Promise<boolean> {
    const result = await this.dynamodb.send(
      new GetCommand({
        TableName: this.tableName,
        Key: {
          eventId,
          consumerName,
        },
      })
    );

    return !!result.Item;
  }
}
