// Edge Function de Supabase: convierte un texto en un vector de 384 números
// con gte-small, que corre dentro de Supabase sin costo ni API key externa.
declare const Supabase: {
  ai: { Session: new (model: string) => { run(input: string, options: object): Promise<number[]> } };
};
declare const Deno: { serve(handler: (request: Request) => Promise<Response>): void };

const model = new Supabase.ai.Session("gte-small");

Deno.serve(async (request) => {
  const { input } = await request.json().catch(() => ({ input: null }));
  if (typeof input !== "string" || !input.trim() || input.length > 2000) {
    return Response.json({ error: "input inválido" }, { status: 400 });
  }
  const embedding = await model.run(input, { mean_pool: true, normalize: true });
  return Response.json({ embedding });
});
