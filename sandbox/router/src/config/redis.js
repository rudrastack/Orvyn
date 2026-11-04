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

export async function refreshTTL(sandboxId) {
    await redis.expire(`sandbox:${sandboxId}`, 120);    
}

