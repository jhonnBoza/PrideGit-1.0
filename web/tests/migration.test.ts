// Aplica la migración real en un Postgres en memoria (PGlite) y comprueba
// que un equipo no pueda ver ni tocar los datos de otro.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { beforeAll, describe, expect, it } from "vitest";

const folder = new URL("../../supabase/migrations/", import.meta.url);
const migration = readdirSync(folder)
  .sort()
  .map((file) => readFileSync(new URL(file, folder), "utf8"))
  .join("\n");

// Lo mínimo que Supabase ya trae y la migración necesita.
const supabaseStub = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
`;

const ANA = "00000000-0000-0000-0000-00000000000a";
const LUIS = "00000000-0000-0000-0000-00000000000b";
const EVA = "00000000-0000-0000-0000-00000000000c"; // de otro equipo

let db: PGlite;

async function as(userId: string, sql: string) {
  await db.exec(`reset role; set test.uid = '${userId}'; set role authenticated;`);
  try {
    return await db.query<Record<string, unknown>>(sql);
  } finally {
    await db.exec("reset role;");
  }
}

describe("migración inicial", () => {
  let teamA: string;

  beforeAll(async () => {
    db = new PGlite({ extensions: { vector } });
    await db.exec(supabaseStub);
    await db.exec(migration);
    for (const [id, name] of [[ANA, "Ana"], [LUIS, "Luis"], [EVA, "Eva"]]) {
      await db.query("insert into auth.users values ($1, $2, $3)", [
        id,
        `${name.toLowerCase()}@example.com`,
        { display_name: name },
      ]);
    }
    await as(ANA, "select create_team('Equipo A')");
    const team = await as(ANA, "select id, join_code from teams");
    teamA = team.rows[0].id as string;
    await as(LUIS, `select join_team('${team.rows[0].join_code}')`);
    await as(EVA, "select create_team('Equipo B')");
    await as(ANA, `insert into work_items (team_id, author_id, title)
                   values ('${teamA}', '${ANA}', 'Arreglar login')`);
  });

  it("crea el perfil al registrarse y asigna roles", async () => {
    const { rows } = await as(ANA, "select display_name, role from profiles order by display_name");
    expect(rows).toEqual([
      { display_name: "Ana", role: "lead" },
      { display_name: "Luis", role: "dev" },
    ]);
  });

  it("toma el nombre que envían Google o GitHub", async () => {
    const id = "00000000-0000-0000-0000-00000000000d";
    await db.query("insert into auth.users values ($1, $2, $3)", [
      id,
      "octo@example.com",
      { full_name: "Octo Gato" },
    ]);
    expect((await as(id, "select display_name from profiles")).rows).toEqual([
      { display_name: "Octo Gato" },
    ]);
  });

  it("un compañero ve el trabajo; otro equipo no", async () => {
    expect((await as(LUIS, "select title from work_items")).rows).toHaveLength(1);
    expect((await as(EVA, "select title from work_items")).rows).toHaveLength(0);
  });

  it("no permite escribir en otro equipo", async () => {
    await expect(
      as(EVA, `insert into work_items (team_id, author_id, title)
               values ('${teamA}', '${EVA}', 'intruso')`),
    ).rejects.toThrow(/row-level security/);
  });

  it("no permite cambiarse de equipo editando el perfil", async () => {
    await expect(
      as(EVA, `update profiles set team_id = '${teamA}' where id = '${EVA}'`),
    ).rejects.toThrow(/permission denied/);
  });

  it("no permite unirse a un segundo equipo", async () => {
    await expect(as(ANA, "select create_team('Otro')")).rejects.toThrow(/already_in_team/);
  });

  it("match_work_items solo devuelve trabajos visibles", async () => {
    const vec = `[1${",0".repeat(383)}]`;
    await db.exec(`update work_items set embedding = '${vec}'`);
    const call = `select title, similarity from match_work_items('${vec}', '${teamA}', gen_random_uuid())`;
    expect((await as(LUIS, call)).rows).toEqual([{ title: "Arreglar login", similarity: 1 }]);
    expect((await as(EVA, call)).rows).toHaveLength(0);
  });
});
