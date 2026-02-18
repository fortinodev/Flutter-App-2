// Secondary Adapter: Implementación de BookRepositoryPort usando DynamoDB
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { BookRepositoryPort } from '../../../application/ports/output/book-repository.port';
import { Book } from '../../../domain/book.aggregate';

export class DynamoBookRepository implements BookRepositoryPort {
  private readonly dynamodb: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
    this.tableName = tableName;
  }

  async save(book: Book): Promise<void> {
    await this.dynamodb.send(
      new PutCommand({
        TableName: this.tableName,
        Item: book,
      })
    );
  }

  async findByIsbn(isbn: string): Promise<Book | null> {
    const result = await this.dynamodb.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { isbn },
      })
    );
    return result.Item ? (result.Item as Book) : null;
  }

  async findAll(): Promise<Book[]> {
    const { ScanCommand } = await import('@aws-sdk/lib-dynamodb');
    const result = await this.dynamodb.send(
      new ScanCommand({
        TableName: this.tableName,
      })
    );
    return (result.Items || []) as Book[];
  }

  async update(isbn: string, updates: Partial<Book>): Promise<Book> {
    // Primero obtener el libro actual
    const existingBook = await this.findByIsbn(isbn);
    if (!existingBook) {
      throw new Error(`Book with ISBN ${isbn} not found`);
    }

    // Construir UpdateExpression dinámicamente
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'isbn') {
        updateExpressions.push(`#${key} = :${key}`);
        expressionAttributeNames[`#${key}`] = key;
        expressionAttributeValues[`:${key}`] = value;
      }
    });

    if (updateExpressions.length === 0) {
      return existingBook; // No hay cambios
    }

    const result = await this.dynamodb.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { isbn },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      })
    );

    return result.Attributes as Book;
  }

  async delete(isbn: string): Promise<void> {
    await this.dynamodb.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { isbn },
      })
    );
  }
}
