// Input Port: Iniciar Saga de Préstamo de Libro
// Este Port define el contrato para iniciar el proceso distribuido de préstamo

import { 
  BorrowBookSagaState,
  BorrowBookSagaStatus 
} from '../../../domain/sagas/borrow-book-saga.types';

/**
 * Command para iniciar Saga de préstamo
 * Solo contiene datos del cliente (no sistema)
 */
export interface InitiateBorrowBookSagaCommand {
  userId: string;     // Quién solicita el préstamo
  isbn: string;       // Qué libro
  dueDate: string;    // Cuándo debe devolverlo
}

/**
 * Resultado de iniciar Saga
 * Nota: Saga es ASÍNCRONA, este resultado solo confirma que empezó
 */
export interface InitiateBorrowBookSagaResult {
  sagaId: string;                       // ID para rastrear la saga
  status: BorrowBookSagaStatus;         // Estado inicial (INITIATED)
  message: string;                      // Mensaje para el usuario
  estimatedCompletionTime?: string;     // Cuándo se espera que termine
}

/**
 * Input Port para iniciar Saga de préstamo
 * 
 * Este es el contrato que expone el contexto de Lending
 * para iniciar el proceso distribuido de préstamo de libro
 */
export interface InitiateBorrowBookSagaPort {
  /**
   * Inicia el proceso de préstamo usando Saga Pattern
   * 
   * Flow:
   * 1. Crea estado de saga (INITIATED)
   * 2. Publica BookReservationRequested
   * 3. Retorna sagaId para tracking
   * 4. Proceso continúa asíncronamente vía eventos
   */
  execute(command: InitiateBorrowBookSagaCommand): Promise<InitiateBorrowBookSagaResult>;
}
