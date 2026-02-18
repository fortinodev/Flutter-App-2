import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import { CatalogContext } from './contexts/catalog/catalog-context';
import { LendingContext } from './contexts/lending/lending-context';
import { DomainEventBus } from './shared/event-bus';
import { ApiGateway } from './shared/api-gateway';
import * as apigateway from 'aws-cdk-lib/aws-apigatewayv2';

export class CdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const eventBus = new DomainEventBus(this, 'DomainEventBus');

    const catalogContext = new CatalogContext(this, 'CatalogContext', eventBus.eventBus);
    const lendingContext = new LendingContext(this, 'LendingContext', eventBus.eventBus);

    // Create HTTP API Gateway
    const api = new ApiGateway(this, 'ApiGateway');

    // ===== CATALOG ROUTES =====
    // GET /catalog/books - List all books
    api.addRoute(
      apigateway.HttpMethod.GET,
      '/catalog/books',
      catalogContext.lambdas.listBooksLambda,
      'ListBooks'
    );

    // GET /catalog/books/{isbn} - Get book by ISBN
    api.addRoute(
      apigateway.HttpMethod.GET,
      '/catalog/books/{isbn}',
      catalogContext.lambdas.getBookLambda,
      'GetBook'
    );

    // POST /catalog/books - Add new book
    api.addRoute(
      apigateway.HttpMethod.POST,
      '/catalog/books',
      catalogContext.lambdas.addBookLamda,
      'AddBook'
    );

    // PUT /catalog/books/{isbn} - Update book
    api.addRoute(
      apigateway.HttpMethod.PUT,
      '/catalog/books/{isbn}',
      catalogContext.lambdas.updateBookLambda,
      'UpdateBook'
    );

    // ===== LENDING ROUTES =====
    // POST /lending/loans - Borrow book (initiate saga)
    api.addRoute(
      apigateway.HttpMethod.POST,
      '/lending/loans',
      lendingContext.lambdas.borrowBookLambda,
      'BorrowBook'
    );

    // PUT /lending/loans/{loanId}/return - Return book
    api.addRoute(
      apigateway.HttpMethod.PUT,
      '/lending/loans/{loanId}/return',
      lendingContext.lambdas.returnBookLambda,
      'ReturnBook'
    );

    // GET /lending/loans - Get active loans by borrower
    api.addRoute(
      apigateway.HttpMethod.GET,
      '/lending/loans',
      lendingContext.lambdas.getActiveLoansByBorrowerLambda,
      'GetActiveLoans'
    );

    // CloudFormation Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.apiUrl,
      description: 'HTTP API Gateway URL',
      exportName: 'LibraryApiUrl',
    });

    new cdk.CfnOutput(this, 'EventBusName', {
      value: eventBus.eventBus.eventBusName || 'Unknown',
      description: 'The name of the domain event bus',
    });

    new cdk.CfnOutput(this, 'CatalogTableName', {
      value: catalogContext.table.table.tableName || 'Unknown',
      description: 'The name of the catalog DynamoDB table',
    });

    new cdk.CfnOutput(this, 'LendingTableName', {
      value: lendingContext.table.table.tableName || 'Unknown',
      description: 'The name of the lending DynamoDB table',
    })

  }
}
