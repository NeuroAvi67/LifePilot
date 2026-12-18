// Supabase Edge Function: analyze-problem
// Deploy with: supabase functions deploy analyze-problem
// Optional secret: supabase secrets set GEMINI_API_KEY=your_key

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing authorization token.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const description = typeof body?.description === 'string' ? body.description.trim() : '';
    const desiredOutcome = typeof body?.desiredOutcome === 'string' ? body.desiredOutcome.trim() : '';

    if (!title || !description) {
      return new Response(JSON.stringify({ error: 'Title and description are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const missingQuestions: string[] = [];
    if (!desiredOutcome) {
      missingQuestions.push('What measurable outcome defines success?');
    }
    if (!Array.isArray(body?.constraints) || body.constraints.length === 0) {
      missingQuestions.push('Which budget, time, or resource limits cannot be crossed?');
    }

    return new Response(
      JSON.stringify({
        mode: 'deterministic-edge',
        summary: `Problem "${title}" captured with ${description.length} characters of context.`,
        suggestedComponents: [
          'Current baseline and root trigger',
          'Non-negotiable constraints',
          'Smallest reversible test step',
        ],
        missingQuestions,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
