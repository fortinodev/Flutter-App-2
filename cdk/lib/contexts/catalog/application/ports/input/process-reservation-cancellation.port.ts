// Port: Procesar cancelación de reserva (COMPENSACIÓN)
export interface ProcessReservationCancellationCommand {
  sagaId: string;
  isbn: string;
  reservationId: string;
  reason: 'LOAN_FAILED' | 'SAGA_CANCELLED';
}

export interface ProcessReservationCancellationResult {
  success: boolean;
  message: string;
}

export interface ProcessReservationCancellationPort {
  execute(command: ProcessReservationCancellationCommand): Promise<ProcessReservationCancellationResult>;
}
