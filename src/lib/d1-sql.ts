/**
 * Split a migration file into single statements. `--` comment lines are
 * dropped first, so comments must not contain semicolons.
 */
export function splitSqlStatements(sql: string): string[] {
  return sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}
