import { Client } from "cassandra-driver";

export const cassandraClient = new Client({
  contactPoints: process.env.CASSANDRA_HOSTS!.split(","),
  localDataCenter: process.env.CASSANDRA_DATACENTER!,
  keyspace: process.env.CASSANDRA_KEYSPACE!
});

function sleep(ms: number) {
  return new Promise(res => setTimeout(res, ms));
}

export async function connectCassandra(): Promise<void> {
  const MAX_RETRIES = 20;
  const DELAY_MS = 5000;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`Connecting to Cassandra (attempt ${attempt}/${MAX_RETRIES})`);
      await cassandraClient.connect();
      console.log("Connected to Cassandra");
      return;
    } catch (err) {
      console.error("Cassandra not ready yet");

      if (attempt === MAX_RETRIES) {
        console.error("Cassandra failed after max retries");
        throw err;
      }

      await sleep(DELAY_MS);
    }
  }
}