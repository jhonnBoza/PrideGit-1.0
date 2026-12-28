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
    const { rows } = await as(ANA, "select display_name, role from team_members join profiles on id = profile_id order by display_name");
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

  it("no permite cambiar a un equipo ajeno ni unirse dos veces", async () => {
    await expect(as(EVA, `select switch_team('${teamA}')`)).rejects.toThrow(/not_a_member/);
    const { rows } = await as(ANA, "select join_code from teams");
    await expect(as(LUIS, `select join_team('${rows[0].join_code}')`)).rejects.toThrow(/already_in_team/);
    await expect(as(LUIS, "update team_members set role = 'lead'")).rejects.toThrow(/permission denied/);
  });

  it("con varios equipos solo se ve el contenido del activo", async () => {
    await as(LUIS, "select create_team('Tesis', 'Estudios')");
    expect((await as(LUIS, "select name from teams order by name")).rows).toEqual([
      { name: "Equipo A" },
      { name: "Tesis" },
    ]);
    expect((await as(LUIS, "select title from work_items")).rows).toHaveLength(0);
    // Ana lo sigue viendo como compañero, pero no ve su otro equipo.
    expect((await as(ANA, `select id from profiles where id = '${LUIS}'`)).rows).toHaveLength(1);
    expect((await as(ANA, "select name from teams")).rows).toEqual([{ name: "Equipo A" }]);
    await as(LUIS, `select switch_team('${teamA}')`);
    expect((await as(LUIS, "select title from work_items")).rows).toHaveLength(1);
  });

  it("my_teams resume todos mis equipos y ninguno ajeno", async () => {
    const call = "select name, role, members, open_tasks, my_tasks from my_teams()";
    expect((await as(LUIS, call)).rows).toEqual([
      { name: "Equipo A", role: "dev", members: 2, open_tasks: 1, my_tasks: 0 },
      { name: "Tesis", role: "lead", members: 1, open_tasks: 0, my_tasks: 0 },
    ]);
    expect((await as(EVA, call)).rows).toEqual([
      { name: "Equipo B", role: "lead", members: 1, open_tasks: 0, my_tasks: 0 },
    ]);
  });

  it("my_day junta mis tareas de todos los equipos y solo yo cambio las mías", async () => {
    // El equipo activo de Luis es A; su tarea está en Tesis.
    const tesis = (await as(LUIS, "select id from teams where name = 'Tesis'")).rows[0].id;
    const { rows } = await db.query<{ id: string }>(
      `insert into work_items (team_id, author_id, title, due_date) values
         ($1, $2, 'Vencida', '2026-01-09'), ($1, $2, 'De hoy', '2026-01-10'),
         ($1, $2, 'En una semana', '2026-01-17'), ($1, $2, 'Lejana', '2026-01-18'), ($1, $2, 'Sin fecha', null)
       returning id`,
      [tesis, LUIS],
    );
    const call = "select title, bucket, team_name from my_day('2026-01-10')";
    expect((await as(LUIS, call)).rows).toEqual([
      { title: "Vencida", bucket: "late", team_name: "Tesis" },
      { title: "De hoy", bucket: "today", team_name: "Tesis" },
      { title: "En una semana", bucket: "week", team_name: "Tesis" },
      { title: "Lejana", bucket: "later", team_name: "Tesis" },
      { title: "Sin fecha", bucket: "none", team_name: "Tesis" },
    ]);
    expect((await as(EVA, call)).rows).toHaveLength(0);

    const finish = `select set_my_task_status('${rows[0].id}', 'done')`;
    await expect(as(ANA, finish)).rejects.toThrow(/not_found/);
    await as(LUIS, finish);
    expect((await as(LUIS, call)).rows).toHaveLength(4);
    await db.query("delete from work_items where team_id = $1", [tesis]);
  });

  it("search_memory solo devuelve lo del equipo", async () => {
    const vec = `[1${",0".repeat(383)}]`;
    await db.exec(`update work_items set embedding = '${vec}'`);
    const call = `select kind, title, author, similarity from search_memory('${vec}')`;
    expect((await as(LUIS, call)).rows).toEqual([
      { kind: "task", title: "Arreglar login", author: "Ana", similarity: 1 },
    ]);
    expect((await as(EVA, call)).rows).toHaveLength(0);
  });

  describe("proyectos", () => {
    let project: string;

    beforeAll(async () => {
      const { rows } = await as(ANA, `insert into projects (team_id, created_by, name, repo)
        values ('${teamA}', '${ANA}', 'Tienda', 'ana/tienda') returning id`);
      project = rows[0].id as string;
    });

    it("otro equipo no lo ve ni puede colgarle tareas", async () => {
      expect((await as(LUIS, "select name from projects")).rows).toHaveLength(1);
      expect((await as(EVA, "select name from projects")).rows).toHaveLength(0);
      const teamB = (await as(EVA, "select id from teams")).rows[0].id;
      await expect(
        as(EVA, `insert into work_items (team_id, author_id, title, project_id)
                 values ('${teamB}', '${EVA}', 'colado', '${project}')`),
      ).rejects.toThrow(/row-level security/);
    });

    it("un compañero puede mover y asignarse una tarea, pero no cambiar su autor", async () => {
      const moved = await as(LUIS, `update work_items set status = 'done', assignee_id = '${LUIS}'
        where title = 'Arreglar login' returning id`);
      expect(moved.rows).toHaveLength(1);
      await expect(as(LUIS, `update work_items set author_id = '${LUIS}'`)).rejects.toThrow(
        /permission denied/,
      );
    });

    it("no se puede asignar una tarea a alguien de otro equipo", async () => {
      await expect(as(ANA, `update work_items set assignee_id = '${EVA}'`)).rejects.toThrow(
        /row-level security/,
      );
      await expect(
        as(ANA, `insert into work_items (team_id, author_id, title, assignee_id)
                 values ('${teamA}', '${ANA}', 'ajena', '${EVA}')`),
      ).rejects.toThrow(/row-level security/);
    });

    it("solo quien lo creó o el líder borra el proyecto", async () => {
      expect((await as(LUIS, "delete from projects returning id")).rows).toHaveLength(0);
      expect((await as(ANA, "delete from projects returning id")).rows).toHaveLength(1);
    });
  });

  it("el chat es solo del equipo y nadie escribe en nombre de otro", async () => {
    await as(ANA, "insert into messages (body) values ('Hola')");
    expect((await as(LUIS, "select body, author_id from messages")).rows).toEqual([
      { body: "Hola", author_id: ANA },
    ]);
    expect((await as(EVA, "select body from messages")).rows).toHaveLength(0);
    await expect(
      as(LUIS, `insert into messages (body, author_id) values ('falso', '${ANA}')`),
    ).rejects.toThrow(/permission denied/);
    expect((await as(LUIS, "delete from messages returning id")).rows).toHaveLength(0);
  });

  it("al salir del equipo se pierde el acceso", async () => {
    await as(LUIS, "select leave_team()");
    expect((await as(LUIS, "select title from work_items")).rows).toHaveLength(0);
    // Pasa a su otro equipo y ya no puede volver sin el código.
    expect((await as(LUIS, "select name from teams")).rows).toEqual([{ name: "Tesis" }]);
    await expect(as(LUIS, `select switch_team('${teamA}')`)).rejects.toThrow(/not_a_member/);
  });
});
