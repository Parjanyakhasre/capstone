import { k8sCoreV1Api } from './config.js';

export async function createService(sandboxId) {
    const serviceManifest = {
        metadata: {
            name: `sandbox-service-${sandboxId}`,
            labels: {
                app: 'sandbox-preview',
                sandboxId: sandboxId
            }
        },
        spec: {
            selector: {
                app: 'sandbox-preview',
                sandboxId: sandboxId,
            },
            ports: [
                {
                    name: 'http',
                    port: 80,
                    protocol: 'TCP',
                    targetPort: 5173,
                },
                {
                    name: 'agent-http',
                    port: 3000,
                    protocol: 'TCP',
                    targetPort: 3000,
                }
            ],
            type: 'ClusterIP',
        },
    }

    const response = await k8sCoreV1Api.createNamespacedService({
        namespace: 'default',
        body: serviceManifest
    });
    return response;
}
