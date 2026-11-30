const norm = (p: string) => p.replace(/\/+/g, '/');
const path = { join: (...a: string[]) => norm(a.join('/')), resolve: (...a: string[]) => norm('/' + a.join('/')), dirname: (p: string) => p.replace(/\/[^/]*$/, '') || '/' , basename: (p: string) => p.split('/').pop() || '' };
export const { join, resolve, dirname, basename } = path;
export default path;
