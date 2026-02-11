import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class LendingTable extends Construct {
    public readonly table: dynamodb.Table;

    constructor(scope: Construct, id: string) {
        super(scope, id);

        this.table = new dynamodb.Table(this, 'LendingTable', {
            tableName: 'Library-Lending-Books', 
            partitionKey: {
                name: 'loanId',
                type: dynamodb.AttributeType.STRING
            },
            billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
            removalPolicy: RemovalPolicy.DESTROY, // NOT recommended for production code
            pointInTimeRecovery: false
        });

        this.table.addGlobalSecondaryIndex({
           indexName: 'BorrowerIndex',
           partitionKey: {
            name: 'borrowerId',
            type: dynamodb.AttributeType.STRING
           } 
        }); 

        this.table.addGlobalSecondaryIndex({
            indexName: 'ISBNIndex',
            partitionKey: {
                name: 'isbn',
                type: dynamodb.AttributeType.STRING
            }
        })
    }
}