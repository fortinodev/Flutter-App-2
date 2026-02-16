// Use Case: Procesar BookReservationFailed event (SAGA STEP 2 - Failure Path)
// Choreography Pattern: Lending reacciona cuando Catalog NO puede reservar el libro

import { SagaStateRepositoryPort } from '../ports/output/saga-state-repository.port';
import { BookReservationFailed } from '../../domain/sagas/borrow-book-saga.types';

/**
 * SAGA STEP 2 (Failure Path): Reserva de libro falló
 * 
 * Flow:
 * 1. Catalog publicó BookReservationFailed (no available copies, invalid ISBN, etc)
 * 2. Update saga state: INITIATED → FAILED
 * 3. NO hay compensación necesaria (no hubo cambios en Catalog)
 * 4. Saga termina en estado FAILED
 * 
 * Esta es la implementación de "Failure as First-Class Concept"
 */
export class ProcessBookReservationFailedUseCase {
  constructor(
    private readonly sagaRepository: SagaStateRepositoryPort
  ) {}

  async execute(event: BookReservationFailed): Promise<void> {
    const { sagaId, isbn, reason } = event.data;

    // 1. Recuperar estado de la saga
    const sagaState = await this.sagaRepository.getById(sagaId);
    if (!sagaState) {
      console.error(`❌ Saga ${sagaId} not found. Ignoring BookReservationFailed event.`);
      return;
    }

    if (sagaState.status !== 'INITIATED') {
      console.warn(`⚠️ Saga ${sagaId} is in ${sagaState.status} state. Expected INITIATED.`);
      return;
    }

    console.log(`❌ Book reservation FAILED for saga ${sagaId}. Reason: ${reason}`);

    // 2. Mark saga as FAILED
    sagaState.status = 'FAILED';
    sagaState.failureReason = reason;
    sagaState.updatedAt = new Date().toISOString();
    sagaState.completedAt = new Date().toISOString(); // Saga terminó (con fallo)

    await this.sagaRepository.save(sagaState);

    // 3. Log for analytics (optional: send to metrics service)
    console.log(`📊 Saga ${sagaId} FAILED at step ${sagaState.currentStep}`);
    console.log(`   User: ${sagaState.userId}, ISBN: ${isbn}`);
    console.log(`   Reason: ${sagaState.failureReason}`);

    // NO HAY COMPENSACIÓN necesaria porque Catalog nunca decrementó las copias
    // Esta es la ventaja de Choreography: cada servicio es responsable por sus propias transacciones
  }
}
