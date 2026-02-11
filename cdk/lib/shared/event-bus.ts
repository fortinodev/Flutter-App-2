import * as events from 'aws-cdk-lib/aws-events';
import { Construct } from 'constructs';

export class DomainEventBus extends Construct {
    public readonly eventBus: events.EventBus;

    constructor(scope: Construct, id: string) {
        super(scope, id);

        this.eventBus = new events.EventBus(this, 'EventBus', {
            eventBusName: 'library-domain-events',
        });
    }
}