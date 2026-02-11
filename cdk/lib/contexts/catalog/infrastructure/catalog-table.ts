import * as dynamosb from 'aws-cdk-lib/aws-dynamodb';
import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class CatalogTable extends Construct {
    public readonly table: dynamosb.Table;

    constructor(scope: Construct, id: string) {
        super(scope, id);

        this.table = new dynamosb.Table(this, 'BooksTable', {
            tableName: 'Library-Catalog-Books',
            partitionKey: {
                name: 'isbn',
                type: dynamosb.AttributeType.STRING,
            },
            billingMode: dynamosb.BillingMode.PAY_PER_REQUEST,
            removalPolicy: RemovalPolicy.DESTROY, // NOT recommended for production code
            pointInTimeRecovery: false, // Enable PITR for production code
        });

        this.table.addGlobalSecondaryIndex({
            indexName: 'AuthorIndex',
            partitionKey: {
                name: 'author',
                type: dynamosb.AttributeType.STRING,
            },
            projectionType: dynamosb.ProjectionType.ALL,
        });
    }
}