// /llms.txt, built from the page sources (src/lib/llms.ts).
import { llmsShort } from '../lib/llms';
export async function GET() {
  return new Response(await llmsShort(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
