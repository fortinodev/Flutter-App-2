# Saga Pattern - Transacciones Distribuidas en Event-Driven Architecture

## ❌ El problema: No hay transacciones ACID distribuidas

En sistemas monolíticos:
```typescript
// ✅ Todo o nada (ACID transaction)
BEGIN TRANSACTION
  INSERT INTO orders (id, user_id, total) VALUES (...)
  UPDATE inventory SET quantity = quantity - 1 WHERE product_id = ...
  INSERT INTO payments (order_id, amount) VALUES (...)
COMMIT
```

En sistemas distribuidos (Event-Driven):
```typescript
// ❌ NO PUEDES hacer esto:
BEGIN DISTRIBUTED TRANSACTION
  await catalogService.reserveBook(isbn)      // Servicio 1
  await lendingService.createLoan(borrowerId) // Servicio 2
  await notificationService.sendEmail(email)  // Servicio 3
COMMIT
```

**¿Por qué no funciona?**
- Cada servicio tiene su propia base de datos
- No hay coordinador de transacciones globales
- Partición de red puede dejar sistema en estado inconsistente
- CAP Theorem: En distributed systems, eliges 2 de 3 (Consistency, Availability, Partition tolerance)

---

## ✅ La solución: Saga Pattern

**Definición:** Una secuencia de transacciones locales coordinadas por eventos o un orquestador. Si una transacción falla, se ejecutan **compensating transactions** para deshacer cambios anteriores.

### Saga = Transacción Larga = Secuencia de Transacciones Locales

```
Transacción Distribuida (Saga)
├── T1: CatalogService.reserveBook()       → Success
├── T2: LendingService.createLoan()        → Success  
├── T3: NotificationService.sendEmail()    → FAIL ❌
└── Compensate: T2', T1' (deshacer en orden inverso)
    ├── C2: LendingService.rollbackLoan()
    └── C1: CatalogService.releaseReservation()
```

---

## 🎭 1. Choreography Saga (Event-Driven, Descentralizado)

**Idea:** Cada servicio publica eventos y reacciona a eventos de otros servicios. No hay coordinador central.

### Ejemplo: Proceso de Préstamo de Libro

```typescript
// PASO 1: User request → BorrowBook Command
BorrowBookHandler → BorrowBookUseCase.execute()
  ├── Validate LoanRules.canBorrow() (max 5 loans)
  ├── Create Loan (state: PENDING_RESERVATION)
  ├── Save to DB
  └── Publish BookReservationRequested event 📤

// PASO 2: Catalog reacciona
OnBookReservationRequested Handler (Catalog context)
  ├── Check if book available (availableCopies > 0)
  ├── If YES:
  │   ├── Decrement availableCopies
  │   └── Publish BookReserved event 📤 { loanId, isbn, reservedUntil }
  └── If NO:
      └── Publish BookReservationFailed event 📤 { loanId, reason }

// PASO 3: Lending reacciona (Success path)
OnBookReserved Handler (Lending context)
  ├── Get Loan by loanId
  ├── Update status: PENDING_RESERVATION → BORROWED
  ├── Set borrowedAt timestamp
  └── Publish BookBorrowed event 📤

// PASO 3 ALT: Lending reacciona (Failure path - COMPENSATING ACTION)
OnBookReservationFailed Handler (Lending context)
  ├── Get Loan by loanId
  ├── Update status: PENDING_RESERVATION → RESERVATION_FAILED
  ├── Set failureReason
  └── NO publish BookBorrowed (saga terminó con fallo)
```

### Ventajas de Choreography:
- ✅ **Alto desacoplamiento**: Servicios no se conocen entre sí
- ✅ **Sin single point of failure**: No hay coordinador central
- ✅ **Escalabilidad**: Cada servicio escala independientemente
- ✅ **Flexibilidad**: Fácil agregar nuevos participantes (solo escuchan eventos)

### Desventajas:
- ❌ **Difícil seguir el flujo**: Lógica distribuida en múltiples servicios
- ❌ **Debugging complejo**: Hay que revisar logs de varios servicios
- ❌ **No hay visibilidad global**: No sabes en qué estado está la saga sin revisar todos los servicios

---

## 🎬 2. Orchestration Saga (Command-Driven, Centralizado)

**Idea:** Un **Saga Orchestrator** coordina todos los pasos de la transacción distribuida.

### Ejemplo: Mismo proceso pero orquestado

```typescript
// PASO 1: User request → BorrowBookSagaOrchestrator
BorrowBookSagaOrchestrator.start({ userId, isbn, dueDate })
  ├── State: NEW
  ├── Execute Step 1: CatalogService.reserveBook(isbn)
  │   ├── If SUCCESS → State: BOOK_RESERVED
  │   └── If FAIL → State: FAILED, END saga
  │
  ├── Execute Step 2: LendingService.createLoan(userId, isbn)
  │   ├── If SUCCESS → State: LOAN_CREATED
  │   └── If FAIL → Compensate:
  │       ├── CatalogService.cancelReservation(isbn)
  │       └── State: COMPENSATED, END saga
  │
  ├── Execute Step 3: NotificationService.sendEmail(userId)
  │   ├── If SUCCESS → State: COMPLETED ✅
  │   └── If FAIL → Compensate:
  │       ├── LendingService.cancelLoan(loanId)
  │       ├── CatalogService.cancelReservation(isbn)
  │       └── State: COMPENSATED, END saga
  │
  └── Save saga state in SagaStateTable (DynamoDB)
```

### Implementación con State Machine:

```typescript
// Orchestrator mantiene estado de la saga
interface BorrowBookSagaState {
  sagaId: string;
  userId: string;
  isbn: string;
  status: 'NEW' | 'BOOK_RESERVED' | 'LOAN_CREATED' | 'COMPLETED' | 'COMPENSATING' | 'COMPENSATED' | 'FAILED';
  currentStep: number;
  reservationId?: string;
  loanId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

class BorrowBookSagaOrchestrator {
  async start(command: BorrowBookCommand): Promise<SagaResult> {
    const saga: BorrowBookSagaState = {
      sagaId: uuid(),
      userId: command.userId,
      isbn: command.isbn,
      status: 'NEW',
      currentStep: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await this.saveSaga(saga);

    try {
      // STEP 1: Reserve book
      saga.currentStep = 1;
      const reservation = await this.catalogService.reserveBook(saga.isbn);
      saga.reservationId = reservation.id;
      saga.status = 'BOOK_RESERVED';
      await this.saveSaga(saga);

      // STEP 2: Create loan
      saga.currentStep = 2;
      const loan = await this.lendingService.createLoan({
        userId: saga.userId,
        isbn: saga.isbn,
        reservationId: saga.reservationId
      });
      saga.loanId = loan.id;
      saga.status = 'LOAN_CREATED';
      await this.saveSaga(saga);

      // STEP 3: Send notification (optional, failure doesn't rollback)
      saga.currentStep = 3;
      await this.notificationService.sendEmail({
        userId: saga.userId,
        loanId: saga.loanId
      });
      saga.status = 'COMPLETED';
      await this.saveSaga(saga);

      return { success: true, sagaId: saga.sagaId };

    } catch (error) {
      // COMPENSATE (rollback in reverse order)
      saga.status = 'COMPENSATING';
      saga.error = error.message;
      await this.saveSaga(saga);

      await this.compensate(saga);

      saga.status = 'COMPENSATED';
      await this.saveSaga(saga);

      return { success: false, error: error.message };
    }
  }

  private async compensate(saga: BorrowBookSagaState) {
    // Compensate in REVERSE order
    if (saga.currentStep >= 2 && saga.loanId) {
      // Cancel loan
      await this.lendingService.cancelLoan(saga.loanId);
    }
    
    if (saga.currentStep >= 1 && saga.reservationId) {
      // Release reservation
      await this.catalogService.cancelReservation(saga.reservationId);
    }
  }
}
```

### Ventajas de Orchestration:
- ✅ **Visibilidad clara**: Toda la lógica en un solo lugar
- ✅ **Fácil debugging**: Solo revisa el orchestrator
- ✅ **Control explícito**: Defines exactamente el orden de pasos
- ✅ **Timeout management**: Orchestrator puede implementar timeouts

### Desventajas:
- ❌ **Acoplamiento alto**: Orchestrator conoce todos los servicios
- ❌ **Single point of failure**: Si orchestrator cae, sagas fallan
- ❌ **Menos escalable**: Orchestrator puede ser cuello de botella

---

## 🔄 Compensating Actions (Transacciones Compensatorias)

**Principio clave:** En distributed systems NO puedes hacer rollback (no hay ACID global). En lugar de eso, ejecutas **acciones compensatorias** que DESHACEN el efecto de transacciones anteriores.

### ⚠️ Compensating Action ≠ Rollback

```typescript
// ❌ NO PUEDES (no hay rollback en sistemas distribuidos)
ROLLBACK DISTRIBUTED TRANSACTION

// ✅ SÍ PUEDES (compensating action)
// Si ya decrementaste availableCopies, ahora incrementa
await catalogService.incrementAvailableCopies(isbn)

// Si ya creaste un Loan, ahora marca como CANCELLED
await lendingService.cancelLoan(loanId)
```

### Tipos de Compensación:

#### 1. **Semantic Compensation** (Compensación Semántica)
Deshace el EFECTO de la operación, no la operación misma.

```typescript
// Operación original
await inventoryService.decrementStock(productId, quantity)
// Estado: stock = 100 → 95

// Compensating action
await inventoryService.incrementStock(productId, quantity)
// Estado: stock = 95 → 100
```

#### 2. **Logical Compensation** (Compensación Lógica)
Marca entidad como cancelada/revertida en lugar de eliminarla.

```typescript
// Operación original
const order = await orderService.createOrder({ userId, items })
// Estado: Order { id: 123, status: 'PENDING' }

// Compensating action (NO DELETE, sino CANCEL)
await orderService.cancelOrder(order.id)
// Estado: Order { id: 123, status: 'CANCELLED', cancelledAt: '...' }
```

**¿Por qué NO eliminar?**
- Auditoría: Necesitas saber QUÉ falló y CUÁNDO
- Idempotencia: Si compensating action se ejecuta 2 veces, debes detectarlo
- Analytics: Puedes analizar qué sagas fallan más

#### 3. **No Compensation** (Operaciones Idempotentes)
Algunas operaciones NO necesitan compensación.

```typescript
// Enviar notificación → Si falla, NO necesitas "desenviar"
await notificationService.sendEmail(email)
// No hay compensating action necesaria

// Loguear evento → Si falla, NO importa
await loggingService.log('BookBorrowed', { loanId })
```

---

## 💥 Failure as First-Class Concept

En Event-Driven Architecture, **el fallo es la norma, no la excepción**. Debes diseñar asumiendo que las cosas FALLARÁN.

### Principios para manejar fallos:

#### 1. **Todo evento puede fallar**
```typescript
// ❌ MAL: Asumir que eventos siempre se procesan
await eventBus.publish(event)
// "Ya está, el evento fue publicado" ← FALSO

// ✅ BIEN: Asumir que puede fallar y manejar
try {
  await eventBus.publish(event)
  await eventTracker.markAsPublished(event.id)
} catch (error) {
  await outboxRepository.saveForRetry(event)
  // Retry más tarde con exponential backoff
}
```

#### 2. **At-least-once delivery = Idempotencia obligatoria**
```typescript
// ❌ MAL: No verificar si ya procesaste el evento
OnBookBorrowed(event: BookBorrowedEvent) {
  await sendEmailNotification(event.borrowerId)
  // Si evento se procesa 2 veces → 2 emails ❌
}

// ✅ BIEN: Verificar idempotencia
OnBookBorrowed(event: BookBorrowedEvent) {
  if (await eventTracker.isAlreadyProcessed(event.id)) {
    return // Ya lo procesamos, skip
  }
  
  await eventTracker.markAsProcessed(event.id)
  await sendEmailNotification(event.borrowerId)
}
```

#### 3. **Timeouts explícitos**
```typescript
// ❌ MAL: Esperar forever
const result = await externalService.call()

// ✅ BIEN: Timeout explícito + retry
const result = await withTimeout(
  externalService.call(),
  5000 // 5 seconds
)

if (!result) {
  // Log failure + enqueue for retry
  await deadLetterQueue.enqueue({ event, attempt: 1 })
}
```

#### 4. **Dead Letter Queue (DLQ)**
Eventos que fallan después de N intentos van a DLQ para análisis.

```typescript
class EventProcessor {
  async process(event: DomainEvent) {
    let attempt = 0;
    const maxAttempts = 3;

    while (attempt < maxAttempts) {
      try {
        await this.handleEvent(event);
        return; // Success
      } catch (error) {
        attempt++;
        await this.logFailure(event, error, attempt);
        
        if (attempt >= maxAttempts) {
          // Send to DLQ for manual inspection
          await this.deadLetterQueue.send(event);
          throw new Error(`Event failed after ${maxAttempts} attempts`);
        }
        
        // Exponential backoff: 1s, 2s, 4s, 8s...
        await sleep(Math.pow(2, attempt) * 1000);
      }
    }
  }
}
```

#### 5. **Circuit Breaker Pattern**
Si un servicio está caído, NO sigas enviando requests (lo empeoras).

```typescript
class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private threshold = 5;
  private timeout = 60000; // 60 seconds

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      // Circuit is OPEN (service is down)
      throw new Error('Circuit breaker is OPEN - service unavailable');
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failureCount = 0;
    if (this.state === 'HALF_OPEN') {
      this.state = 'CLOSED'; // Recovery successful
    }
  }

  private onFailure() {
    this.failureCount++;
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN'; // Trip the circuit
      setTimeout(() => {
        this.state = 'HALF_OPEN'; // Try again after timeout
      }, this.timeout);
    }
  }
}
```

---

## 📊 Comparación: Choreography vs Orchestration

| Aspecto | Choreography | Orchestration |
|---------|--------------|---------------|
| **Coordinación** | Descentralizada (eventos) | Centralizada (orchestrator) |
| **Acoplamiento** | Bajo (servicios independientes) | Alto (orquestador conoce todo) |
| **Visibilidad** | Difícil (logs distribuidos) | Fácil (un solo lugar) |
| **Debugging** | Complejo (múltiples servicios) | Simple (orchestrator logs) |
| **Escalabilidad** | Alta (sin cuello de botella) | Media (orchestrator puede ser bottleneck) |
| **Fault Tolerance** | Alta (sin single point of failure) | Media (orchestrator es SPOF) |
| **Complejidad** | Alta (lógica distribuida) | Media (lógica centralizada) |
| **Flexibilidad** | Alta (fácil agregar consumers) | Baja (modificar orchestrator) |
| **Timeout management** | Difícil (cada servicio decide) | Fácil (orchestrator controla) |
| **Cuándo usar** | Flujos simples, alta autonomía | Flujos complejos, necesitas visibilidad |

---

## 🎯 Cuándo usar cada patrón

### Usa **Choreography** cuando:
- ✅ Flujos simples (2-3 pasos máximo)
- ✅ Necesitas alta escalabilidad
- ✅ Servicios son realmente independientes
- ✅ No necesitas visibilidad centralizada
- ✅ Ejemplo: Notificaciones, logging, analytics

### Usa **Orchestration** cuando:
- ✅ Flujos complejos (4+ pasos)
- ✅ Necesitas visibilidad clara del estado
- ✅ Debugging es prioritario
- ✅ Requieres timeouts y SLAs estrictos
- ✅ Ejemplo: Procesos de compra, onboarding de usuarios

### Híbrido (Mixing Both):
Puedes combinar ambos:
```typescript
// Orquestador para el flujo principal
BorrowBookSagaOrchestrator
  ├── Step 1: Reserve book (orchestrated)
  ├── Step 2: Create loan (orchestrated)
  └── Step 3: Publish BookBorrowed event
      └── Choreography: Múltiples consumers reaccionan
          ├── NotificationService.sendEmail()
          ├── AnalyticsService.track()
          └── RecommendationService.updatePreferences()
```

---

## 🧪 Ejemplo práctico: Implementar Saga en Library System

Vamos a implementar un Borrow Book Saga con:
1. Choreography para el flujo principal
2. Compensating actions para rollback
3. Failure handling con DLQ

Ver implementación en: `lib/contexts/lending/sagas/`

---

## 📚 Recursos adicionales

- [Saga Pattern - Chris Richardson](https://microservices.io/patterns/data/saga.html)
- [Event-Driven Microservices - Adam Bellemare](https://www.oreilly.com/library/view/building-event-driven-microservices/9781492057888/)
- [AWS Step Functions](https://aws.amazon.com/step-functions/) - Orchestration as a Service
- [Temporal.io](https://temporal.io/) - Workflow orchestration platform
