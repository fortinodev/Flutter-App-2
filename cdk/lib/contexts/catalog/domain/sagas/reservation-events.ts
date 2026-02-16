// Domain Events para Saga de Reserva de Libros
// Estos eventos son publicados por Catalog en respuesta a BookReservationRequested

export interface BookReserved {
  eventType: 'BookReserved';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    reservationId: string;
    userId: string;
  };
}

export interface BookReservationFailed {
  eventType: 'BookReservationFailed';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    reason: string;
  };
}

// Evento de compensación: Cancelar reserva
export interface ReservationCancelled {
  eventType: 'ReservationCancelled';
  timestamp: string;
  data: {
    sagaId: string;
    isbn: string;
    reservationId: string;
  };
}
