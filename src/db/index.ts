import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function connect() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다.");
  }
  return drizzle(neon(process.env.DATABASE_URL), { schema });
}

type Db = ReturnType<typeof connect>;
let instance: Db | undefined;

// 처음 사용할 때 연결한다. DB를 쓰지 않는 로그인 화면은 DB 설정 없이도 열린다.
export const db = new Proxy({} as Db, {
  get: (_target, prop) => Reflect.get((instance ??= connect()), prop),
});
