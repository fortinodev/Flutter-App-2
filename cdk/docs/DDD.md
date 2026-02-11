# DDD Ligero para Cloud - Guía de Referencia Rápida

> **Proyecto:** Sistema de Biblioteca con AWS CDK  
> **Bounded Contexts:** Catalog y Lending  
> **Arquitectura:** Event-Driven con EventBridge

---

## 📚 **Los 4 Conceptos Fundamentales**

### **1. Bounded Context (Contexto Delimitado)**

**Qué es:** Una frontera clara que delimita un modelo de dominio específico. Cada bounded context es independiente, con sus propias reglas, lenguaje e infraestructura.

**En cloud:** Cada bounded context puede ser un Stack CDK, un microservicio, o un conjunto de recursos AWS independiente (tablas, lambdas, APIs).

**En este proyecto:**
```
contexts/
├── catalog/     ← Bounded Context 1: Gestión del catálogo de libros
│   ├── domain/
│   ├── infrastructure/
│   └── handlers/
└── lending/     ← Bounded Context 2: Gestión de préstamos
    ├── domain/
    ├── infrastructure/
    └── handlers/
```

**Ejemplo práctico:**
- **Catalog:** Tabla `Library-Catalog-Books`, Lambdas `Catalog-*`
- **Lending:** Tabla `Library-Lending-Loans`, Lambdas `Lending-*`
- **Comunicación:** A través de EventBridge (no directa)

**Dónde verlo:**
- `lib/contexts/catalog/catalog-context.ts`
- `lib/contexts/lending/lending-context.ts`

---

### **2. Aggregate (Agregado)**

**Qué es:** Un grupo de objetos de dominio que se tratan como una **única unidad de consistencia transaccional**. Tiene un Aggregate Root que controla el acceso y valida las reglas de negocio.

**IMPORTANTE:** Es un **concepto lógico de dominio**, no de base de datos. El Aggregate define qué datos deben cambiar juntos de forma atómica.

**En este proyecto:**

**Aggregate: Book**
```typescript
// lib/contexts/catalog/domain/book.aggregate.ts
interface Book {  // ← Aggregate Root
  isbn: string;   // ← Identidad
  title: string;
  availableCopies: number;  // ← Estos campos cambian juntos
  totalCopies: number;      // ← Consistencia garantizada
}

class BookRules {
  // Valida que availableCopies ≤ totalCopies
  static validateBook(book: Book): string[]
}
```

**Aggregate: Loan**
```typescript
// lib/contexts/lending/domain/loan.aggregate.ts
interface Loan {  // ← Aggregate Root
  loanId: string;
  isbn: string;         // ← Referencia externa (no parte del aggregate)
  borrowerId: string;   // ← Referencia externa
  status: 'BORROWED' | 'RETURNED' | 'OVERDUE';
}

class LoanRules {
  // Reglas: max 5 libros, no prestar si hay overdue
  static canBorrow(activeLoans: Loan[]): string[]
}
```

**Dónde verlo:**
- `lib/contexts/catalog/domain/book.aggregate.ts`
- `lib/contexts/lending/domain/loan.aggregate.ts`

---

### **3. Domain Event (Evento de Dominio)**

**Qué es:** Algo significativo que **pasó** en el dominio y que otros contextos pueden necesitar saber. Es el corazón del desacoplamiento en arquitecturas event-driven.

**Regla de oro:** El nombre del evento describe la acción en lenguaje del negocio, pero los datos pertenecen al Aggregate del contexto que lo emite.

**En este proyecto:**

**Eventos de Catalog:**
```typescript
// lib/contexts/catalog/domain/events/book-events.ts
interface BookAddedEvent {
  eventType: 'BookAdded';
  timestamp: string;
  data: {
    isbn: string;
    title: string;
    availableCopies: number;
  }
}
```

**Eventos de Lending:**
```typescript
// lib/contexts/lending/domain/events/loan-events.ts
interface BookBorrowedEvent {
  eventType: 'BookBorrowed';
  timestamp: string;
  data: {
    loanId: string;
    isbn: string;
    borrowerId: string;
  }
}
```

**Flujo completo:**
```
1. Catalog Lambda agrega libro
   ↓
2. Publica BookAddedEvent a EventBridge
   ↓
3. EventBridge Rule detecta el evento
   ↓
4. Lending Lambda (on-book-added-handler) reacciona
```

**Dónde verlo:**
- Publicación: `lib/contexts/catalog/handlers/add-book.ts` (línea ~43)
- Suscripción: `lib/contexts/lending/infrastructure/lending-event-rules.ts`
- Handler: `lib/contexts/lending/handlers/on-book-added-handler.ts`

---

### **4. Ubiquitous Language (Lenguaje Ubicuo)**

**Qué es:** Un lenguaje común entre developers y expertos del dominio. Los mismos términos en código, base de datos, eventos y conversaciones.

**Incluye:**
- ✅ **Nombres:** `Loan`, `Borrower`, `ISBN` (no `User`, `Book_Id`)
- ✅ **Conceptos:** "Prestar un libro" (no "Crear transacción")
- ✅ **Reglas:** "Máximo 5 libros activos" (todos usan las mismas palabras)
- ✅ **Estados:** `BORROWED`, `RETURNED`, `OVERDUE` (no `status=1`, `status=2`)

**Ejemplo correcto:**
```typescript
// ✅ Usa el lenguaje del negocio
class LoanRules {
  static canBorrow(activeLoans: Loan[]): boolean {
    return activeLoans.length < MAX_ACTIVE_LOANS;
  }
}
```

**Ejemplo incorrecto:**
```typescript
// ❌ Lenguaje técnico
class TransactionValidator {
  static isValid(records: Record[]): boolean {
    return records.length < 5;
  }
}
```

**Dónde verlo:**
- Nombres de tablas: `Library-Catalog-Books`, `Library-Lending-Loans`
- Nombres de funciones: `Lending-Borrow-Book`, `Catalog-AddBook`
- Event Sources: `library.catalog`, `library.lending`

---

## 🏗️ **Estructura del Proyecto**

```
cdk/lib/
├── shared/
│   └── event-bus.ts              ← EventBridge compartido
│
├── contexts/
│   ├── catalog/                  ← Bounded Context: Catalog
│   │   ├── catalog-context.ts    ← Orchestrator del contexto
│   │   ├── domain/
│   │   │   ├── book.aggregate.ts      ← Aggregate: Book
│   │   │   └── events/
│   │   │       └── book-events.ts     ← Domain Events
│   │   ├── infrastructure/
│   │   │   ├── catalog-table.ts       ← DynamoDB Table
│   │   │   └── catalog-lambdas.ts     ← Lambdas
│   │   └── handlers/
│   │       ├── add-book.ts            ← Publica eventos
│   │       ├── get-book.ts
│   │       └── update-book.ts
│   │
│   └── lending/                  ← Bounded Context: Lending
│       ├── lending-context.ts    ← Orchestrator del contexto
│       ├── domain/
│       │   ├── loan.aggregate.ts      ← Aggregate: Loan
│       │   └── events/
│       │       └── loan-events.ts     ← Domain Events
│       ├── infrastructure/
│       │   ├── lending-table.ts       ← DynamoDB Table
│       │   ├── lending-lambdas.ts     ← Lambdas
│       │   └── lending-event-rules.ts ← EventBridge Rules
│       └── handlers/
│           ├── borrow-book.ts
│           ├── return-book.ts
│           ├── get-active-loans-by-borrower.ts
│           └── on-book-added-handler.ts ← Escucha eventos
│
└── cdk-stack.ts                  ← Stack principal
```

---

## 🔄 **Flujo de Arquitectura Event-Driven**

```
┌──────────────────────────────────────────────────────┐
│  CATALOG CONTEXT                                     │
│                                                      │
│  AddBook Lambda                                      │
│    ↓ Guarda en DynamoDB                             │
│    ↓ Publica BookAddedEvent                         │
└──────┼───────────────────────────────────────────────┘
       │
       ↓ EventBridge
       │
┌──────┼───────────────────────────────────────────────┐
│      ↓                                               │
│  EventBridge Rule                                    │
│    Source: library.catalog                           │
│    DetailType: BookAdded                            │
│      ↓                                               │
└──────┼───────────────────────────────────────────────┘
       │
       ↓ Lambda Target
       │
┌──────┼───────────────────────────────────────────────┐
│      ↓  LENDING CONTEXT                              │
│                                                      │
│  OnBookAdded Handler                                 │
│    ↓ Reacciona al evento                            │
│    ↓ (Logging, Analytics, Notificaciones)           │
└──────────────────────────────────────────────────────┘
```

**Clave:** Los contextos NO se conocen entre sí. Solo el EventBus los conecta.

---

## 📋 **Checklist de Implementación**

- [x] **Bounded Context:** Separado en carpetas independientes
- [x] **Aggregate:** Definido con interface + reglas de negocio
- [x] **Domain Events:** Definidos en `domain/events/`
- [x] **Event Publishing:** Lambdas publican a EventBridge
- [x] **Event Subscription:** Rules + Handlers reaccionan a eventos
- [x] **Ubiquitous Language:** Nombres consistentes en todo el código
- [x] **Desacoplamiento:** Contextos independientes comunicados por eventos

---

## 🚀 **Comandos Útiles**

```bash
# Compilar
npm run build

# Sintetizar CloudFormation
npx cdk synth

# Deploy
npx cdk deploy

# Ver diferencias antes de deploy
npx cdk diff

# Destruir stack
npx cdk destroy
```

---

## 💡 **Lecciones Aprendidas**

1. **Aggregate ≠ Repository:** El Aggregate es el modelo + reglas, no la forma de acceso a datos
2. **Domain Events desacoplan:** Los contextos no necesitan conocerse directamente
3. **UpdateCommand necesita GetCommand primero:** Siempre leer antes de actualizar
4. **GSI usa IndexName:** No confundir el nombre del índice con el valor de la key
5. **Status lo controla el servidor:** El cliente no debe determinar el estado de un Aggregate
6. **EventBridge Rules son el pegamento:** Conectan producers con consumers

---

**Última actualización:** Febrero 2026

---

## 🔄 **Conceptos Avanzados de Event-Driven Architecture**

### **1. Event vs Command**

**¿Qué es la diferencia?**

- **Command (Comando):** "Haz esto" - Imperativo, puede fallar
- **Event (Evento):** "Esto pasó" - Pasado, no puede fallar (ya ocurrió)

```typescript
// ❌ COMMAND (imperativo)
interface AddBookCommand {
  action: "ADD_BOOK";  // Orden
}

// ✅ EVENT (pasado)
interface BookAddedEvent {
  eventType: "BookAdded";  // Hecho
}
```

**En este proyecto:** Usamos Events correctamente (`BookAdded`, `BookBorrowed`, `BookReturned`)

---

### **2. Event Carried State Transfer**

Estrategias de cuánta información llevar en un evento:

| Estrategia | Descripción | Pros | Contras |
|------------|-------------|------|---------|
| **Notification** | Solo ID | Desacoplamiento total | Más queries, latencia |
| **State Transfer** ⭐ | Info suficiente | Balance perfecto | Poco acoplamiento |
| **Event Sourcing** | Todo el estado | Cero queries | Eventos grandes |

**En este proyecto:** State Transfer - llevamos isbn, title, author, availableCopies

---

### **3. Eventual Consistency**

En arquitecturas distribuidas, los datos NO son consistentes inmediatamente, pero **eventualmente lo serán**.

```
t=0:    Catalog agrega libro → Solo Catalog lo sabe
t=100ms: EventBridge recibe evento
t=200ms: Lending recibe evento → Ahora Lending lo sabe
```

**Implicación:** La UI debe mostrar mensajes apropiados ("Procesando...", "Disponible en breve")

---

### **4. Idempotency (Idempotencia)**

Ejecutar la misma operación múltiples veces produce el mismo resultado que ejecutarla una sola vez.

**¿Por qué?** EventBridge garantiza at-least-once delivery - puede entregar el mismo evento múltiples veces.

**Implementación en este proyecto:**
- Tabla `Library-Lending-EventsProcessed` trackea eventos procesados
- Handler verifica si ya procesó el evento antes de ejecutar
- Usa `ConditionExpression` en DynamoDB para garantizar unicidad

**Dónde verlo:**
- Tabla: `lib/contexts/lending/infrastructure/lending-event-tracking-table.ts`
- Handler: `lib/contexts/lending/handlers/on-book-added-handler.ts`

---

### **5. At-least-once Delivery**

EventBridge garantiza que el evento se entregará **al menos una vez** (puede ser más).

| Garantía | Descripción | AWS Default |
|----------|-------------|-------------|
| **At-most-once** | Envía 1 vez | ❌ |
| **At-least-once** ⭐ | Reintenta hasta confirmar | ✅ |
| **Exactly-once** | Transacciones distribuidas | ❌ (muy costoso) |

**¿Quién reintenta?** EventBridge automáticamente con backoff exponencial (hasta 24 horas, 185 intentos).

**Solución:** Idempotencia (concepto #4)

---

## 🎯 **Idempotencia en Producers vs Consumers**

### **¿Todas las Lambdas necesitan idempotencia?**

¡Excelente pregunta! La respuesta es: **Depende de su rol**.

### **Dos Capas de Idempotencia**

```
Cliente → [Producer Lambda] → EventBridge → [Consumer Lambda]
          ↑                                   ↑
     Idempotencia Tipo 1              Idempotencia Tipo 2
```

---

### **Tipo 1: Idempotencia en Event Producers (Publicadores)**

**¿Quiénes son?** Lambdas que reciben requests del cliente y publican eventos:
- `add-book.ts` - Crea libro y publica `BookAddedEvent`
- `update-book.ts` - Actualiza libro y publica `BookUpdatedEvent`
- `borrow-book.ts` - Crea préstamo y publica `BookBorrowedEvent`
- `return-book.ts` - Actualiza préstamo y publica `BookReturnedEvent`

**¿Por qué necesitan idempotencia?**
Proteger contra **retries del cliente**:
- Usuario hace doble clic en botón "Agregar Libro"
- Network timeout → cliente reintenta automáticamente
- API Gateway reintenta la invocación

**¿Qué podría pasar sin idempotencia?**
```
Request 1: add-book → Crea Book#123 → Publica BookAddedEvent
Request 2: add-book (mismo ISBN) → ¿Crea Book#123 otra vez? ❌
```

**Implementación común:**
```typescript
// Cliente envía idempotency key (request ID)
interface AddBookRequest {
  requestId: string;  // UUID generado por cliente
  isbn: string;
  title: string;
}

// Lambda verifica si ya procesó este requestId
const alreadyProcessed = await checkRequestTable(requestId);
if (alreadyProcessed) {
  return alreadyProcessed.result; // Respuesta guardada
}

// Primera vez: procesar y guardar resultado
const result = await createBook(...);
await saveRequestResult(requestId, result);
```

**¿Dónde se trackea?**
Tabla separada por operación: `Library-Catalog-Requests` o `Library-Lending-Requests`

---

### **Tipo 2: Idempotencia en Event Consumers (Suscriptores)**

**¿Quiénes son?** Lambdas que reaccionan a eventos de EventBridge:
- `on-book-added-handler.ts` - Escucha `BookAddedEvent`
- Futuros: `on-book-borrowed-handler.ts`, `on-book-returned-handler.ts`

**¿Por qué necesitan idempotencia?**
Proteger contra **at-least-once delivery de EventBridge**:
- EventBridge puede entregar el mismo evento múltiples veces
- EventBridge reintenta automáticamente si Lambda falla
- Fallos de red pueden causar duplicación

**¿Qué podría pasar sin idempotencia?**
```
EventBridge entrega BookAddedEvent#1 dos veces
Handler procesa 2 veces → Efectos duplicados ❌
```

**Implementación (ya implementada en este proyecto):**
```typescript
// on-book-added-handler.ts
const eventId = `${event.id}-${eventType}-${isbn}`;

// Intenta insertar en tabla tracking
await dynamodb.send(new PutCommand({
  TableName: TRACKING_TABLE,
  Item: { eventId, processedAt: ... },
  ConditionExpression: 'attribute_not_exists(eventId)', // Solo si NO existe
}));

// Si ya existe → lanza ConditionalCheckFailedException → skip
// Si no existe → procesa evento
```

**¿Dónde se trackea?**
Tabla por contexto: `Library-Lending-EventsProcessed` (cada contexto la suya)

---

### **Comparación**

| Aspecto | Producer Idempotency | Consumer Idempotency |
|---------|---------------------|---------------------|
| **Protege contra** | Retries del cliente | At-least-once delivery |
| **Tracking Key** | `requestId` (cliente) | `eventId` (EventBridge) |
| **Tabla** | `Requests` table | `EventsProcessed` table |
| **Scope** | Por operación | Por contexto |
| **En este proyecto** | ❌ No implementado | ✅ Implementado |
| **Prioridad** | Media (APIs públicas) | Alta (Event-Driven) |

---

### **¿Cuál implementamos?**

En este proyecto:
- ✅ **Consumer Idempotency** - Implementada en `on-book-added-handler.ts`
- ❌ **Producer Idempotency** - No implementada (las lambdas `add-book`, `borrow-book`, etc.)

**¿Por qué solo Consumer?**
Porque el problema más crítico en Event-Driven es **at-least-once delivery**. Los producers pueden esperar.

**¿Debería agregar Producer Idempotency?**
Sí, en producción real. Pero es un concepto separado con distinta implementación.

---

### **Resumen Visual**

```
┌──────────────────────────────────────────────────────────┐
│  Capa 1: Producer Idempotency                            │
│  Cliente → Lambda → DynamoDB + EventBridge               │
│  Problema: Usuario reintenta, red falla                  │
│  Solución: Request ID del cliente + tabla Requests       │
└──────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────┐
│  Capa 2: Consumer Idempotency                            │
│  EventBridge → Lambda → Procesar evento                  │
│  Problema: At-least-once delivery                        │
│  Solución: Event ID + tabla EventsProcessed              │
└──────────────────────────────────────────────────────────┘
```

**Ambas son necesarias en producción, pero por razones diferentes.**

---

## 📊 **Cumplimiento de Conceptos**

| Concepto | Implementado | Dónde verlo |
|----------|--------------|-------------|
| **Bounded Context** | ✅ | `lib/contexts/catalog/`, `lib/contexts/lending/` |
| **Aggregate** | ✅ | `domain/book.aggregate.ts`, `domain/loan.aggregate.ts` |
| **Domain Event** | ✅ | `domain/events/book-events.ts`, `domain/events/loan-events.ts` |
| **Ubiquitous Language** | ✅ | Nombres consistentes en toda la arquitectura |
| **Event vs Command** | ✅ | Usamos eventos en pasado |
| **Event Carried State** | ✅ | Balance de información en eventos |
| **Eventual Consistency** | ✅ | Arquitectura asíncrona |
| **Consumer Idempotency** | ✅ | `lending-event-tracking-table.ts` + `on-book-added-handler.ts` |
| **Producer Idempotency** | ❌ | No implementado (futuro: request tracking en producers) |
| **At-least-once** | ✅ | EventBridge default |

---

**Última actualización:** Febrero 2026


Para asegurarte de que el contrato del evento no cambie accidentalmente entre contexts necesitas:

Separar el Domain Model del Event Contract

Tratar el evento como un contrato público inmutable

Versionar eventos cuando cambien

No reutilizar el Aggregate como evento