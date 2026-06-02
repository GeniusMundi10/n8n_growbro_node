import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class GrowbroApi implements ICredentialType {
	name = 'growbroApi';

	displayName = 'Growbro API';

	documentationUrl = 'https://growbro.ai';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your Growbro API key, created in the Growbro CRM under AI Code → API. Starts with "gb_live_". For the Trigger node the key must include the "webhook:manage" scope.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://growbro-backend.fly.dev',
			description: 'Growbro API base URL. Leave as the default unless you self-host the backend.',
		},
	];

	// Injects "Authorization: Bearer <apiKey>" on every request to the Growbro API.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// "Test" button in the credential UI → lightweight scoped call.
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/public/v1/whatsapp/templates',
			method: 'GET',
		},
	};
}
