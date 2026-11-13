import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

redis.on('connect', () => {
    console.log('[Redis Client] Connected to Redis');
}
);

redis.on('error', (error) => {
    console.error('[Redis Client]', error.message);
}
);

const SANDBOX_TTL = 20 * 60;

export async function refreshTTL(sandboxId) {
    const refreshed = await redis.expire(
        `sandbox:${sandboxId}`,
        SANDBOX_TTL
    );

    return refreshed === 1;
}
