// Input Port: Procesar solicitud de reserva de libro (desde Lending Saga)
// Este es un Event Consumer Port

export interface ProcessBookReservationCommand {
  sagaId: string;
  isbn: string;
  userId: string;
  reservedFor: 'LOAN' | 'HOLD';
}

export interface ProcessBookReservationResult {
  success: boolean;
  reservationId?: string;
  message: string;
}

export interface ProcessBookReservationPort {
  execute(command: ProcessBookReservationCommand): Promise<ProcessBookReservationResult>;
}
