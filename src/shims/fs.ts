const fs = { mkdirSync() {}, existsSync() { return false; }, writeFileSync() {}, readFileSync() { return ''; } };
export const { mkdirSync, existsSync, writeFileSync, readFileSync } = fs;
export default fs;
