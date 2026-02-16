import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge'
import { EventPublisherPort } from '../../../application/ports/output/event-publisher.port'
import { DomainEvent } from '../../../domain/events/loan-events'
import { Source } from 'aws-cdk-lib/aws-codebuild';
import { DetailType } from 'aws-cdk-lib/aws-codestarnotifications';

export class EventBridgePublisher implements EventPublisherPort {
    private readonly eventBridge: EventBridgeClient;
    private readonly eventBusName: string; 
    private readonly source: string;

    constructor(eventBusName: string, source: string = 'library.catalog') {
        this.eventBridge = new EventBridgeClient({});
        this.eventBusName = eventBusName;
        this.source = source;
    }

    async publish(event: DomainEvent): Promise<void> {
        await this.eventBridge.send(
            new PutEventsCommand({
                Entries: [
                    {
                        Source: this.source,
                        DetailType: event.eventType,
                        Detail: JSON.stringify(event),
                        EventBusName: this.eventBusName
                    }
                ]
            })
        );
    }
} 