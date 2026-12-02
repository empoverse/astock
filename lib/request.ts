import { connection } from "next/server";

/** Mark the current route as request-time (cookies, auth, live DB). */
export async function ensureRequestTime() {
  await connection();
}
