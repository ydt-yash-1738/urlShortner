// eslint-disable-next-line @typescript-eslint/no-var-requires
const zookeeper = require("node-zookeeper-client");

const ZK_ADDRESS = process.env.ZK_ADDRESS!;
const BASE_PATH = "/url-shortener/ranges";
const RANGE_SIZE = 1_000_000;

export const zkClient = zookeeper.createClient(ZK_ADDRESS);

export function connectZooKeeper(): Promise<void> {
  return new Promise((resolve) => {
    zkClient.once("connected", () => {
      console.log("Connected to ZooKeeper");
      resolve();
    });
    zkClient.connect();
  });
}