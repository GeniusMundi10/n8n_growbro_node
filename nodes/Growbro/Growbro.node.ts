import { INodeType, INodeTypeDescription } from 'n8n-workflow';

export class Growbro implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Growbro',
		name: 'growbro',
		icon: 'file:growbro.svg',
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Send WhatsApp messages through your Growbro account',
		defaults: {
			name: 'Growbro',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'growbroApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl}}',
			headers: {
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Message', value: 'message' },
					{ name: 'Template', value: 'template' },
				],
				default: 'message',
			},

			// ---------- Message operations ----------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['message'] } },
				options: [
					{
						name: 'Send Text',
						value: 'sendText',
						action: 'Send a text message',
						routing: {
							request: { method: 'POST', url: '/api/public/v1/whatsapp/messages/text' },
						},
					},
					{
						name: 'Send Template',
						value: 'sendTemplate',
						action: 'Send a template message',
						routing: {
							request: { method: 'POST', url: '/api/public/v1/whatsapp/messages/template' },
						},
					},
				],
				default: 'sendText',
			},

			// Shared: recipient
			{
				displayName: 'To',
				name: 'to',
				type: 'string',
				required: true,
				default: '',
				placeholder: '+919876543210',
				description: 'Recipient phone number in international format',
				displayOptions: { show: { resource: ['message'] } },
				routing: { send: { type: 'body', property: 'to' } },
			},

			// Send Text
			{
				displayName: 'Message',
				name: 'message',
				type: 'string',
				typeOptions: { rows: 3 },
				required: true,
				default: '',
				displayOptions: { show: { resource: ['message'], operation: ['sendText'] } },
				routing: { send: { type: 'body', property: 'message' } },
			},

			// Send Template
			{
				displayName: 'Template Name',
				name: 'template_name',
				type: 'string',
				required: true,
				default: '',
				description: 'The exact name of an approved WhatsApp template',
				displayOptions: { show: { resource: ['message'], operation: ['sendTemplate'] } },
				routing: { send: { type: 'body', property: 'template_name' } },
			},
			{
				displayName: 'Language Code',
				name: 'language',
				type: 'string',
				default: 'en',
				description: 'Template language code, e.g. "en" or "en_US"',
				displayOptions: { show: { resource: ['message'], operation: ['sendTemplate'] } },
				routing: { send: { type: 'body', property: 'language' } },
			},
			{
				displayName: 'Components (JSON)',
				name: 'components',
				type: 'json',
				default: '',
				description:
					'Optional Meta-format component objects (header/body/button parameters) as a JSON array. Leave empty for templates without variables.',
				displayOptions: { show: { resource: ['message'], operation: ['sendTemplate'] } },
				// Only send `components` when the user actually provided JSON. An empty
				// value resolves to undefined and is dropped from the request body, so the
				// backend doesn't reject it (it requires components to be a list when present).
				routing: {
					send: {
						type: 'body',
						property: 'components',
						value: '={{ $value && $value.trim() ? JSON.parse($value) : undefined }}',
					},
				},
			},

			// ---------- Template operations ----------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['template'] } },
				options: [
					{
						name: 'List',
						value: 'list',
						action: 'List approved templates',
						routing: {
							request: { method: 'GET', url: '/api/public/v1/whatsapp/templates' },
							output: {
								// Emit each template as its own n8n item instead of one wrapped object.
								postReceive: [
									{
										type: 'rootProperty',
										properties: { property: 'templates' },
									},
								],
							},
						},
					},
				],
				default: 'list',
			},
		],
	};
}
