const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Laventra Matrimonial API',
    version: '1.0.0',
    description:
      'Complete REST API documentation for Laventra Matrimonial (Auth, Profiles, Matches, Interests, Chat, Cashfree Subscriptions, and Notifications).',
  },
  servers: [
    { url: '/api/v1', description: 'Current Server (Same-Origin)' },
    { url: 'http://localhost:5000/api/v1', description: 'Local Development' },
    { url: 'https://laventra.onrender.com/api/v1', description: 'Production (Render)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Profiles' },
    { name: 'Matches' },
    { name: 'Interests' },
    { name: 'Chats' },
    { name: 'Subscriptions' },
    { name: 'Notifications' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'API & MongoDB health check',
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register with email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fullName', 'email', 'password'],
                properties: {
                  fullName: { type: 'string', example: 'Uttam Maurya' },
                  email: { type: 'string', format: 'email', example: 'uttam@example.com' },
                  password: { type: 'string', minLength: 6, example: 'secret123' },
                  phone: { type: 'string', example: '9876543210' },
                  dialCode: { type: 'string', default: '+91' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Registered and JWT issued' }, 409: { description: 'Email or phone already exists' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'uttam@example.com' },
                  password: { type: 'string', example: 'secret123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Authenticated and JWT issued' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Refresh access token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: { refreshToken: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'New tokens issued' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout current session',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user & profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user data' } },
      },
    },
    '/profiles/me': {
      get: {
        tags: ['Profiles'],
        summary: 'Get my profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Profile returned' } },
      },
      put: {
        tags: ['Profiles'],
        summary: 'Create or update 7-step matrimonial profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Profile saved' } },
      },
      delete: {
        tags: ['Profiles'],
        summary: 'Delete my account and profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Account deleted' } },
      },
    },
    '/profiles/me/photos': {
      post: {
        tags: ['Profiles'],
        summary: 'Upload profile or live selfie photo',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Photo uploaded' } },
      },
    },
    '/profiles/me/verify': {
      post: {
        tags: ['Profiles'],
        summary: 'Request profile verification',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Verification submitted' } },
      },
    },
    '/profiles/me/settings': {
      patch: {
        tags: ['Profiles'],
        summary: 'Update privacy, notification, and theme settings',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Settings updated' } },
      },
    },
    '/matches/discover': {
      get: {
        tags: ['Matches'],
        summary: 'Get discover feed sorted by match percentage',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Discover profiles list' } },
      },
    },
    '/matches/search': {
      get: {
        tags: ['Matches'],
        summary: 'Search profiles with filters',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'query', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'religion', in: 'query', schema: { type: 'string' } },
          { name: 'ageMin', in: 'query', schema: { type: 'integer' } },
          { name: 'ageMax', in: 'query', schema: { type: 'integer' } },
          { name: 'verifiedOnly', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { 200: { description: 'Filtered profiles' } },
      },
    },
    '/matches/shortlist': {
      get: {
        tags: ['Matches'],
        summary: 'Get shortlisted profiles',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Shortlisted profiles' } },
      },
    },
    '/matches/shortlist/{id}': {
      post: {
        tags: ['Matches'],
        summary: 'Toggle shortlist on a profile',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Shortlist toggled' } },
      },
    },
    '/matches/skip/{id}': {
      post: {
        tags: ['Matches'],
        summary: 'Skip a profile',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Profile skipped' } },
      },
    },
    '/matches/skip': {
      delete: {
        tags: ['Matches'],
        summary: 'Reset skipped profiles',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Skips cleared' } },
      },
    },
    '/matches/block/{id}': {
      post: {
        tags: ['Matches'],
        summary: 'Block a profile',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Profile blocked' } },
      },
    },
    '/matches/report/{id}': {
      post: {
        tags: ['Matches'],
        summary: 'Report a profile',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 201: { description: 'Report submitted' } },
      },
    },
    '/matches/{id}': {
      get: {
        tags: ['Matches'],
        summary: 'Get candidate profile by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Candidate profile' } },
      },
    },
    '/interests': {
      get: {
        tags: ['Interests'],
        summary: 'List sent, received, and accepted (mutual) interests',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Interests list' } },
      },
      post: {
        tags: ['Interests'],
        summary: 'Send interest (auto-matches if mutual)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['targetProfileId'],
                properties: {
                  targetProfileId: { type: 'string' },
                  note: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Interest sent' } },
      },
    },
    '/interests/{id}': {
      patch: {
        tags: ['Interests'],
        summary: 'Accept or decline an interest',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['action'],
                properties: { action: { type: 'string', enum: ['accept', 'decline'] } },
              },
            },
          },
        },
        responses: { 200: { description: 'Interest updated' } },
      },
    },
    '/chats': {
      get: {
        tags: ['Chats'],
        summary: 'List all chat threads',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Chat threads' } },
      },
    },
    '/chats/{profileId}/read': {
      patch: {
        tags: ['Chats'],
        summary: 'Mark chat thread as read',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'profileId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Marked as read' } },
      },
    },
    '/chats/{profileId}/messages': {
      post: {
        tags: ['Chats'],
        summary: 'Send a message',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'profileId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['text'],
                properties: { text: { type: 'string', example: 'Namaste!' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Message sent' } },
      },
    },
    '/subscriptions/plans': {
      get: {
        tags: ['Subscriptions'],
        summary: 'Get Silver (₹49), Gold (₹99), and Premium (₹199) plans',
        responses: { 200: { description: 'Plans list' } },
      },
    },
    '/subscriptions/create-payment-intent': {
      post: {
        tags: ['Subscriptions'],
        summary: 'Create Cashfree Payment Order',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'PaymentIntent created' } },
      },
    },
    '/subscriptions/confirm-payment': {
      post: {
        tags: ['Subscriptions'],
        summary: 'Confirm Cashfree payment and activate plan',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Subscription activated' } },
      },
    },
    '/subscriptions/history': {
      get: {
        tags: ['Subscriptions'],
        summary: 'Get payment history',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Payment history' } },
      },
    },
    '/subscriptions/select': {
      post: {
        tags: ['Subscriptions'],
        summary: 'Select subscription tier',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Plan selected' } },
      },
    },
    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List notifications',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Notifications list' } },
      },
      delete: {
        tags: ['Notifications'],
        summary: 'Clear all notifications',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Notifications cleared' } },
      },
    },
    '/notifications/read-all': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'All marked as read' } },
      },
    },
    '/notifications/{id}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark single notification as read',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Marked as read' } },
      },
    },
  },
};

module.exports = swaggerSpec;
