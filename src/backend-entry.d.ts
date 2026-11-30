export function initBackend(): Promise<void>;
export function resetDemoData(): void;
export function handle(method: string, url: string, body?: unknown, headers?: Record<string, string>): Promise<{ status: number; body: any }>;
