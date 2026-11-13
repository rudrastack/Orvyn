import 'dotenv/config';
import Redis from 'ioredis';

import { deletePod } from '../kubernetes/pod.js';
import { deleteService } from '../kubernetes/service.js';

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
    throw new Error('REDIS_URL is missing');
}

const SANDBOX_TTL_SECONDS = 20 * 60;

const redis = new Redis(redisUrl);
const subscriber = new Redis(redisUrl);

redis.on('connect', () => {
    console.log('[Redis Client] Connected to Redis');
});

redis.on('error', (error) => {
    console.error('[Redis Client]', error.message);
});

subscriber.on('connect', () => {
    console.log('[Redis Subscriber] Connected to Redis');
});

subscriber.on('error', (error) => {
    console.error('[Redis Subscriber]', error.message);
});

/* CREATE SANDBOX KEY */

export async function createSandboxKey(sandboxId) {
    await redis.set(
        `sandbox:${sandboxId}`,
        JSON.stringify({
            status: 'active'
        }),
        'EX',
        SANDBOX_TTL_SECONDS
    );

    console.log(`[Redis TTL] Created: ${sandboxId}`);
}

/* ENABLE EXPIRATION NOTIFICATIONS */

async function initializeExpiryListener() {
    try {
        await subscriber.config(
            'SET',
            'notify-keyspace-events',
            'Ex'
        );

        await subscriber.subscribe(
            '__keyevent@0__:expired'
        );

        console.log('[Redis Subscriber] Expiration listener active');
    } catch (error) {
        console.error(
            '[Redis Subscriber] Initialization failed:',
            error.message
        );
    }
}

/*SANDBOX CLEANUP */

async function cleanupSandbox(key) {
    const prefix = 'sandbox:';

    if (!key.startsWith(prefix)) {
        return;
    }

    const sandboxId = key.slice(prefix.length);

    if (!/^[a-zA-Z0-9-]{1,100}$/.test(sandboxId)) {
        console.error('[Redis Cleanup] Invalid sandbox ID');
        return;
    }

    console.log(`[Redis Cleanup] Starting: ${sandboxId}`);

    const operations = [
        {
            name: 'Pod',
            execute: () => deletePod(sandboxId)
        },
        {
            name: 'Service',
            execute: () => deleteService(sandboxId)
        }
    ];

    const results = await Promise.allSettled(
        operations.map(operation => operation.execute())
    );

    results.forEach((result, index) => {
        const resource = operations[index].name;

        if (result.status === 'fulfilled') {
            console.log(
                `[Redis Cleanup] ${resource} deleted: ${sandboxId}`
            );
            return;
        }

        const error = result.reason;
        const statusCode =
            error?.statusCode ??
            error?.code ??
            error?.response?.statusCode;

        if (statusCode === 404) {
            console.log(
                `[Redis Cleanup] ${resource} already absent: ${sandboxId}`
            );
            return;
        }

        console.error(
            `[Redis Cleanup] Failed to delete ${resource}:`,
            error?.message || error
        );
    });
}

/* EXPIRATION EVENT */

subscriber.on('message', (channel, key) => {
    if (!key.startsWith('sandbox:')) {
        return;
    }

    cleanupSandbox(key).catch(error => {
        console.error(
            '[Redis Cleanup] Unexpected error:',
            error.message
        );
    });
});

initializeExpiryListener();

export default { subscriber };