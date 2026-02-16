// Output Port: Repository para rastrear estado de Sagas
import { BorrowBookSagaState } from '../../../domain/sagas/borrow-book-saga.types';

export interface SagaStateRepositoryPort {
  /**
   * Guarda o actualiza el estado de una saga
   */
  save(sagaState: BorrowBookSagaState): Promise<void>;

  /**
   * Recupera el estado de una saga por su ID
   */
  getById(sagaId: string): Promise<BorrowBookSagaState | null>;

  /**
   * Encuentra sagas en estado de compensación (para retry)
   */
  findCompensating(): Promise<BorrowBookSagaState[]>;

  /**
   * Encuentra sagas que han fallado (para análisis)
   */
  findFailed(limit?: number): Promise<BorrowBookSagaState[]>;

  /**
   * Marca una saga como completada
   */
  markCompleted(sagaId: string): Promise<void>;

  /**
   * Marca una saga como fallida
   */
  markFailed(sagaId: string, reason: string): Promise<void>;
}
