import {
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	NodeOperationError,
} from 'n8n-workflow';

const DEFAULT_BASE_URL = 'https://growbro-backend.fly.dev';

function baseUrlFrom(credentials: { baseUrl?: unknown } | undefined): string {
	const value = credentials && typeof credentials.baseUrl === 'string' ? credentials.baseUrl : '';
	return (value || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

export class GrowbroTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Growbro Trigger',
		name: 'growbroTrigger',
		icon: 'file:growbro.svg',
		group: ['trigger'],
		version: 1,
		subtitle: '=Events: {{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when your Growbro WhatsApp number receives a message',
		defaults: {
			name: 'Growbro Trigger',
		},
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'growbroApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'growbro',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: [
					{
						name: 'Message Received',
						value: 'message.received',
						description: 'An end user sent a message to your WhatsApp number',
					},
				],
				default: ['message.received'],
				required: true,
				description: 'Which Growbro events should start this workflow',
			},
		],
	};

	webhookMethods = {
		default: {
			// Is this n8n webhook URL already registered with Growbro?
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const credentials = await this.getCredentials('growbroApi');
				const baseUrl = baseUrlFrom(credentials);

				const response = await this.helpers.httpRequestWithAuthentication.call(this, 'growbroApi', {
					method: 'GET',
					url: `${baseUrl}/api/public/v1/webhooks`,
					qs: { target_url: webhookUrl },
					json: true,
				});

				if (response && response.exists) {
					const existing = (response.webhooks || [])[0];
					if (existing && existing.id) {
						this.getWorkflowStaticData('node').webhookId = existing.id;
					}
					return true;
				}
				return false;
			},

			// Register this n8n webhook URL with Growbro on workflow activation.
			async create(this: IHookFunctions): Promise<boolean> {
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const events = this.getNodeParameter('events', ['message.received']) as string[];
				const credentials = await this.getCredentials('growbroApi');
				const baseUrl = baseUrlFrom(credentials);

				const response = await this.helpers.httpRequestWithAuthentication.call(this, 'growbroApi', {
					method: 'POST',
					url: `${baseUrl}/api/public/v1/webhooks`,
					body: { target_url: webhookUrl, events },
					json: true,
				});

				if (!response || !response.success) {
					throw new NodeOperationError(
						this.getNode(),
						`Growbro webhook registration failed: ${(response && response.error) || 'unknown error'}`,
					);
				}

				const staticData = this.getWorkflowStaticData('node');
				staticData.webhookId = response.id;
				staticData.secret = response.secret;
				return true;
			},

			// Deactivate the Growbro subscription on workflow deactivation.
			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node');
				const webhookId = staticData.webhookId as string | undefined;
				if (!webhookId) {
					return true;
				}
				const credentials = await this.getCredentials('growbroApi');
				const baseUrl = baseUrlFrom(credentials);

				try {
					await this.helpers.httpRequestWithAuthentication.call(this, 'growbroApi', {
						method: 'DELETE',
						url: `${baseUrl}/api/public/v1/webhooks/${webhookId}`,
						json: true,
					});
				} catch {
					// Best-effort: even if Growbro cleanup fails, let n8n deactivate the node.
				}

				delete staticData.webhookId;
				delete staticData.secret;
				return true;
			},
		},
	};

	// Receives the POST from Growbro and emits the event payload into the workflow.
	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const body = this.getBodyData();
		return {
			workflowData: [this.helpers.returnJsonArray(body as never)],
		};
	}
}
