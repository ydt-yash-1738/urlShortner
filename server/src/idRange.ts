import { zkClient } from "./zookeeper";
const zookeeper = require("node-zookeeper-client");

const BASE_PATH = "/url-shortener/ranges";
const RANGE_SIZE = Number(process.env.ID_RANGE_SIZE || 1_000_000);

export async function allocateIdRange(): Promise<{
  start: number;
  end: number;
}> {
  return new Promise((resolve, reject) => {
    zkClient.mkdirp(BASE_PATH, () => {
      zkClient.create(
        `${BASE_PATH}/range-`,
        null,
        zookeeper.CreateMode.PERSISTENT_SEQUENTIAL,
        (err: Error | null, path?: string) => {
          if (err || !path) return reject(err);

          // path example: /url-shortener/ranges/range-0000000003
          const seq = Number(path.split("-").pop());

          const start = seq * RANGE_SIZE;
          const end = start + RANGE_SIZE - 1;

          resolve({ start, end });
        }
      );
    });
  });
}
