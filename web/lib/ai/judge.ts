import { verdict, type Verdict } from "../schemas";
import { generate } from "./gemini";

export type WorkText = {
  title: string;
  description?: string | null;
  author: string;
  kind?: string; // "tarea en curso", "pull request abierto"...
};

const SYSTEM = `Comparas una tarea nueva de un equipo de software con algo que ya existe y decides si se solapan.
Juzga la INTENCIÓN del trabajo, no las palabras que coinciden.

- duplicate: buscan el mismo resultado; hacer la tarea nueva sería repetir trabajo.
- partial: comparten una parte concreta del trabajo y conviene coordinar.
- related: mismo tema o módulo, pero resultados distintos.
- unrelated: no tienen relación.

Ante la duda entre partial y related, elige related: una falsa alarma cansa al equipo.

"reason": máximo 2 oraciones. "suggestion": una acción concreta que nombre a la persona.
Si lo existente ya está terminado (commit o pull request integrado), sugiere revisarlo antes de empezar.`;

const describe = (w: WorkText) =>
  `Tipo: ${w.kind ?? "tarea"}\nPersona: ${w.author}\nTítulo: ${w.title}\nDetalle: ${(w.description || "(sin detalle)").slice(0, 1500)}`;

export const judge = (newItem: WorkText, existing: WorkText): Promise<Verdict> =>
  generate(verdict, SYSTEM, `TAREA NUEVA\n${describe(newItem)}\n\nYA EXISTE\n${describe(existing)}`);
