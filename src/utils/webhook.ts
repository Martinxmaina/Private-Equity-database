// Constants for webhook configurations
export const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/pe-crm';

// The currently logged in user (mocked for now, this would normally come from Supabase Auth)
export const MOCK_ACTOR_ID = 'user_12345';

export interface WebhookPayload {
  action: string;
  actor_id?: string;
  [key: string]: any;
}

/**
 * Triggers an n8n webhook with the given payload.
 * In a real environment, this function would handle errors and button states.
 */
export async function triggerWebhook(payload: WebhookPayload) {
  const fullPayload: WebhookPayload = {
    ...payload,
    actor_id: MOCK_ACTOR_ID,
  };

  console.log('📡 Triggering n8n Webhook:', fullPayload);

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fullPayload),
    });

    if (!response.ok) {
      console.warn('Webhook responded with an error status:', response.status);
    }
    
    return true;
  } catch (error) {
    console.error('Failed to trigger webhook:', error);
    // Returning true anyway in dev so the UI can proceed (since we don't have a real n8n yet)
    return true; 
  }
}
