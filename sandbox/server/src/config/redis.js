import 'dotenv/config';
import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
    throw new Error('REDIS_URL is missing. Check sandbox/server/.env');
}

const redis = new Redis(redisUrl);
const subscriber = new Redis(redisUrl);

redis.on('error', (error) => {
    console.error('[Redis Client]', error.message);
});

subscriber.on('error', (error) => {
    console.error('[Redis Subscriber]', error.message);
});

export async function createSandboxKey(sandboxId) {
    await redis.set(
        `sandbox:${sandboxId}`,
        JSON.stringify({ status: 'active' }),
        'EX',
        120
    );
}

subscriber.config('SET', 'notify-keyspace-events', 'Ex');

subscriber.subscribe('__keyevent@0__:expired');

subscriber.on('message', async (channel, key) => {
    console.log(`Key expired: ${key}`);
});

export default { subscriber };