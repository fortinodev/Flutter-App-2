# Hexagonal Architecture (Ports & Adapters)

> **Proyecto:** Sistema de Biblioteca con AWS CDK  
> **Patrón:** Hexagonal Architecture aplicado a Event-Driven DDD

---

## 🎯 **¿Qué es Hexagonal Architecture?**

**Objetivo:** Aislar la lógica de negocio (Domain) de los detalles de implementación (Infrastructure).

```
                     ┌─────────────────────────┐
   Primary Adapters  │                         │  Secondary Adapters
   (Driving/Input)   │    DOMAIN CORE         │  (Driven/Output)
                     │   (Business Logic)      │
┌──────────────┐     │                         │     ┌───────────────┐
│ Lambda       │────▶│  ┌─────────────────┐   │────▶│ DynamoDB      │
│ Handler      │     │  │ Use Cases       │   │     │ Repository    │
└──────────────┘     │  │ (Application)   │   │     └───────────────┘
                     │  └─────────────────┘   │
┌──────────────┐     │           ▲            │     ┌───────────────┐
│ API Gateway  │────▶│     ┌─────┴─────┐     │────▶│ EventBridge   │
└──────────────┘     │     │  Domain   │     │     │ Publisher     │
                     │     │   Model   │     │     └───────────────┘
┌──────────────┐     │     └───────────┘     │
│ EventBridge  │────▶│                        │     ┌───────────────┐
│ Event        │     │    Business Rules      │────▶│ External API  │
└──────────────┘     │    Pure Logic          │     └───────────────┘
                     │    No Dependencies     │
                     └─────────────────────────┘
          
          Primary Ports              Secondary Ports
          (Interfaces IN)            (Interfaces OUT)
```

---

## 📊 **Las 3 Capas**

### **1. Domain (Core/Hexágono Central)**

**Qué contiene:**
- **Entities & Aggregates:** Objetos con identidad (`Book`, `Loan`)
- **Value Objects:** Objetos sin identidad (`ISBN`, `Money`)
- **Domain Events:** Lo que pasó (`BookAddedEvent`)
- **Business Rules:** Validaciones y lógica (`BookRules`, `LoanRules`)

**Reglas estrictas:**
- ✅ NO puede importar nada de infrastructure
- ✅ NO puede conocer DynamoDB, Lambda, EventBridge
- ✅ Solo lógica de negocio pura
- ✅ Fácil de testear (sin mocks)

**Ubicación:** `domain/`

---

### **2. Application (Casos de Uso)**

**Qué contiene:**
- **Use Cases:** Orquestan el flujo (`AddBookUseCase`, `BorrowBookUseCase`)
- **Command Handlers:** Ejecutan comandos
- **Query Handlers:** Obtienen datos

**Reglas:**
- ✅ Define **Ports** (interfaces) para interactuar con infrastructure
- ✅ Depende del Domain
- ✅ NO depende de implementaciones concretas
- ✅ Usa Dependency Injection

**Ubicación:** `application/`

---

### **3. Infrastructure (Adapters)**

**Qué contiene:**
- **Primary Adapters (IN):** Reciben requests del exterior
  - Lambda Handlers
  - API Controllers
  - Event Listeners
  
- **Secondary Adapters (OUT):** Implementan ports para acceder a recursos externos
  - DynamoDB Repositories
  - EventBridge Publishers
  - External APIs

**Reglas:**
- ✅ Implementa las interfaces definidas en Application
- ✅ Conoce AWS SDK, frameworks, bases de datos
- ✅ Se puede reemplazar sin tocar Domain ni Application

**Ubicación:** `infrastructure/`

---

## 🔌 **Ports (Puertos)**

Los **Ports** son **interfaces** que definen contratos.

### **Primary Ports (Driving/Input)**

Definen **lo que el dominio puede hacer** (casos de uso):

```typescript
// application/ports/input/add-book.port.ts
export interface AddBookPort {
  execute(command: AddBookCommand): Promise<Book>;
}

export interface AddBookCommand {
  isbn: string;
  title: string;
  author: string;
  publishedYear: number;
  totalCopies: number;
}
```

### **Secondary Ports (Driven/Output)**

Definen **lo que el dominio necesita** del exterior:

```typescript
// application/ports/output/book-repository.port.ts
export interface BookRepositoryPort {
  save(book: Book): Promise<void>;
  findByIsbn(isbn: string): Promise<Book | null>;
  delete(isbn: string): Promise<void>;
}

// application/ports/output/event-publisher.port.ts
export interface EventPublisherPort {
  publish(event: DomainEvent): Promise<void>;
}
```

---

## 🔧 **Adapters (Adaptadores)**

Los **Adapters** son **implementaciones concretas** de los ports.

### **Primary Adapters (Lambda Handlers)**

```typescript
// infrastructure/adapters/primary/add-book.handler.ts
import { AddBookPort, AddBookCommand } from '../../../application/ports/input/add-book.port';
import { AddBookUseCase } from '../../../application/use-cases/add-book.use-case';
// Inyectamos dependencias
import { dynamoBookRepository } from '../secondary/dynamo-book.repository';
import { eventBridgePublisher } from '../secondary/eventbridge.publisher';

const addBookUseCase = new AddBookUseCase(
  dynamoBookRepository,
  eventBridgePublisher
);

export const handler = async (event: any) => {
  try {
    const bookData = event.body ? JSON.parse(event.body) : event;
    
    const command: AddBookCommand = {
      isbn: bookData.isbn,
      title: bookData.title,
      author: bookData.author,
      publishedYear: bookData.publishedYear,
      totalCopies: bookData.totalCopies,
    };
    
    const book = await addBookUseCase.execute(command);
    
    return {
      statusCode: 201,
      body: JSON.stringify({ message: 'Book added', book }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal error' }),
    };
  }
};
```

### **Secondary Adapters (DynamoDB Repository)**

```typescript
// infrastructure/adapters/secondary/dynamo-book.repository.ts
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { BookRepositoryPort } from '../../../application/ports/output/book-repository.port';
import { Book } from '../../../domain/book.aggregate';

export class DynamoBookRepository implements BookRepositoryPort {
  private dynamodb: DynamoDBDocumentClient;
  private tableName: string;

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

  async delete(isbn: string): Promise<void> {
    // Implementación...
  }
}

// Singleton instance
export const dynamoBookRepository = new DynamoBookRepository(
  process.env.TABLE_NAME!
);
```

---

## 🎭 **Use Case (Caso de Uso)**

El **Use Case** orquesta el flujo sin conocer detalles de implementación:

```typescript
// application/use-cases/add-book.use-case.ts
import { AddBookPort, AddBookCommand } from '../ports/input/add-book.port';
import { BookRepositoryPort } from '../ports/output/book-repository.port';
import { EventPublisherPort } from '../ports/output/event-publisher.port';
import { Book, BookRules } from '../../domain/book.aggregate';
import { BookAddedEvent } from '../../domain/events/book-events';

export class AddBookUseCase implements AddBookPort {
  constructor(
    private bookRepository: BookRepositoryPort,
    private eventPublisher: EventPublisherPort
  ) {}

  async execute(command: AddBookCommand): Promise<Book> {
    // 1. Validar con reglas de dominio
    const errors = BookRules.validateBook(command);
    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }

    // 2. Crear agregado
    const book: Book = {
      isbn: command.isbn,
      title: command.title,
      author: command.author,
      publishedYear: command.publishedYear,
      availableCopies: command.totalCopies,
      totalCopies: command.totalCopies,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 3. Persistir (usando port, no conoce DynamoDB)
    await this.bookRepository.save(book);

    // 4. Publicar evento de dominio (usando port, no conoce EventBridge)
    const event: BookAddedEvent = {
      eventType: 'BookAdded',
      timestamp: new Date().toISOString(),
      data: {
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        availableCopies: book.availableCopies,
      },
    };
    await this.eventPublisher.publish(event);

    // 5. Retornar resultado
    return book;
  }
}
```

---

## 📁 **Estructura de Carpetas**

### **Antes (Acoplado):**
```
contexts/
└── catalog/
    ├── domain/
    │   ├── book.aggregate.ts
    │   └── events/
    ├── infrastructure/
    │   ├── catalog-table.ts       ← CDK construct
    │   └── catalog-lambdas.ts     ← CDK construct
    └── handlers/
        ├── add-book.ts            ← ❌ Acoplado a AWS SDK
        ├── get-book.ts            ← ❌ Acoplado a AWS SDK
        └── update-book.ts         ← ❌ Acoplado a AWS SDK
```

### **Después (Hexagonal):**
```
contexts/
└── catalog/
    ├── domain/                            ← ⭐ Core (Sin dependencias)
    │   ├── book.aggregate.ts              ← Entity + Business Rules
    │   ├── value-objects/
    │   │   └── isbn.vo.ts                 ← Value Object
    │   └── events/
    │       └── book-events.ts             ← Domain Events
    │
    ├── application/                       ← ⭐ Use Cases + Ports
    │   ├── ports/
    │   │   ├── input/                     ← Primary Ports (Commands/Queries)
    │   │   │   ├── add-book.port.ts
    │   │   │   ├── get-book.port.ts
    │   │   │   └── update-book.port.ts
    │   │   └── output/                    ← Secondary Ports (Dependencies)
    │   │       ├── book-repository.port.ts
    │   │       └── event-publisher.port.ts
    │   └── use-cases/
    │       ├── add-book.use-case.ts       ← Business Logic
    │       ├── get-book.use-case.ts
    │       └── update-book.use-case.ts
    │
    └── infrastructure/                    ← ⭐ Adapters (AWS Specific)
        ├── cdk/                           ← CDK Constructs
        │   ├── catalog-context.ts
        │   ├── catalog-table.ts
        │   └── catalog-lambdas.ts
        └── adapters/
            ├── primary/                   ← Lambda Handlers
            │   ├── add-book.handler.ts
            │   ├── get-book.handler.ts
            │   └── update-book.handler.ts
            └── secondary/                 ← Infrastructure Implementations
                ├── dynamo-book.repository.ts
                └── eventbridge-publisher.ts
```

---

## ✅ **Beneficios**

| Aspecto | Sin Hexagonal | Con Hexagonal |
|---------|---------------|---------------|
| **Testing** | Necesitas mocks de AWS SDK | Mocks simples de interfaces |
| **Cambio de DB** | Modificar todos los handlers | Cambiar solo el adapter |
| **Lógica de negocio** | Mezclada con infra | Pura y aislada |
| **Reusabilidad** | Código AWS-specific | Use cases reutilizables |
| **Mantenibilidad** | Alta complejidad | Separación clara |
| **Testeo unitario** | Difícil | Fácil |

---

## 🎯 **Flujo Completo (AddBook)**

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. PRIMARY ADAPTER (Lambda Handler)                             │
│    infrastructure/adapters/primary/add-book.handler.ts           │
│    - Recibe event de Lambda                                      │
│    - Parsea JSON                                                 │
│    - Crea Command                                                │
│    - Invoca Use Case                                             │
└───────────────────────┬──────────────────────────────────────────┘
                        ↓
┌──────────────────────────────────────────────────────────────────┐
│ 2. USE CASE (Application Logic)                                 │
│    application/use-cases/add-book.use-case.ts                    │
│    - Valida con BookRules (domain)                               │
│    - Crea Book aggregate (domain)                                │
│    - Llama a BookRepository port (interface)                     │
│    - Llama a EventPublisher port (interface)                     │
└─────────────┬────────────────────────────────────┬───────────────┘
              ↓                                    ↓
┌─────────────────────────────┐    ┌─────────────────────────────┐
│ 3a. SECONDARY ADAPTER       │    │ 3b. SECONDARY ADAPTER       │
│     (DynamoDB Repository)   │    │     (EventBridge Publisher) │
│                             │    │                             │
│ dynamo-book.repository.ts   │    │ eventbridge-publisher.ts    │
│ - Implementa port           │    │ - Implementa port           │
│ - Usa AWS SDK DynamoDB      │    │ - Usa AWS SDK EventBridge   │
│ - PutCommand                │    │ - PutEventsCommand          │
└─────────────────────────────┘    └─────────────────────────────┘
```

---

## 🧪 **Testing con Hexagonal**

### **Sin Hexagonal (Difícil):**
```typescript
// ❌ Necesitas mockear AWS SDK completo
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const dynamoMock = mockClient(DynamoDBDocumentClient);

test('add book', async () => {
  dynamoMock.on(PutCommand).resolves({});
  // Complejo y frágil
});
```

### **Con Hexagonal (Fácil):**
```typescript
// ✅ Mock simple de interface
class InMemoryBookRepository implements BookRepositoryPort {
  private books: Book[] = [];
  
  async save(book: Book): Promise<void> {
    this.books.push(book);
  }
  
  async findByIsbn(isbn: string): Promise<Book | null> {
    return this.books.find(b => b.isbn === isbn) || null;
  }
}

test('add book use case', async () => {
  const repo = new InMemoryBookRepository();
  const publisher = new FakeEventPublisher();
  const useCase = new AddBookUseCase(repo, publisher);
  
  const book = await useCase.execute({
    isbn: '123',
    title: 'Test',
    author: 'Author',
    publishedYear: 2024,
    totalCopies: 5,
  });
  
  expect(book.isbn).toBe('123');
  expect(publisher.events).toHaveLength(1);
});
```

---

## 📏 **Reglas de Dependencia**

```
Domain <──────── Application <──────── Infrastructure
  ↑                  ↑                      │
  │                  │                      │
  │                  └──────────────────────┘
  │                  Dependency Injection
  └─────────────────────────────────────────
        Nunca depende de capas externas
```

**Regla de Oro:** Las dependencias apuntan **hacia adentro**.

- ✅ Infrastructure → Application → Domain
- ❌ Domain → Infrastructure (PROHIBIDO)

---

## 🎓 **Resumen**

| Concepto | Definición | Ubicación |
|----------|------------|-----------|
| **Domain** | Lógica de negocio pura | `domain/` |
| **Application** | Casos de uso + ports | `application/` |
| **Infrastructure** | AWS SDK, CDK, handlers | `infrastructure/` |
| **Primary Port** | Interface de caso de uso | `application/ports/input/` |
| **Secondary Port** | Interface de dependencia | `application/ports/output/` |
| **Primary Adapter** | Lambda handler | `infrastructure/adapters/primary/` |
| **Secondary Adapter** | DynamoDB repo, EventBridge | `infrastructure/adapters/secondary/` |
| **Use Case** | Orquesta el flujo | `application/use-cases/` |

---

## 🔄 **Próximo Paso**

Vamos a refactorizar **Catalog Context** completo con Hexagonal Architecture.

