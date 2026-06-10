/**
 * Service Discovery client for Consul.
 * Registers this media-service instance with Consul on boot and deregisters
 * on shutdown. Uses Node 18+ native fetch — no extra dependencies.
 */

const CONSUL_HOST = process.env.CONSUL_HOST ?? "consul";
const CONSUL_PORT = process.env.CONSUL_PORT ?? "8500";
const SERVICE_NAME = process.env.SERVICE_NAME ?? "media-service";
const SERVICE_ID = process.env.SERVICE_ID ?? SERVICE_NAME;
const SERVICE_HOST = process.env.SERVICE_HOST ?? SERVICE_ID;
const SERVICE_PORT = Number(process.env.SERVICE_PORT ?? "8443");

const consulUrl = (path: string): string =>
  `http://${CONSUL_HOST}:${CONSUL_PORT}${path}`;

export async function registerWithConsul(): Promise<void> {
  const body = {
    ID: SERVICE_ID,
    Name: SERVICE_NAME,
    Address: SERVICE_HOST,
    Port: SERVICE_PORT,
    Tags: ["nodejs", "typescript", "https", "mtls"],
    Check: {
      TCP: `${SERVICE_HOST}:${SERVICE_PORT}`,
      Interval: "10s",
      Timeout: "5s",
      DeregisterCriticalServiceAfter: "1m",
    },
  };
  try {
    const resp = await fetch(consulUrl("/v1/agent/service/register"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) {
      console.warn(`[consul] register returned status=${resp.status}`);
    } else {
      console.log(`[consul] registered ${SERVICE_ID} as ${SERVICE_NAME}`);
    }
  } catch (err) {
    console.warn(`[consul] register failed: ${(err as Error).message}`);
  }
}

export async function deregisterFromConsul(): Promise<void> {
  try {
    await fetch(consulUrl(`/v1/agent/service/deregister/${SERVICE_ID}`), {
      method: "PUT",
      signal: AbortSignal.timeout(5000),
    });
    console.log(`[consul] deregistered ${SERVICE_ID}`);
  } catch (err) {
    console.warn(`[consul] deregister failed: ${(err as Error).message}`);
  }
}
