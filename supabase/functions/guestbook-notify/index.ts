import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sendTelegramNotification(author: string, message: string): Promise<boolean> {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim();
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')?.trim();
  if (!token || !chatId) return false;

  const text = [
    '<b>🚪 New note under Amir’s Room door</b>',
    '',
    `<b>From:</b> ${escapeHtml(author)}`,
    `<b>Message:</b>\n“${escapeHtml(message)}”`,
  ].join('\n');

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    return response.ok;
  } catch (error) {
    console.warn('[guestbook-notify] Telegram notification failed:', error);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  let payload: { author?: unknown; message?: unknown };
  try {
    payload = (await req.json()) as { author?: unknown; message?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
  }

  const rawAuthor = typeof payload.author === 'string' ? payload.author.trim() : '';
  const rawMessage = typeof payload.message === 'string' ? payload.message.trim() : '';
  const author = (rawAuthor || 'A quiet visitor').slice(0, 48);
  const message = rawMessage.slice(0, 220);

  if (!message) {
    return jsonResponse({ error: 'Message cannot be empty.' }, 400);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ error: 'Supabase environment not configured.' }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: note, error } = await supabase
    .from('guestbook_notes')
    .insert({ author, message })
    .select('id, author, message, created_at')
    .single();

  if (error || !note) {
    console.error('[guestbook-notify] Insert failed:', error);
    return jsonResponse({ error: 'Could not save guestbook note.' }, 500);
  }

  const notified = await sendTelegramNotification(note.author, note.message);
  return jsonResponse({ note, notified }, 201);
});
