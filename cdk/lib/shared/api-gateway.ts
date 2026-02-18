import * as apigateway from 'aws-cdk-lib/aws-apigatewayv2';
import * as integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import * as cdk from 'aws-cdk-lib/core';

export class ApiGateway extends Construct {
    public readonly httpApi: apigateway.HttpApi;

    constructor(scope: Construct, id: string) {
        super(scope, id);

        // Create HTTP API (simpler and more modern than REST API)
        this.httpApi = new apigateway.HttpApi(this, 'LibraryHttpApi', {
            apiName: 'LibraryApi',
            description: 'HTTP API for Library Management System',
            corsPreflight: {
                allowOrigins: ['*'], // TODO: Restrict in production
                allowMethods: [
                    apigateway.CorsHttpMethod.GET,
                    apigateway.CorsHttpMethod.POST,
                    apigateway.CorsHttpMethod.PUT,
                    apigateway.CorsHttpMethod.DELETE,
                ],
                allowHeaders: ['Content-Type', 'Authorization'],
                maxAge: cdk.Duration.days(1),
            },
        });
    }

    /**
     * Add a route to the HTTP API with Lambda integration
     */
    public addRoute(
        method: apigateway.HttpMethod,
        path: string,
        handler: lambda.Function,
        routeId: string
    ): void {
        const integration = new integrations.HttpLambdaIntegration(
            `${routeId}Integration`,
            handler
        );

        this.httpApi.addRoutes({
            path,
            methods: [method],
            integration,
        });
    }

    /**
     * Get the API URL
     */
    public get apiUrl(): string {
        return this.httpApi.url || '';
    }
}
