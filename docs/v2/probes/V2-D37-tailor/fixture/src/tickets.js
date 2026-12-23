import fs from 'node:fs';

const file = new URL('../data/tickets.json', import.meta.url);

export const tickets = () => JSON.parse(fs.readFileSync(file, 'utf8'));
export const open = () => tickets().filter((t) => t.status === 'open');
export const byAssignee = (id) => open().filter((t) => t.assignee === id);
