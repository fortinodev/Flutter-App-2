// Use Case: Procesar evento BookAdded del contexto Catalog
// Este es un Event Consumer (no una operación de negocio)
import { ProcessBookAddedEventPort, ProcessBookAddedEventCommand } from '../ports/input/on-book-added.port';
import { EventTrackingRepositoryPort } from '../ports/output/event-tracking-repository.port';

export class ProcessBookAddedEventUseCase implements ProcessBookAddedEventPort {
  constructor(
    private readonly eventTrackingRepository: EventTrackingRepositoryPort
  ) {}

  async execute(command: ProcessBookAddedEventCommand): Promise<void> {
    const consumerName = 'lending.on-book-added';

    // 1. Verificar idempotencia: ¿ya procesamos este evento?
    const alreadyProcessed = await this.eventTrackingRepository.isAlreadyProcessed(
      command.eventId,
      consumerName
    );

    if (alreadyProcessed) {
      console.log(`Event ${command.eventId} already processed by ${consumerName}. Skipping.`);
      return;
    }

    // 2. Marcar evento como procesado ANTES de lógica de negocio (at-least-once semantics)
    await this.eventTrackingRepository.markAsProcessed(command.eventId, consumerName);

    // 3. Lógica de negocio: en este caso solo loguear
    // Podríamos validar que el libro existe, actualizar catálogo interno, etc.
    console.log(`📚 New book available for lending: ISBN ${command.isbn}, Title: ${command.title}, Author: ${command.author}`);
    console.log(`   Available copies: ${command.availableCopies}`);
    
    // En futuro: podríamos actualizar entidad de catálogo interno en Lending
    // o enviar notificaciones a usuarios en lista de espera
  }
}
