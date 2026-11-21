import EmbeddedPostgres from "embedded-postgres";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pg = new EmbeddedPostgres({
  databaseDir: path.join(root, ".pgdata"),
  user: "cafe",
  password: "cafe",
  port: 5433,
  persistent: true,
});

try {
  await pg.initialise();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  if (!/already|exist/i.test(message)) throw error;
}

await pg.start();
try {
  await pg.createDatabase("cafe_flow");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  if (!/already exists/i.test(message)) throw error;
}

console.log("PostgreSQL is ready at postgresql://cafe:cafe@127.0.0.1:5433/cafe_flow");
await new Promise(() => {});
