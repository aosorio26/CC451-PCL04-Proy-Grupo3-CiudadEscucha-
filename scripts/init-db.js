import {db} from "../server/db.js";
console.log("Tablas PostgreSQL inicializadas.");
await db.close();
