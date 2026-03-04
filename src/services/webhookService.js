const WEBHOOKS = {
  topic: '/api/webhook/ffa1c6fc-9ef3-4d44-91e3-bd6787abc46d',
  idea: '/api/webhook/abd7e953-d08d-4ce6-9c79-556f1e4822b4',
  blog: '/api/webhook/a6701825-1f14-4fa4-bfd2-6a2bc9d0a34d',
};

const FETCH_TIMEOUT = 15 * 60 * 1000; // 15 minutes

async function triggerWebhook(url, method = 'POST') {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  const options = { method, signal: controller.signal };
  if (method === 'POST') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify({ triggered_from: 'blog-dashboard' });
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out after 15 minutes. The workflow may still be running — check n8n for results.');
    }
    throw err;
  }
  clearTimeout(timeoutId);

  const text = await response.text();

  // Detect Cloudflare / HTML error pages
  if (text.includes('<!DOCTYPE html>') || text.includes('<html')) {
    if (text.includes('524') || text.includes('timeout')) {
      throw new Error(
        'The workflow is taking too long (Cloudflare timed out after ~100s). ' +
        'The workflow may still be running in n8n — click Refresh after a few minutes to see results.'
      );
    }
    throw new Error(`Server returned an error page (HTTP ${response.status}). Please try again.`);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(data?.message || `Webhook failed: ${response.status}`);
  }

  return data;
}

export function triggerTopicGenerator() {
  return triggerWebhook(WEBHOOKS.topic, 'GET');
}

export function triggerIdeaGenerator() {
  return triggerWebhook(WEBHOOKS.idea, 'GET');
}

export function triggerBlogGenerator() {
  return triggerWebhook(WEBHOOKS.blog, 'GET');
}
