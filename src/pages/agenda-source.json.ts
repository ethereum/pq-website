// Records where this build's agenda came from. The scheduled sync job compares sheetHash with the
// live sheet and only triggers a rebuild when the sheet has changed.
import type { APIRoute } from 'astro';
import { agendaSource } from '../lib/agenda';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(agendaSource, null, 2), { headers: { 'Content-Type': 'application/json' } });
